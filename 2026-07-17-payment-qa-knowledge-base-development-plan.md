# 制度问答与知识库开发计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 分别建设四个边界清晰、可独立提交和独立发布的代码仓库：制度问答后端负责问答、会话、SSE 和引用编排；知识库后端负责知识库管理、文件解析、分片治理、Milvus Hybrid Search 召回；制度问答前端负责用户问答体验；知识库前端负责知识库运营管理体验。

**Architecture:** 四个项目使用四个独立代码仓库，各仓库拥有自己的依赖、测试、CI 和发布流水线。两个后端系统通过内部 API 集成，两个前端项目分别通过 Nginx 暴露给浏览器；制度问答前端的 `/api` 由 Nginx 转发到制度问答后端端口，知识库前端的 `/api` 由 Nginx 转发到知识库后端端口；制度问答后端再通过内网 API 调用知识库后端的召回和溯源能力。

**Tech Stack:** Python, FastAPI, LangChain, uv, uvicorn, gunicorn, pydantic, loguru, openai, orjson, MinerU, Redis, MinIO, MySQL, Milvus Hybrid Search, Nginx.

---



## 1. 系统边界



### 1.1 项目 A：制度问答后端

制度问答后端是面向制度问答前端的问答服务。

职责：

```text
1. 接收用户问题。
2. 管理会话和多轮上下文。
3. 调用知识库系统的召回接口。
4. 基于召回结果调用 LLM 生成答案。
5. 通过 SSE 流式返回答案。
6. 组织引用 citation。
7. 调用知识库系统的溯源接口展示文件页和高亮。
```

不负责：

```text
1. 文件上传。
2. 文件解析。
3. MinerU 调用。
4. 分片生成。
5. 分片修改和删除。
6. Milvus 写入。
7. 用户和知识库权限管理的主数据维护。
```



### 1.2 项目 B：知识库后端

知识库后端是后台知识资产管理与召回服务。

主流程职责：

```text
1. 知识库创建、列表、详情。
2. 文件上传到 MinIO。
3. 写入 Redis 解析队列。
4. Worker 调用 MinerU 解析文件。
5. 清洗解析结果。
6. 生成 element 和 chunk。
7. 分片写入 MySQL。
8. 向量和稀疏表示写入 Milvus。
9. 知识库召回测试。
10. 文件溯源预览。
```

后置管理职责：

```text
1. 用户登录。
2. 用户管理。
3. 权限设置。
4. 分片人工修改和删除。
5. 审计日志。
```

不负责：

```text
1. 面向用户的最终问答生成。
2. SSE 答案流式输出。
3. 多轮对话状态编排。
4. LLM 答案风格控制。
5. 对话历史管理。
```



### 1.3 项目 C：制度问答前端

制度问答前端是用户提问、查看答案、查看引用和跳转溯源的 Web 项目。

职责：

```text
1. 展示问答输入框和流式回答区域。
2. 通过 `/api/v1/chat/completions` 发起 SSE 问答请求。
3. 展示引用列表和引用编号。
4. 点击引用时调用 `/api/v1/chat/citations/source` 获取预览和高亮。
5. 展示会话列表和会话历史。
6. 处理 SSE 断线、重试、错误提示。
```

不负责：

```text
1. 直接调用知识库后端内部召回接口。
2. 直接读取 MinIO 文件。
3. 直接访问 Milvus。
4. 自己拼接 LLM prompt。
```



### 1.4 项目 D：知识库前端

知识库前端是运营、管理员维护知识库、文件、解析状态、分片和召回测试的 Web 项目。

职责：

```text
1. 知识库列表、创建、详情。
2. 文件上传、文件列表、解析状态展示。
3. 分片结果列表。
4. 召回测试页面。
5. 文件预览和 element 高亮。
6. 后置阶段支持登录、用户管理、权限设置、分片人工修改和删除。
```

不负责：

```text
1. 展示最终制度问答聊天体验。
2. 直接调用制度问答后端。
3. 直接访问 MinIO 或 Milvus。
```



### 1.5 四个项目的关系

```text
用户
  -> 制度问答前端
    -> Nginx /api -> 制度问答后端
      -> 调用知识库后端内部召回接口
      -> 调用 LLM 生成答案
      -> 返回 SSE 答案和引用给制度问答前端

运营/管理员
  -> 知识库前端
    -> Nginx /api -> 知识库后端
      -> 管理用户、权限、知识库、文件、分片
      -> 提供召回和溯源能力给制度问答后端
```

核心原则：

```text
1. 制度问答前端只调用制度问答后端的 `/api`。
2. 知识库前端只调用知识库后端的 `/api`。
3. 制度问答后端消费知识库能力，不直接读写 Milvus。
4. 制度问答后端消费知识库能力，不直接处理文件。
5. 知识库后端提供召回结果和溯源数据，不负责最终答案生成。
6. 两个前端项目由 Nginx 提供静态资源，并将 `/api` 请求反向代理到各自后端端口。
```



### 1.6 四个独立代码仓库

建议拆成四个代码仓库，每个仓库独立提交、独立测试、独立构建、独立发布：


| 仓库              | 项目     | 仓库职责                                             | 主要依赖                                              | 对外/对内接口                                                                         |
| --------------- | ------ | ------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| `policy-qa-api` | 制度问答后端 | 问答、SSE、会话、引用编排、调用知识库内部 API                       | FastAPI、LangChain、openai、MySQL                    | 对 `policy-qa-web` 暴露 `/api/v1/chat/*`；调用 `policy-kb-api` 的 `/internal/api/v1/*` |
| `policy-kb-api` | 知识库后端  | 知识库、文件、解析队列、Worker、chunk、Milvus Hybrid Search、溯源 | FastAPI、LangChain、MinerU、Redis、MinIO、MySQL、Milvus | 对 `policy-kb-web` 暴露 `/api/v1/*`；对 `policy-qa-api` 暴露 `/internal/api/v1/*`      |
| `policy-qa-web` | 制度问答前端 | 问答页面、SSE 渲染、会话历史、引用和溯源预览                         | 前端框架、Nginx                                        | 浏览器访问；所有 API 走相对路径 `/api` 转发到 `policy-qa-api`                                   |
| `policy-kb-web` | 知识库前端  | 知识库管理、上传、解析状态、分片、召回测试、权限页面                       | 前端框架、Nginx                                        | 浏览器访问；所有 API 走相对路径 `/api` 转发到 `policy-kb-api`                                   |


仓库拆分原则：

```text
1. 一个仓库只提交本项目代码，不跨仓库提交业务实现。
2. 前端仓库不保存后端业务代码，只保存 API client、页面、组件、Nginx 代理配置。
3. 后端仓库不保存前端页面代码，只保存 API、服务、数据库迁移、Worker 或内部 client。
4. `policy-qa-api` 不直接依赖 `policy-kb-api` 的 Python 代码，只通过 HTTP 内部 API 集成。
5. `policy-qa-web` 不直接请求 `policy-kb-api`，引用溯源通过 `policy-qa-api` 聚合。
6. `policy-kb-web` 不直接请求 `policy-qa-api`。
7. API 契约通过 OpenAPI 文档、接口示例和版本号管理，不通过跨仓库复制业务代码管理。
```

---



## 2. 共享技术选型


| 类型       | 技术                        | 适用系统    | 用途                           |
| -------- | ------------------------- | ------- | ---------------------------- |
| 语言       | Python                    | 两个后端    | 后端 API、Worker、解析流水线          |
| Web 框架   | FastAPI                   | 两个后端    | REST API、SSE、OpenAPI 文档      |
| 开发服务器    | uvicorn                   | 两个后端    | 本地开发和调试                      |
| 生产服务器    | gunicorn + uvicorn worker | 两个后端    | 多进程生产部署                      |
| 脚手架      | uv                        | 两个后端    | 依赖管理、虚拟环境、命令运行               |
| 请求/配置模型  | pydantic                  | 两个后端    | DTO、配置、参数校验                  |
| 日志       | loguru                    | 两个后端    | 结构化日志                        |
| JSON 序列化 | orjson                    | 知识库后端为主 | 处理 MinerU/OCR 大 JSON         |
| LLM 接入   | openai                    | 制度问答后端  | 兼容 OpenAI 协议的模型调用            |
| RAG 编排   | LangChain Retriever       | 知识库后端   | 封装 Milvus Hybrid Search      |
| 文件解析     | MinerU                    | 知识库后端   | PDF/Word/扫描件解析               |
| 对象存储     | MinIO                     | 知识库后端   | 原始文件、解析产物、预览产物               |
| 队列/缓存    | Redis                     | 知识库后端   | 解析任务队列、任务锁、短期缓存              |
| 业务数据库    | MySQL                     | 两个后端    | 用户、权限、知识库、分片、会话              |
| 检索引擎     | Milvus                    | 知识库后端   | Dense + Sparse Hybrid Search |
| 反向代理     | Nginx                     | 两个前端    | 静态资源托管，`/api` 转发到后端端口        |


开发运行：

```bash
# policy-qa-api
uv run uvicorn qa_app.main:app --host 0.0.0.0 --port 8001 --reload

# policy-kb-api
uv run uvicorn kb_app.main:app --host 0.0.0.0 --port 8002 --reload
uv run python -m kb_worker.main
```

前端开发运行端口建议：

```text
qa_web:  http://localhost:5173
kb_web:  http://localhost:5174
qa_app:  http://localhost:8001
kb_app:  http://localhost:8002
```

生产运行：

```bash
# policy-qa-api
uv run gunicorn qa_app.main:app \
  -k uvicorn.workers.UvicornWorker \
  -w 4 \
  -b 0.0.0.0:8001 \
  --timeout 120

# policy-kb-api
uv run gunicorn kb_app.main:app \
  -k uvicorn.workers.UvicornWorker \
  -w 4 \
  -b 0.0.0.0:8002 \
  --timeout 120

uv run python -m kb_worker.main
```

---



## 3. 推荐仓库结构

```text
policy-qa-api/
├── qa_app
│   ├── main.py
│   ├── api
│   │   └── v1
│   │       ├── chat.py
│   │       └── sessions.py
│   ├── core
│   │   ├── config.py
│   │   ├── errors.py
│   │   ├── logging.py
│   │   └── middleware.py
│   ├── schemas
│   │   ├── chat.py
│   │   ├── citation.py
│   │   └── session.py
│   ├── services
│   │   ├── chat_service.py
│   │   ├── session_service.py
│   │   ├── citation_service.py
│   │   └── kb_client.py
│   └── providers
│       └── llm.py
├── migrations
├── tests
├── docs
│   └── openapi.md
├── pyproject.toml
├── uv.lock
├── Dockerfile
└── README.md

policy-kb-api/
├── kb_app
│   ├── main.py
│   ├── api
│   │   └── v1
│   │       ├── auth.py
│   │       ├── users.py
│   │       ├── permissions.py
│   │       ├── knowledge_bases.py
│   │       ├── documents.py
│   │       ├── chunks.py
│   │       ├── retrieval.py
│   │       └── source.py
│   ├── core
│   │   ├── config.py
│   │   ├── errors.py
│   │   ├── logging.py
│   │   ├── security.py
│   │   └── middleware.py
│   ├── schemas
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── permission.py
│   │   ├── knowledge_base.py
│   │   ├── document.py
│   │   ├── chunk.py
│   │   ├── retrieval.py
│   │   └── source.py
│   ├── services
│   │   ├── auth_service.py
│   │   ├── user_service.py
│   │   ├── permission_service.py
│   │   ├── kb_service.py
│   │   ├── document_service.py
│   │   ├── chunk_service.py
│   │   ├── retrieval_service.py
│   │   └── source_service.py
│   ├── retrievers
│   │   ├── milvus_hybrid_retriever.py
│   │   └── factory.py
│   └── providers
│       ├── embedding.py
│       ├── rerank.py
│       ├── storage.py
│       ├── mineru.py
│       └── milvus.py
├── kb_worker
│   ├── main.py
│   ├── queue.py
│   ├── pipeline.py
│   ├── schemas.py
│   └── steps
│       ├── identify.py
│       ├── parse_mineru.py
│       ├── normalize.py
│       ├── split_chunks.py
│       ├── embed.py
│       ├── write_mysql.py
│       └── write_milvus.py
├── migrations
├── tests
├── docs
│   ├── openapi.md
│   └── internal-api.md
├── pyproject.toml
├── uv.lock
├── Dockerfile
└── README.md

policy-qa-web/
├── src
│   ├── api
│   │   ├── chat.ts
│   │   └── sessions.ts
│   ├── pages
│   │   ├── ChatPage.tsx
│   │   └── SourcePreviewPage.tsx
│   └── components
│       ├── ChatInput.tsx
│       ├── MessageList.tsx
│       └── CitationPanel.tsx
├── deploy
│   └── nginx
│       └── qa_web.conf
├── package.json
├── package-lock.json
├── Dockerfile
├── vite.config.ts
└── README.md

policy-kb-web/
├── src
│   ├── api
│   │   ├── knowledgeBases.ts
│   │   ├── documents.ts
│   │   ├── chunks.ts
│   │   ├── retrieval.ts
│   │   └── users.ts
│   ├── pages
│   │   ├── KnowledgeBaseListPage.tsx
│   │   ├── KnowledgeBaseDetailPage.tsx
│   │   ├── DocumentDetailPage.tsx
│   │   └── RetrievalTestPage.tsx
│   └── components
│       ├── FileUploader.tsx
│       ├── ParseStatusTimeline.tsx
│       ├── ChunkTable.tsx
│       └── SourcePreview.tsx
├── deploy
│   └── nginx
│       └── kb_web.conf
├── package.json
├── package-lock.json
├── Dockerfile
├── vite.config.ts
└── README.md
```

仓库依赖边界：

```text
1. `policy-qa-api` 和 `policy-kb-api` 可以各自保留少量重复的基础工具代码，例如 request_id、response wrapper、error code 常量。
2. 不建议初期抽第五个公共 SDK 仓库，避免主流程阶段被公共包发布流程拖慢。
3. 当重复 DTO 或 client 代码稳定后，再评估是否抽出 `policy-api-contracts` 或通过 OpenAPI 自动生成 client。
4. `policy-kb-api` 的 API 与 Worker 放在同一仓库，因为 Worker 与解析、chunk、MySQL、Milvus 写入强耦合，应跟知识库后端同版本发布。
5. Nginx 配置放在对应前端仓库，前端发布时一起发布静态资源和 `/api` 代理规则。
```

---



## 4. 前端与后端交互方式



### 4.1 端口和访问路径


| 项目              | 开发端口 | 生产访问域名示例                 | 后端端口 | API 代理规则                        |
| --------------- | ---- | ------------------------ | ---- | ------------------------------- |
| 制度问答前端 `qa_web` | 5173 | `https://qa.example.com` | 8001 | `/api/*` -> `qa_app:8001/api/*` |
| 知识库前端 `kb_web`  | 5174 | `https://kb.example.com` | 8002 | `/api/*` -> `kb_app:8002/api/*` |
| 制度问答后端 `qa_app` | 8001 | 内网服务                     | 8001 | 接收制度问答前端请求                      |
| 知识库后端 `kb_app`  | 8002 | 内网服务                     | 8002 | 接收知识库前端请求和内部接口请求                |


浏览器只访问前端域名。前端代码中的接口 baseURL 固定使用相对路径 `/api`，不直接写后端真实端口，避免跨域和环境切换问题。

### 4.2 制度问答前端调用制度问答后端

制度问答前端只调用制度问答后端：


| 前端页面          | 后端接口                                              | 用途       |
| ------------- | ------------------------------------------------- | -------- |
| ChatPage      | `POST /api/v1/chat/completions`                   | SSE 流式问答 |
| ChatPage      | `GET /api/v1/chat/sessions`                       | 会话列表     |
| ChatPage      | `POST /api/v1/chat/sessions`                      | 创建会话     |
| ChatPage      | `GET /api/v1/chat/sessions/{session_id}/messages` | 会话历史     |
| CitationPanel | `POST /api/v1/chat/citations/source`              | 引用溯源跳转   |


SSE 请求通过 Nginx 代理时必须关闭响应缓冲，否则前端会等到后端输出结束后才一次性收到内容。

前端请求路径示例：

```text
浏览器 -> https://qa.example.com/api/v1/chat/completions
Nginx -> http://qa_app:8001/api/v1/chat/completions
qa_app -> kb_app 内部召回接口
```



### 4.3 知识库前端调用知识库后端

知识库前端只调用知识库后端：


| 前端页面                    | 后端接口                                                    | 用途      |
| ----------------------- | ------------------------------------------------------- | ------- |
| KnowledgeBaseListPage   | `GET /api/v1/knowledge-bases`                           | 知识库列表   |
| KnowledgeBaseDetailPage | `GET /api/v1/knowledge-bases/{kb_id}`                   | 知识库详情   |
| KnowledgeBaseDetailPage | `POST /api/v1/knowledge-bases/{kb_id}/documents/upload` | 上传文件    |
| DocumentDetailPage      | `GET /api/v1/documents/{doc_id}/parse-job`              | 解析任务状态  |
| DocumentDetailPage      | `GET /api/v1/documents/{doc_id}/chunks`                 | 分片列表    |
| RetrievalTestPage       | `POST /api/v1/knowledge-bases/{kb_id}/retrieval-test`   | 召回测试    |
| SourcePreview           | `POST /api/v1/documents/{doc_id}/source`                | 文件预览和高亮 |
| 后置管理页面                  | `POST /api/v1/auth/login`                               | 登录      |
| 后置管理页面                  | `GET /api/v1/users`                                     | 用户列表    |
| 后置管理页面                  | `PUT /api/v1/permissions/kb/{kb_id}`                    | 权限设置    |


前端请求路径示例：

```text
浏览器 -> https://kb.example.com/api/v1/knowledge-bases/kb_xxx/documents/upload
Nginx -> http://kb_app:8002/api/v1/knowledge-bases/kb_xxx/documents/upload
kb_app -> MinIO + Redis queue
kb_worker -> MinerU + MySQL + Milvus
```



### 4.4 Nginx 配置：制度问答前端

`policy-qa-web/deploy/nginx/qa_web.conf`：

```nginx
server {
    listen 80;
    server_name qa.example.com;

    root /usr/share/nginx/html/qa_web;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://qa_app:8001/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Request-ID $request_id;

        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```



### 4.5 Nginx 配置：知识库前端

`policy-kb-web/deploy/nginx/kb_web.conf`：

```nginx
server {
    listen 80;
    server_name kb.example.com;

    client_max_body_size 200m;

    root /usr/share/nginx/html/kb_web;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://kb_app:8002/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Request-ID $request_id;

        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```



### 4.6 前后端交互约束

```text
1. qa_web 的所有 API 请求都以 `/api` 开头，只由 Nginx 转发到 qa_app。
2. kb_web 的所有 API 请求都以 `/api` 开头，只由 Nginx 转发到 kb_app。
3. qa_web 不直接请求 kb_app，引用溯源也通过 qa_app 聚合。
4. kb_web 不直接请求 qa_app。
5. 两个前端不直接访问 MinIO、Milvus、Redis、MySQL。
6. SSE 接口所在的 Nginx location 必须设置 proxy_buffering off。
7. 文件上传所在的 Nginx server 或 location 必须设置足够的 client_max_body_size。
```

---



## 5. 四仓库协作与发布方式



### 5.1 提交边界


| 仓库              | 可以提交                                                    | 不应提交                  |
| --------------- | ------------------------------------------------------- | --------------------- |
| `policy-qa-api` | 问答 API、会话、SSE、LLM、知识库内部 client、问答数据库迁移                  | 知识库解析、Milvus 写入、前端页面  |
| `policy-kb-api` | 知识库 API、Worker、MinerU、chunk、Milvus、MinIO、Redis、知识库数据库迁移 | 问答 LLM 编排、制度问答页面      |
| `policy-qa-web` | 问答页面、SSE client、引用面板、会话 UI、qa_web Nginx 配置              | 后端 Python 代码、知识库管理页面  |
| `policy-kb-web` | 知识库管理页面、上传、解析状态、分片、召回测试、kb_web Nginx 配置                 | 后端 Python 代码、制度问答聊天页面 |


推荐提交顺序：

```text
1. 后端接口契约先落地，包括 OpenAPI、请求响应示例、错误码。
2. 后端实现接口并补接口测试。
3. 前端按已稳定的契约接入 API。
4. 跨仓库联调问题优先判断是契约问题、实现问题还是代理配置问题。
5. 破坏性接口变更必须同时更新 OpenAPI、前端 API client 和联调说明。
```



### 5.2 CI 检查

每个仓库有自己的 CI，不因为其他仓库失败而阻塞本仓库的单元测试和构建。


| 仓库              | 必跑检查                                                                                 |
| --------------- | ------------------------------------------------------------------------------------ |
| `policy-qa-api` | `uv run pytest`、类型检查、lint、OpenAPI 生成检查、Docker build                                  |
| `policy-kb-api` | `uv run pytest`、Worker pipeline 单测、Milvus/Redis/MinIO 集成测试、OpenAPI 生成检查、Docker build |
| `policy-qa-web` | lint、typecheck、unit test、production build、Nginx 配置检查                                 |
| `policy-kb-web` | lint、typecheck、unit test、production build、Nginx 配置检查                                 |


跨仓库端到端测试可以放到部署流水线或单独的集成测试任务中，不放进四个仓库的基础 CI。

### 5.3 接口契约管理

```text
1. `policy-qa-api` 维护面向 `policy-qa-web` 的 OpenAPI。
2. `policy-kb-api` 维护面向 `policy-kb-web` 的 OpenAPI 和面向 `policy-qa-api` 的 internal API 文档。
3. 前端 API client 以 OpenAPI 或接口示例为准，不复制后端 schema 源码。
4. 内部接口使用 `/internal/api/v1` 前缀，必须有 internal_service_token。
5. 契约新增字段优先做向后兼容，删除或改名必须升版本。
```



### 5.4 发布边界

```text
1. `policy-kb-api` 发布会同时发布 kb_app 和 kb_worker，保证解析、chunk、索引逻辑同版本。
2. `policy-qa-api` 可以独立发布，只要 `policy-kb-api` 的 internal API 契约兼容。
3. `policy-qa-web` 可以独立发布，只要 `policy-qa-api` 的 `/api` 契约兼容。
4. `policy-kb-web` 可以独立发布，只要 `policy-kb-api` 的 `/api` 契约兼容。
5. 数据库迁移只由对应后端仓库管理，前端仓库不包含数据库迁移。
6. Nginx 代理配置随对应前端仓库发布，后端仓库只暴露服务端口。
```

---



## 6. 系统 A：制度问答开发计划



### 6.1 制度问答数据模型


| 表                  | 说明                       |
| ------------------ | ------------------------ |
| `qa_chat_sessions` | 会话主表，保存用户、标题、关联知识库、创建时间  |
| `qa_chat_messages` | 用户问题、模型回答、引用、耗时、token 信息 |
| `qa_feedbacks`     | 用户点赞、点踩、问题反馈             |


`qa_chat_messages.citations` 保存知识库系统返回的引用快照，避免后续文档变化后历史回答无法复现。

### 6.2 制度问答接口



#### 6.2.1 查询接口


| 接口                         | 方法   | 说明                      |
| -------------------------- | ---- | ----------------------- |
| `/api/v1/chat/completions` | POST | SSE 问答接口，支持多路召回、引用、多轮对话 |


请求：

```json
{
  "kb_ids": ["kb_xxx"],
  "conversation_id": "conv_xxx",
  "query": "入网机构需要满足哪些技术要求？",
  "stream": true,
  "top_k": 20,
  "rerank_top_k": 5
}
```

处理流程：

```text
1. 校验请求参数。
2. 读取 conversation_id 对应的历史消息。
3. 对追问做 query rewrite，生成 standalone_query。
4. 调用知识库系统 /internal/api/v1/retrieval。
5. 组装 prompt，要求答案必须基于引用内容。
6. 调用 openai 兼容 LLM。
7. 通过 SSE 返回 answer_delta。
8. 输出 citation 事件。
9. 保存 qa_chat_messages。
```

SSE 事件：

```text
event: retrieval_start
event: retrieval_result
event: answer_delta
event: citation
event: done
event: error
```

`done` 事件：

```json
{
  "conversation_id": "conv_xxx",
  "message_id": "msg_xxx",
  "answer": "机构应满足...[1]",
  "citations": [
    {
      "citation_id": 1,
      "kb_id": "kb_xxx",
      "doc_id": "doc_xxx",
      "chunk_id": "chunk_xxx",
      "filename": "支付制度.pdf",
      "page_start": 12,
      "page_end": 13,
      "element_ids": ["el_1", "el_2"]
    }
  ],
  "latency_ms": {
    "rewrite": 80,
    "retrieval": 520,
    "llm_first_token": 700,
    "total": 2600
  }
}
```



#### 6.2.2 会话历史接口


| 接口                                            | 方法     | 说明   |
| --------------------------------------------- | ------ | ---- |
| `/api/v1/chat/sessions`                       | GET    | 会话列表 |
| `/api/v1/chat/sessions`                       | POST   | 创建会话 |
| `/api/v1/chat/sessions/{session_id}`          | GET    | 会话详情 |
| `/api/v1/chat/sessions/{session_id}/messages` | GET    | 会话历史 |
| `/api/v1/chat/sessions/{session_id}`          | DELETE | 删除会话 |


会话详情返回：

```json
{
  "session_id": "conv_xxx",
  "title": "入网机构技术要求",
  "kb_ids": ["kb_xxx"],
  "created_at": "2026-07-17T10:00:00+08:00",
  "updated_at": "2026-07-17T10:10:00+08:00"
}
```



#### 6.2.3 文件溯源跳转接口

制度问答系统只做转发或聚合，不直接读取 MinIO。


| 接口                              | 方法   | 说明                |
| ------------------------------- | ---- | ----------------- |
| `/api/v1/chat/citations/source` | POST | 根据引用信息调用知识库系统溯源接口 |


请求：

```json
{
  "doc_id": "doc_xxx",
  "page": 12,
  "chunk_id": "chunk_xxx",
  "element_ids": ["el_1", "el_2"]
}
```

返回沿用知识库系统的溯源返回：

```json
{
  "doc_id": "doc_xxx",
  "page": 12,
  "preview_url": "minio-presigned-url",
  "highlights": [
    {
      "element_id": "el_1",
      "bbox": [100, 200, 500, 260],
      "text": "..."
    }
  ]
}
```



### 6.3 制度问答验收标准


| 维度  | 标准                              |
| --- | ------------------------------- |
| SSE | 前端可以持续接收 `answer_delta`         |
| 多轮  | 同一 `conversation_id` 支持追问       |
| 召回  | 不直接读 Milvus，只调用知识库系统召回接口        |
| 引用  | 回答中包含 `[1]`、`[2]`，并返回 citations |
| 历史  | 会话和消息可查询                        |
| 溯源  | 点击引用能获取知识库系统返回的页码和高亮            |


---



## 7. 系统 B：知识库开发计划



### 7.1 知识库数据模型


| 表                     | 说明                                                    |
| --------------------- | ----------------------------------------------------- |
| `users`               | 用户账号、密码 hash、状态、角色                                    |
| `roles`               | 角色定义                                                  |
| `user_kb_permissions` | 用户与知识库权限关系                                            |
| `knowledge_bases`     | 知识库基础信息、embedding 模型、chunk 策略、状态                      |
| `documents`           | 文件记录、MinIO 路径、解析状态、页数、hash                            |
| `parse_jobs`          | 解析任务主表，记录状态、错误、重试次数                                   |
| `parse_job_steps`     | 每个解析步骤状态，支持失败恢复                                       |
| `document_elements`   | MinerU 标准化后的 element，含页码、bbox、element_id              |
| `chunks`              | 分片结果，含 chunk_id、content、embedding_text、element_ids、状态 |
| `audit_logs`          | 登录、上传、删除、权限修改、分片修改等审计记录                               |




### 7.2 用户、权限和登录接口

这些接口属于后置管理能力，不阻塞主流程闭环。MVP 第一阶段可以用内部服务 token 或开发环境固定用户替代完整登录权限体系。


| 接口                               | 方法     | 说明                 |
| -------------------------------- | ------ | ------------------ |
| `/api/v1/auth/login`             | POST   | 登录，返回 access_token |
| `/api/v1/users`                  | GET    | 用户列表               |
| `/api/v1/users`                  | POST   | 创建用户               |
| `/api/v1/users/{user_id}`        | PUT    | 用户修改               |
| `/api/v1/users/{user_id}`        | DELETE | 用户删除               |
| `/api/v1/permissions/kb/{kb_id}` | PUT    | 设置知识库权限            |


权限角色：

```text
admin: 全部权限
editor: 上传文件、修改分片、召回测试
viewer: 查看知识库、查看文件、查看分片、召回测试
```



### 7.3 知识库接口


| 接口                                | 方法     | 说明    |
| --------------------------------- | ------ | ----- |
| `/api/v1/knowledge-bases`         | POST   | 创建知识库 |
| `/api/v1/knowledge-bases`         | GET    | 知识库列表 |
| `/api/v1/knowledge-bases/{kb_id}` | GET    | 知识库详情 |
| `/api/v1/knowledge-bases/{kb_id}` | PUT    | 修改知识库 |
| `/api/v1/knowledge-bases/{kb_id}` | DELETE | 删除知识库 |


创建请求：

```json
{
  "name": "支付制度知识库",
  "description": "支付相关制度、规范、操作手册",
  "embedding_model": "bge-large-zh",
  "chunk_strategy": "policy_default",
  "visibility": "private"
}
```



### 7.4 上传文件接口


| 接口                                                 | 方法     | 说明                                |
| -------------------------------------------------- | ------ | --------------------------------- |
| `/api/v1/knowledge-bases/{kb_id}/documents/upload` | POST   | 上传文件，写 MinIO，返回 doc_id，写 Redis 队列 |
| `/api/v1/knowledge-bases/{kb_id}/documents`        | GET    | 文件列表                              |
| `/api/v1/documents/{doc_id}`                       | GET    | 文件详情                              |
| `/api/v1/documents/{doc_id}/parse-job`             | GET    | 解析任务状态                            |
| `/api/v1/documents/{doc_id}/retry`                 | POST   | 失败后重试解析                           |
| `/api/v1/documents/{doc_id}`                       | DELETE | 删除文件、分片和 Milvus 索引                |


上传流程：

```text
1. 主流程阶段校验 internal_service_token 或默认开发用户，并校验文件类型、文件大小。
2. 计算文件 hash。
3. 原文件写入 MinIO。
4. 写入 documents 表，状态为 uploaded。
5. 创建 parse_jobs 和 parse_job_steps。
6. 写入 Redis 队列 queue:parse_document。
7. 返回 doc_id、job_id、status。
```

返回：

```json
{
  "doc_id": "doc_xxx",
  "job_id": "job_xxx",
  "status": "queued"
}
```



### 7.5 解析处理 Worker

Redis 队列：

```text
queue:parse_document
```

任务消息：

```json
{
  "job_id": "job_xxx",
  "doc_id": "doc_xxx",
  "kb_id": "kb_xxx",
  "minio_key": "raw/kb_xxx/doc_xxx.pdf"
}
```

解析步骤：


| Step | 名称        | 说明                              | 产物                       |
| ---- | --------- | ------------------------------- | ------------------------ |
| 1    | 文件下载      | 从 MinIO 下载原文件                   | local_file               |
| 2    | 文件类型识别    | 判断 PDF/Word/Excel/扫描件           | doc_type、pipeline_type   |
| 3    | MinerU 解析 | 调用 MinerU 生成结构化解析结果             | raw_parse_result.json    |
| 4    | 清洗标准化     | 统一为 elements                    | normalized_elements.json |
| 5    | 分片生成      | 按政策制度结构生成 chunk                 | chunks                   |
| 6    | 向量生成      | 生成 dense_vector 和 sparse_vector | vectors                  |
| 7    | 写 MySQL   | 写 document_elements、chunks      | MySQL rows               |
| 8    | 写 Milvus  | upsert 到 kb_chunks collection   | Milvus entities          |
| 9    | 状态回写      | document 状态改为 ready             | ready                    |


状态流转：

```text
uploaded -> queued -> parsing -> indexing -> ready
failed 可 retry
```

关键约束：

```text
1. 每个 step 必须幂等。
2. Step 之间只传产物 ID 或 MinIO key，不传大 JSON。
3. MinerU 原始结果使用 orjson 读写。
4. 解析失败必须记录 step_name、error_code、error_message。
5. 重试从失败 step 继续，不重复执行已成功的 OCR、解析、embedding。
```



### 7.6 Milvus Collection

推荐单 collection + `kb_id` 过滤：

```text
collection: kb_chunks

fields:
- id: VarChar, primary key, chunk_id
- kb_id: VarChar
- doc_id: VarChar
- chunk_id: VarChar
- content: VarChar
- embedding_text: VarChar
- page_start: Int64
- page_end: Int64
- element_ids: JSON
- metadata: JSON
- dense_vector: FloatVector
- sparse_vector: SparseFloatVector
- status: VarChar
- updated_at: Int64
```

索引策略：


| 字段              | 索引                                           |
| --------------- | -------------------------------------------- |
| `dense_vector`  | HNSW 或 IVF_FLAT，metric 使用 COSINE             |
| `sparse_vector` | SPARSE_INVERTED_INDEX 或 Milvus 支持的 sparse 索引 |
| `kb_id`         | 标量过滤                                         |
| `doc_id`        | 标量过滤                                         |
| `status`        | 标量过滤                                         |




### 7.7 LangChain Retriever 与 Milvus Hybrid Search

知识库系统内部使用 LangChain 默认 Retriever 抽象封装 Milvus Hybrid Search。

```python
class MilvusHybridRetriever(BaseRetriever):
    def _get_relevant_documents(self, query: str) -> list[Document]:
        ...
```

返回的 `Document.metadata` 必须包含：

```json
{
  "kb_id": "kb_xxx",
  "doc_id": "doc_xxx",
  "chunk_id": "chunk_xxx",
  "filename": "制度.pdf",
  "page_start": 12,
  "page_end": 12,
  "element_ids": ["el_1", "el_2"],
  "scores": {
    "dense": 0.78,
    "sparse": 12.1,
    "hybrid": 0.83,
    "rerank": 0.86
  }
}
```



### 7.8 知识库分片结果接口


| 接口                                  | 方法     | 说明              |
| ----------------------------------- | ------ | --------------- |
| `/api/v1/documents/{doc_id}/chunks` | GET    | 知识库分片结果列表       |
| `/api/v1/chunks/{chunk_id}`         | GET    | 分片详情            |
| `/api/v1/chunks/{chunk_id}`         | PUT    | 分片修改            |
| `/api/v1/chunks/{chunk_id}`         | DELETE | 分片删除            |
| `/api/v1/chunks/{chunk_id}/reindex` | POST   | 单分片重建 Milvus 索引 |


分片修改后执行：

```text
1. 更新 MySQL chunks.content 和 chunks.embedding_text。
2. 重新生成 dense_vector 和 sparse_vector。
3. upsert Milvus chunk。
4. 记录 audit_logs。
```



### 7.9 知识库召回测试接口


| 接口                                               | 方法   | 说明                   |
| ------------------------------------------------ | ---- | -------------------- |
| `/api/v1/knowledge-bases/{kb_id}/retrieval-test` | POST | 给管理端使用，测试知识库召回效果     |
| `/internal/api/v1/retrieval`                     | POST | 给制度问答系统使用，返回可引用的召回结果 |


请求：

```json
{
  "kb_ids": ["kb_xxx"],
  "query": "入网机构需要满足哪些技术要求？",
  "top_k": 20,
  "rerank_top_k": 5,
  "retrieval_mode": "hybrid"
}
```

返回：

```json
{
  "query": "入网机构需要满足哪些技术要求？",
  "results": [
    {
      "chunk_id": "chunk_xxx",
      "doc_id": "doc_xxx",
      "filename": "xxx.pdf",
      "content": "...",
      "page_start": 12,
      "page_end": 12,
      "element_ids": ["el_1", "el_2"],
      "scores": {
        "dense": 0.78,
        "sparse": 12.1,
        "hybrid": 0.83,
        "rerank": 0.86
      }
    }
  ],
  "latency_ms": {
    "embedding": 80,
    "milvus_hybrid": 120,
    "rerank": 300,
    "total": 520
  }
}
```



### 7.10 文件溯源预览接口


| 接口                                           | 方法   | 说明                              |
| -------------------------------------------- | ---- | ------------------------------- |
| `/api/v1/documents/{doc_id}/preview`         | GET  | 管理端预览文件页                        |
| `/api/v1/documents/{doc_id}/source`          | POST | 根据页码、element_id、chunk_id 返回高亮信息 |
| `/internal/api/v1/documents/{doc_id}/source` | POST | 给制度问答系统调用                       |


请求：

```json
{
  "page": 12,
  "element_ids": ["el_1", "el_2"],
  "chunk_id": "chunk_xxx"
}
```

返回：

```json
{
  "doc_id": "doc_xxx",
  "page": 12,
  "preview_url": "minio-presigned-url",
  "highlights": [
    {
      "element_id": "el_1",
      "bbox": [100, 200, 500, 260],
      "text": "..."
    }
  ]
}
```



### 7.11 知识库验收标准

主流程验收：


| 维度        | 标准                                                     |
| --------- | ------------------------------------------------------ |
| 知识库       | 可创建、查看列表、查看详情                                          |
| 上传        | 文件写入 MinIO，返回 doc_id，写入 Redis 队列                       |
| Worker    | MinerU 解析成功，失败可诊断                                      |
| 分片        | 分片写入 MySQL，包含 page、element_ids、embedding_text          |
| Milvus    | dense + sparse 数据写入成功，支持 Hybrid Search                 |
| Retriever | 使用 LangChain 默认 Retriever 抽象封装检索                       |
| 召回        | 返回内容、分数、文件、页码、chunk_id、element_ids                     |
| 溯源        | 根据 doc_id、page、element_ids 返回 preview_url 和 highlights |


后置管理验收：


| 维度   | 标准                      |
| ---- | ----------------------- |
| 登录   | 用户可登录并获得 token          |
| 权限   | 用户只能访问授权知识库             |
| 分片治理 | 可修改、删除分片，并重建索引          |
| 审计   | 权限、用户、分片变更写入 audit_logs |


---



## 8. 两个后端系统的内部集成契约



### 8.1 制度问答调用知识库召回

制度问答系统调用：

```text
POST /internal/api/v1/retrieval
```

认证方式：

```text
Authorization: Bearer <internal_service_token>
X-Request-ID: <request_id>
```

知识库系统必须返回可直接用于 LLM prompt 和 citation 的结果。

### 8.2 制度问答调用知识库溯源

制度问答系统调用：

```text
POST /internal/api/v1/documents/{doc_id}/source
```

知识库系统必须返回：

```text
1. 预览 URL。
2. 页码。
3. element 高亮框。
4. element 文本。
```



### 8.3 错误码约定


| 错误码                    | 场景            |
| ---------------------- | ------------- |
| `KB_NOT_FOUND`         | 知识库不存在        |
| `DOCUMENT_NOT_FOUND`   | 文件不存在         |
| `CHUNK_NOT_FOUND`      | 分片不存在         |
| `KB_PERMISSION_DENIED` | 无知识库权限        |
| `DOCUMENT_NOT_READY`   | 文件尚未解析完成      |
| `RETRIEVAL_FAILED`     | Milvus 召回失败   |
| `SOURCE_NOT_FOUND`     | 溯源定位失败        |
| `LLM_FAILED`           | 制度问答 LLM 调用失败 |


---



## 9. 开发里程碑



### 阶段 1：共享基础工程和主链路骨架，2-3 天

交付：

```text
policy-qa-api 仓库初始化
policy-kb-api 仓库初始化
policy-qa-web 仓库初始化
policy-kb-web 仓库初始化
policy-qa-api uv 项目初始化
policy-kb-api uv 项目初始化
policy-qa-web 前端项目骨架
policy-kb-web 前端项目骨架
policy-qa-api FastAPI 骨架
policy-kb-api FastAPI 骨架
policy-kb-api kb_worker 骨架
policy-qa-web/deploy/nginx/qa_web.conf
policy-kb-web/deploy/nginx/kb_web.conf
四个仓库 README
四个仓库基础 CI
统一响应结构
统一 request_id
loguru 日志
环境变量配置
开发环境固定 internal_service_token
默认开发用户上下文
```

验收：

```text
qa_app /health 返回 ok
kb_app /health 返回 ok
qa_web 可通过 `/api/health` 访问 qa_app 健康检查
kb_web 可通过 `/api/health` 访问 kb_app 健康检查
日志带 request_id
两个后端仓库可分别用 uvicorn 启动
两个后端仓库可分别用 gunicorn 启动
Nginx 可分别托管 qa_web、kb_web 静态资源
制度问答系统可以用 internal_service_token 调用知识库系统
四个仓库可以独立提交、独立跑 CI、独立构建镜像或静态产物
```



### 阶段 2：知识库主流程入口，3-4 天

交付：

```text
知识库创建
知识库列表
知识库详情
kb_web 知识库列表页
kb_web 知识库创建入口
kb_web 知识库详情页
上传文件
kb_web 文件上传组件
写 MinIO
写 Redis 队列
documents 落库
parse_jobs 落库
解析状态查询
kb_web 解析状态展示
```

验收：

```text
可创建知识库
kb_web 可通过 `/api/v1/knowledge-bases` 展示知识库列表
可上传文件并返回 doc_id
kb_web 上传文件时不直连后端端口，只请求相对路径 `/api`
Redis 队列可看到解析任务
可查询文件状态和解析任务状态
Nginx 上传代理允许目标文件大小
```



### 阶段 3：知识库 Worker、解析和 chunk 入库，5-7 天

交付：

```text
Redis 消费
MinerU 解析
orjson 保存大 JSON 到 MinIO
element 标准化
chunk 生成
分片写 MySQL
kb_web 分片列表页
kb_web 文件解析状态轮询
失败 step 记录
失败重试
```

验收：

```text
PDF/Word 可解析成 elements 和 chunks
失败任务有明确 error_message
kb_web 可展示 failed step、error_message 和 retry 入口
重试不产生重复 chunk
chunks 表包含 content、embedding_text、page、element_ids
kb_web 可按文件查看 chunk 内容、页码和 element_ids
```



### 阶段 4：知识库 Milvus Hybrid Search 和内部召回，4-5 天

交付：

```text
Milvus collection 初始化
dense_vector 写入
sparse_vector 写入
LangChain Retriever 封装
知识库召回测试接口
kb_web 召回测试页
内部召回接口
Rerank 接入
```

验收：

```text
召回测试返回 top_k 结果
kb_web 召回测试页可展示 content、score、doc_id、page、chunk_id
结果包含 doc_id、page、chunk_id、element_ids、scores
制度问答可通过内部接口调用召回
召回 P95 小于 3 秒，不含 LLM 生成
```



### 阶段 5：制度问答主流程，4-5 天

交付：

```text
SSE 查询接口
qa_web 问答页面
qa_web SSE 客户端处理
调用知识库内部召回
调用 openai 兼容 LLM
引用编排
qa_web 引用列表展示
基础会话消息持久化
qa_web 会话列表和会话历史展示
会话历史接口
```

验收：

```text
用户可发起问答
qa_web 通过 `/api/v1/chat/completions` 接收 answer_delta
Nginx 代理 SSE 不缓冲，前端可以逐 token 或逐片段渲染
回答包含引用
会话历史可查询
```



### 阶段 6：溯源预览和端到端闭环，2-3 天

交付：

```text
文件页预览接口
element 高亮接口
内部溯源接口
制度问答引用跳转
qa_web 引用预览面板
kb_web 文件预览和 element 高亮
Nginx `/api` 代理端到端验证
端到端链路日志
```

验收：

```text
doc_id + page + element_ids 能返回 preview_url 和 highlights
制度问答答案可点击引用并定位到文件页
qa_web 点击 citation 只调用 qa_app 的 `/api/v1/chat/citations/source`
kb_web 管理端预览只调用 kb_app 的 `/api/v1/documents/{doc_id}/source`
上传文件后可解析、检索、问答、溯源
浏览器请求中不出现 `:8001`、`:8002` 后端直连地址
```



### 阶段 7：主流程增强，3-4 天

交付：

```text
多轮 query rewrite
qa_web 多轮对话状态保持
Rerank 参数调优
chunk 策略调优
kb_web 召回 bad case 记录入口
召回 bad case 记录
解析失败重试增强
四仓库部署文档初版
```

验收：

```text
同一 conversation_id 可追问
典型问题召回结果可解释
Worker 失败可重试
两个前端的生产构建产物可由 Nginx 托管
四个仓库发布顺序和回滚方式清晰
```



### 阶段 8：后置管理能力，4-5 天

交付：

```text
登录
kb_web 登录页
用户列表
kb_web 用户列表页
用户修改
用户删除
权限设置
kb_web 权限设置页
分片列表
分片修改
分片删除
单分片重建索引
kb_web 分片人工治理页面
审计日志
```

验收：

```text
管理员可登录
kb_web 登录后使用 token 调用 `/api`
无权限用户不能访问未授权知识库
修改分片后 Milvus 同步更新
删除分片后召回不再出现
关键管理操作写入 audit_logs
```

---

