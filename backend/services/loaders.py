import asyncio
import os
from typing import Any, Dict, List
from pathlib import Path

import httpx
from bs4 import BeautifulSoup
from markdown import markdown

# PDF loader
try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None

# DOCX loader
try:
    from docx import Document as DocxDocument
except ImportError:
    DocxDocument = None

# Tenacity for retry
from tenacity import retry, stop_after_attempt, wait_exponential

# GitHub API
try:
    import github
except ImportError:
    github = None


class DocumentLoader:
    """Document loading service for various file types and sources."""

    # Binary file extensions to skip when loading from GitHub
    BINARY_EXTENSIONS = {
        ".pdf", ".docx", ".doc", ".xlsx", ".xls", ".pptx", ".ppt",
        ".zip", ".tar", ".gz", ".rar", ".7z",
        ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".ico", ".svg",
        ".mp3", ".mp4", ".wav", ".avi", ".mov", ".wmv",
        ".exe", ".dll", ".so", ".dylib",
        ".bin", ".dat", ".iso", ".img",
    }

    @classmethod
    def load_pdf(cls, path: str) -> str:
        """Load and extract text from a PDF file."""
        if PdfReader is None:
            raise ImportError("pypdf is not installed")

        reader = PdfReader(path)
        text = "\n".join(page.extract_text() for page in reader.pages)
        return text

    @classmethod
    def load_docx(cls, path: str) -> str:
        """Load and extract text from a DOCX file."""
        if DocxDocument is None:
            raise ImportError("python-docx is not installed")

        doc = DocxDocument(path)
        text = "\n".join(paragraph.text for paragraph in doc.paragraphs)
        return text

    @classmethod
    def load_markdown(cls, path: str) -> str:
        """Load and extract text from a Markdown file."""
        with open(path, "r", encoding="utf-8") as f:
            md_content = f.read()

        # Convert markdown to HTML, then extract text
        html = markdown(md_content)
        soup = BeautifulSoup(html, "html.parser")
        text = soup.get_text()
        return text

    @classmethod
    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=10),
    )
    def load_web(cls, url: str) -> str:
        """Load and extract text from a web page."""
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }

        response = httpx.get(url, headers=headers, timeout=30)
        response.raise_for_status()

        soup = BeautifulSoup(response.text, "html.parser")

        # Try to find main content
        for selector in ["main", "article", "[role=main]", "body"]:
            element = soup.select_one(selector)
            if element:
                text = element.get_text(separator="\n", strip=True)
                if len(text) > 100:  # Only return if substantial content
                    return text

        # Fallback to body
        return soup.body.get_text(separator="\n", strip=True) if soup.body else ""

    @classmethod
    async def _download_file(
        cls,
        session: httpx.AsyncClient,
        url: str,
        path: str,
        token: str,
    ) -> Dict[str, str] | None:
        """Download a single file from GitHub."""
        headers = {}
        if token:
            headers["Authorization"] = f"token {token}"

        try:
            response = await session.get(url, headers=headers, timeout=30)
            response.raise_for_status()

            # Check if binary
            ext = Path(path).suffix.lower()
            if ext in cls.BINARY_EXTENSIONS:
                return None

            content = response.text
            return {"path": path, "content": content}

        except Exception:
            return None

    @classmethod
    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=10),
    )
    async def load_github_repo(
        cls,
        repo_url: str,
        branch: str = "main",
        token: str = "",
    ) -> List[Dict[str, str]]:
        """
        Load all files from a GitHub repository.

        Args:
            repo_url: GitHub repository URL (e.g., "https://github.com/owner/repo")
            branch: Branch to fetch (default: "main")
            token: GitHub token for private repos

        Returns:
            List of dicts with "path" and "content" keys
        """
        if github is None:
            raise ImportError("PyGithub is not installed")

        # Parse owner/repo from URL
        # Handle both https://github.com/owner/repo and github.com/owner/repo
        parts = repo_url.rstrip("/").replace("https://github.com/", "").split("/")
        if len(parts) < 2:
            raise ValueError("Invalid GitHub repository URL")

        owner, repo = parts[0], parts[1].replace(".git", "")

        # Use PyGithub for better API handling
        g = github.Github(token if token else None)
        repo_obj = g.get_repo(f"{owner}/{repo}")

        # Get repository tree
        tree = repo_obj.get_git_tree(sha=branch, recursive=True)

        files = []
        semaphore = asyncio.Semaphore(5)

        async def fetch_file(tree_item):
            if tree_item.type != "blob":
                return None

            path = tree_item.path
            ext = Path(path).suffix.lower()
            if ext in cls.BINARY_EXTENSIONS:
                return None

            # Get file content
            try:
                blob = repo_obj.get_git_blob(tree_item.sha, False)
                import base64
                content = base64.b64decode(blob.content).decode("utf-8")
                return {"path": path, "content": content}
            except Exception:
                return None

        async with httpx.AsyncClient() as session:
            tasks = [
                fetch_file(item)
                for item in tree.tree
                if item.type == "blob"
            ]
            results = await asyncio.gather(*tasks)
            files = [r for r in results if r is not None]

        return files