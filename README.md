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

## 工作台与 PlanZeal

- 底部入口为今日、任务、产品、复盘、设置。收集箱在今日，个人目标和向上对齐在任务。
- 在「向上对齐」预览 CLI 返回的主管目标与可承接里程碑，确认后选取并编辑个人草稿。目标详情中的推送操作会提交此目标和跨年度待同步的里程碑。个人 KR 补充、产品绑定、事件记录保存在数据目录的 `goal-workspace.json`。
- 编辑个人里程碑时可选择产品中的「系统 + 里程碑」。需求、版本和任务据此汇总。若产品侧改名，需重新核对绑定。
- 任务使用现有记录 ID。推送到 PlanZeal 后保留本地任务、进展、附件与关联。点击任务的更新按钮可选择重新拉取，拉取会覆盖对应的任务字段。推送前先发布尚未在 PlanZeal 创建的目标。远端操作需可用的 pz CLI 和已登录账号。
- 投入分析按设备本地时间统计；每周一开始，含未关联任务，未记录完成时间的任务不计。实际占比为该目标已完成任务数除以全部已完成任务数，不代表工时。少于三个目标时只显示对照表。
- 运行 `node --test test/*.test.mjs` 使用临时数据和模拟服务验证。
