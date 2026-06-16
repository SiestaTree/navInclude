# navInclude

> C++ CMake 项目 include 依赖关系图可视化工具

[![Python](https://img.shields.io/badge/Python-3.12+-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
[![Cytoscape.js](https://img.shields.io/badge/Cytoscape.js-3.28-blueviolet.svg)](https://js.cytoscape.org/)
[![Version](https://img.shields.io/badge/version-0.2.0-orange.svg)](pyproject.toml)

给定一个包含 `CMakeLists.txt` 的 C++ 项目路径，自动解析所有 CMake target、源文件、头文件及库依赖关系，从 `main()` 函数出发递归追踪 `#include` 链，最终在 Web 界面中以现代交互式依赖图展示全部关系。

---

## ✨ 特性

- **CMake File API 解析** — 运行 cmake 获取精确的 target、源文件、头文件、include 路径和依赖关系；cmake 不可用时自动回退到静态文本解析
- **PUBLIC/PRIVATE 可见性** — 每个 target 的文件使用自己的有效 include 路径，避免 PRIVATE 头文件跨 target 泄露
- **递归 Include 追踪** — 从 `main()` 函数出发，BFS 递归扩散追踪全部 `#include` 链
- **外部库终点** — `<vector>`、`<string>` 等标准库头文件作为灰色终端节点
- **交互式图可视化** — Cytoscape.js + dagre 层级布局，支持拖拽、缩放、搜索、高亮
- **Target 容器/节点双模式** — 一键切换 Target 作为容器框（文件嵌套）或独立节点（归属线连接）
- **节点隐藏/恢复** — 点击 ✕ 隐藏任意节点，侧边栏统一管理，支持一键隐藏全部标准库
- **中英文切换** — 界面完整双语支持，偏好保存到 localStorage
- **目录浏览器** — 内置文件树，跨平台浏览选择项目文件夹
- **深色主题** — 现代深色 UI，玻璃态面板

## 🚀 快速开始

### 安装

```bash
# 克隆项目
git clone git@github.com:SiestaTree/navInclude.git
cd navInclude

# 安装依赖 (需要 Python 3.12+ 和 uv)
uv sync
```

### 运行

```bash
# 启动服务器
uv run uvicorn navinclude.main:app

# 开发模式（代码变更自动重载）
uv run uvicorn navinclude.main:app --reload

# 浏览器打开
# http://localhost:8000
```

### 使用

1. 在输入框中输入 C++ CMake 项目路径（或点击 📁 浏览选择）
2. 点击 **Analyze**
3. 依赖图自动生成，所有文件节点、include 关系、target 结构一览无余

### 测试项目

```bash
# 简单测试用例
examples/test-cpp-project/

# 复杂测试用例 (6 targets, 29 nodes, 58 edges)
examples/complex-project/
```

## 🏗 架构

```
浏览器 (Cytoscape.js 交互图)
        ↑ HTTP
FastAPI 服务器
        ↑
┌──────────────────────────┐
│  cmake_parser.py         │  ← CMake File API (codemodel-v2) + 静态回退
│  include_scanner.py      │  ← 正则 #include 扫描 + BFS 递归扩散
│  graph_builder.py        │  ← 图节点/边构建 + target 归属传播
│  models.py               │  ← Pydantic 数据模型
└──────────────────────────┘
        ↑
    CMake 项目
```

### 项目结构

```
navinclude/
├── pyproject.toml
├── README.md
├── src/navinclude/
│   ├── __init__.py
│   ├── main.py              # FastAPI 入口 + API 路由 + /api/browse
│   ├── models.py            # FileNode, IncludeEdge, TargetInfo, GraphData
│   ├── cmake_parser.py      # CMake File API 解析 + 静态回退
│   ├── include_scanner.py   # 正则 #include 扫描 + per-target 路径
│   └── graph_builder.py     # 图构建: 节点分类 + target_dep + target 容器
├── static/
│   ├── index.html           # Web UI
│   ├── css/style.css        # 深色主题
│   └── js/
│       ├── i18n.js           # 中英文翻译
│       ├── api.js            # 后端 API 封装
│       ├── file-browser.js   # 目录浏览器
│       ├── graph.js          # Cytoscape.js 图初始化/样式/交互/隐藏/双模式
│       └── app.js            # 主应用逻辑
├── examples/
│   ├── test-cpp-project/    # 简单测试项目
│   └── complex-project/     # 复杂测试项目 (多 target, 头文件模板, 孤立文件)
└── uv.lock
```

## 📊 节点 & 边类型

### 节点

| 类型 | 颜色 | 形状 | 说明 |
|------|------|------|------|
| Source (.cpp) | 🔵 蓝色 `#4FC3F7` | 圆角矩形 | 源文件 |
| Header (.h) | 🟢 绿色 `#81C784` | 圆角矩形 | 头文件 |
| External Lib | ⚫ 灰色 `#616161` | 菱形 | 外部库 / 标准库 |
| Entry (main) | 🟠 橙色 `#FFB74D` | 圆角矩形+粗边框 | 含 main() 的入口文件 |
| Target (容器模式) | 空心框+彩色边框 | 大圆角矩形 | CMake target 容器 |
| Target (节点模式) | 实心小方块 | 小圆角矩形 | CMake target 节点 |

### 边

| 类型 | 样式 | 说明 |
|------|------|------|
| `#include` | 实线箭头 → | 文件间的 #include 关系 |
| Target Dep | 粗橙色箭头 → | target 间依赖 (target_link_libraries) |
| Target Member (节点模式) | 点线 --- | target → 文件归属 |

## 🔧 API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| `POST` | `/api/analyze` | 分析 CMake 项目，返回完整图数据 |
| `GET` | `/api/graph` | 获取缓存的分析结果 |
| `POST` | `/api/browse` | 浏览文件系统目录 |
| `GET` | `/api/health` | 健康检查 |

## 🧪 测试验证

项目包含两个测试用例，涵盖以下场景：

| 场景 | 覆盖 |
|------|:---:|
| 单可执行 / 多可执行 target | ✅ |
| 静态库 / 动态库 target | ✅ |
| target_link_libraries 依赖 | ✅ |
| 嵌套 include 链 (3+ 层) | ✅ |
| 文件中间及函数体内的 #include | ✅ |
| 头文件模板 (.hpp) / 纯头文件 | ✅ |
| 外部标准库节点 | ✅ |
| 孤立文件 (未在任何 target) | ✅ |
| PUBLIC vs PRIVATE include 路径 | ✅ |
| 文件的跨 target include | ✅ |

## ⚠️ 已知限制

- **条件编译宏** — `#ifdef` / `#if` / `#else` 不会被求值，所有分支的 `#include` 都会被扫描。图中展示的是**全量潜在依赖**，而非特定构建配置的实际依赖
- **注释中的 include** — 正确忽略，不会误识别
- **静态回退** — CMake 不可用时静态解析能力有限（不支持 generator expressions、复杂变量替换）
- **编译数据库** — 优先依赖 CMake File API，`compile_commands.json` 作为 include 路径的补充

## 📝 License

MIT

## 👤 作者

Flos
