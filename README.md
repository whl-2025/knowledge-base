# 知识库管理系统

基于 React + Ant Design 的前端知识库管理平台，支持文档上传、OCR 结构化解析切片、向量检索测试，可平替 RAGFlow 的基本构建流程。

## 功能

- **用户登录**：邮箱 + 密码登录（Mock 模式任意输入可登录）
- **文档工作台**：上传 → 解析切片 → 检索测试 一站式流程
- **OCR 结构化切片**：基于 OCR 元素（标题/段落/表格/列表）切片，保留溯源信息
- **向量检索**：Query 语义检索，展示相似度分数和 OCR 元素溯源

## 技术栈

- React 18 + TypeScript
- Ant Design 5
- Vite 6
- React Router 6

## 快速开始

```bash
npm install
npm run dev
```

访问 http://localhost:3000

## 对接后端

1. 修改 `src/api/request.ts` 中 `USE_MOCK = false`
2. 配置环境变量 `VITE_API_BASE_URL` 指向后端 API 地址
3. API 接口约定见 `src/api/` 目录

### 接口列表

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 登录 | POST | `/auth/login` | `{ email, password }` |
| 上传 | POST | `/files/upload` | `multipart/form-data` |
| 解析 | POST | `/files/{file_id}/parse` | OCR + 切片 + 向量入库 |
| 检索 | POST | `/search` | `{ query, top_k }` |

## 目录结构

```
src/
├── api/          # API 调用层（Mock/真实切换）
├── mock/         # Mock 数据
├── types/        # TypeScript 类型
├── utils/        # 工具函数
├── layouts/      # 布局组件
├── pages/        # 页面
└── router/       # 路由配置
```
