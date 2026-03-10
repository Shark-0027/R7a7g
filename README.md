# R7A7G - RAG 知识库问答系统

一个基于 RAG (Retrieval-Augmented Generation) 技术的知识库问答系统，支持多知识库管理、文档上传、自定义提示词模板等功能。

## 功能特性

- **多知识库管理**：创建和管理多个独立的知识库
- **文档上传支持**：支持 PDF、Word、TXT 等格式文档上传
- **向量存储**：基于 ChromaDB 进行向量存储和相似度检索
- **多模型支持**：支持 SiliconFlow、OpenAI、Ollama 等多种 LLM 和 Embedding 模型
- **流式响应**：支持 SSE 流式输出
- **自定义提示词**：支持为每个知识库配置不同的提示词模板
- **API 保护**：支持 API Key 认证

## 项目架构

```
r7a7g/
├── backend/                 # 后端服务
│   ├── api/                  # API 路由
│   ├── core/                # 核心模块（LLM、Embedding 工厂）
│   ├── models/              # 数据模型
│   ├── repositories/        # 数据仓库
│   ├── services/            # 业务服务
│   ├── config.py            # 配置
│   ├── database.py          # 数据库配置
│   ├── main.py              # 应用入口
│   └── Dockerfile           # 后端 Docker 镜像
├── frontend/                # 前端应用
│   ├── src/
│   │   ├── api/             # API 调用
│   │   ├── components/      # React 组件
│   │   ├── pages/           # 页面
│   │   └── store/           # 状态管理
│   ├── nginx.conf           # Nginx 配置
│   └── Dockerfile           # 前端 Docker 镜像
├── docker-compose.yml       # Docker Compose 配置
├── .env.example             # 环境变量示例
└── README.md                # 项目说明
```

## 快速开始

### 环境要求

- Docker >= 20.10
- Docker Compose >= 2.0

### 部署步骤

#### 1. 克隆项目

```bash
git clone <repository-url>
cd r7a7g
```

#### 2. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，配置以下内容：

```env
# LLM 配置
OPENAI_API_KEY=your_siliconflow_api_key
OPENAI_BASE_URL=https://api.siliconflow.cn/v1

# Embedding 配置
EMBEDDING_API_KEY=your_siliconflow_api_key
EMBEDDING_MODEL=BAAI/bge-m3

# API 密钥（用于保护接口）
API_KEY=your_api_key_here
```

#### 3. 启动服务

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f
```

#### 4. 访问应用

- 前端：http://localhost:80
- 后端 API：http://localhost:8000
- API 文档：http://localhost:8000/docs

## Docker 部署详解

### 服务架构

```
┌─────────────────────────────────────────────────────────────┐
│                        Nginx (Port 80)                       │
│                    (前端静态文件 + API 代理)                  │
└──────────────────────────┬──────────────────────────────────┘
                           │
           ┌───────────────┴───────────────┐
           │                               │
           ▼                               ▼
┌──────────────────────┐       ┌──────────────────────┐
│   Frontend (React)   │       │   Backend (FastAPI)  │
│   静态文件服务        │       │   API 服务           │
└──────────────────────┘       └───────────┬──────────┘
                                            │
                                            ▼
                                  ┌──────────────────────┐
                                  │   ChromaDB           │
                                  │   (向量数据库)        │
                                  └──────────────────────┘
```

### 使用 Docker Compose

```bash
# 启动所有服务
docker-compose up -d

# 停止所有服务
docker-compose down

# 重新构建镜像
docker-compose build --no-cache

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f backend
docker-compose logs -f frontend
```

### 手动构建

```bash
# 构建后端镜像
cd backend
docker build -t r7a7g-backend:latest .

# 构建前端镜像
cd ../frontend
docker build -t r7a7g-frontend:latest .

# 运行容器
docker run -d -p 8000:8000 --name r7a7g-backend \
  -v chroma_data:/app/data \
  --env-file .env \
  r7a7g-backend:latest

docker run -d -p 80:80 --name r7a7g-frontend \
  --link r7a7g-backend \
  r7a7g-frontend:latest
```

### 可选：Ollama 本地模型

如需使用本地 Ollama 模型，可在 `docker-compose.yml` 中取消注释 Ollama 服务配置：

```yaml
ollama:
  image: ollama/ollama
  ports:
    - "11434:11434"
  volumes:
    - ollama_data:/root/.ollama
  restart: unless-stopped
```

## 配置说明

### LLM 模型

系统支持多种 LLM 提供商，通过 `OPENAI_BASE_URL` 配置：

| 提供商 | Base URL | 说明 |
|--------|----------|------|
| SiliconFlow | `https://api.siliconflow.cn/v1` | 推荐，国内访问快 |
| OpenAI | `https://api.openai.com/v1` | 需要代理 |
| Ollama | `http://localhost:11434` | 本地模型 |

支持的模型：
- Qwen/Qwen2.5-7B-Instruct
- Qwen/Qwen2.5-32B-Instruct
- deepseek-ai/DeepSeek-V2-Chat
- Anthropic/claude-3-haiku
- 等等

### Embedding 模型

支持的 Embedding 模型：
- BAAI/bge-m3 (推荐)
- BAAI/bge-large-zh-v1.5
- sentence-transformers/all-MiniLM-L6-v2
- 等等

## 开发指南

### 本地开发

#### 后端

```bash
cd backend

# 创建虚拟环境
python -m venv .venv
source .venv/bin/activate  # Linux/Mac
# 或 .venv\Scripts\activate  # Windows

# 安装依赖
pip install -r requirements.lock

# 启动服务
uvicorn main:app --reload
```

#### 前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

## API 接口

### 认证

除 `/health` 外，所有接口需要在请求头中添加 API Key：

```
X-Api-Key: your_api_key_here
```

### 主要接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /health | 健康检查 |
| GET | /api/v1/kb | 获取知识库列表 |
| POST | /api/v1/kb | 创建知识库 |
| DELETE | /api/v1/kb/{id} | 删除知识库 |
| POST | /api/v1/kb/{id}/upload | 上传文档 |
| GET | /api/v1/kb/{id}/documents | 获取文档列表 |
| POST | /api/v1/kb/{id}/delete-doc/{doc_id} | 删除文档 |
| POST | /api/v1/chat/ask | 聊天问答 (SSE 流式) |
| GET | /api/v1/prompts | 获取提示词模板 |
| POST | /api/v1/prompts | 创建提示词模板 |
| GET | /api/v1/config/models | 获取可用模型列表 |

## 数据持久化

Docker Compose 会自动创建以下卷：

- `chroma_data`: ChromaDB 向量数据库数据

如需备份数据：

```bash
# 备份向量数据
docker run --rm -v r7a7g_chroma_data:/data -v $(pwd)/backup:/backup alpine tar czf /backup/chroma_backup.tar.gz /data

# 恢复向量数据
docker run --rm -v r7a7g_chroma_data:/data -v $(pwd)/backup:/backup alpine tar xzf /backup/chroma_backup.tar.gz -C /
```

## 常见问题

### 1. 模型调用失败

- 检查 `OPENAI_API_KEY` 是否正确配置
- 检查 `OPENAI_BASE_URL` 是否可访问
- 查看后端日志确认具体错误信息

### 2. 文档上传失败

- 检查上传文件格式是否支持 (PDF, DOCX, TXT)
- 检查文件大小是否超过限制

### 3. 向量检索无结果

- 确认知识库中已有文档
- 检查 Embedding 模型是否正确配置
- 尝试增加 Top-K 值

## 技术栈

### 后端
- FastAPI - Web 框架
- SQLAlchemy - ORM
- ChromaDB - 向量数据库
- LangChain - LLM 集成
- Pydantic - 数据验证

### 前端
- React 18 - UI 框架
- TypeScript - 类型安全
- Tailwind CSS - 样式框架
- Zustand - 状态管理
- Vite - 构建工具

## License

MIT License