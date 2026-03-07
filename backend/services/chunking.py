from typing import Any, Dict, List
from langchain.text_splitter import RecursiveCharacterTextSplitter, Language
from langchain.schema import Document as LangchainDocument


class TextChunker:
    """Text chunking service for splitting documents into smaller pieces."""

    # Language-specific splitters
    LANGUAGE_SPLITTERS = {
        ".py": Language.PYTHON,
        ".js": Language.JS,
        ".ts": Language.TS,
        ".jsx": Language.JS,
        ".tsx": Language.TS,
        ".java": Language.JAVA,
        ".cpp": Language.CPP,
        ".c": Language.C,
        ".go": Language.GO,
        ".rs": Language.RUST,
        ".rb": Language.RUBY,
        ".php": Language.PHP,
        ".swift": Language.SWIFT,
        ".kt": Language.KOTLIN,
        ".scala": Language.SCALA,
        ".cs": Language.CSHARP,
    }

    @classmethod
    def _get_splitter(cls, file_type: str) -> RecursiveCharacterTextSplitter:
        """Get appropriate text splitter based on file type."""
        language = cls.LANGUAGE_SPLITTERS.get(file_type.lower())

        if language:
            return RecursiveCharacterTextSplitter.from_language(
                language=language,
                chunk_size=1000,
                chunk_overlap=200,
            )

        # Default splitter for plain text
        return RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            separators=["\n\n", "\n", " ", ""],
        )

    @classmethod
    def split(
        cls,
        text: str,
        metadata: Dict[str, Any],
        file_type: str = "text",
    ) -> List[LangchainDocument]:
        """
        Split text into chunks with metadata.

        Args:
            text: The text content to split
            metadata: Metadata to attach to each chunk
            file_type: File extension (e.g., ".py", ".js", ".md")

        Returns:
            List of Langchain Document objects
        """
        splitter = cls._get_splitter(file_type)
        chunks = splitter.split_text(text)

        documents = []
        for i, chunk in enumerate(chunks):
            chunk_metadata = {
                **metadata,
                "chunk_index": i,
                "total_chunks": len(chunks),
            }
            documents.append(
                LangchainDocument(
                    page_content=chunk,
                    metadata=chunk_metadata,
                )
            )

        return documents