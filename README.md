# dsh-korin-desk

Korin Desk 产品需求与发版管理工作台的 **DSH（DeepSeek Harness）全栈插件版**（由原 Korin Desk 完整搬运）。

## 目录结构

- `package.json` / `cordis.patch.yml`：DSH 插件清单与 Cordis 注入配置
- `src/host.js`：DSH Host 后端半片，挂载 `/korin-desk/*` 路由（含鉴权、API、静态托管）
- `src/client.js`：DSH Client 前端半片，在侧边栏注册「Korin Desk」工作台入口
- `core/`：原 Korin Desk 核心后端模块（`database.js`、`ai-service.js`、`release-service.js`）
- `web/`：原 Korin Desk 完整前端工作台（API 自动适配 `/korin-desk/api/*`）
- `templates/release/`：发版公告、需求清单、用户验收报告 Office 模板
- `scripts/`：产品周会生成脚本与本地独立预览脚本（`dev-preview.mjs`）

## 数据目录

- 默认隔离存储在 `~/.dsh/korin-desk/`（不改动原 `需求工具项目/Korin Desk Mac/app/CoreStudioData`）。
- 如需挂载已有历史库，可设置环境变量：`KORIN_DESK_DATA_DIR=/你的/CoreStudioData路径`。

## 本地独立验证（不改 DSH 配置即可试跑）

```bash
node scripts/dev-preview.mjs
```

打开 `http://127.0.0.1:8788/korin-desk/index.html` 即可预览完整工作台与全部接口。
