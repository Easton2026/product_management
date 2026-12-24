---
name: korin-desk
description: 通过 `kd` 命令行操作 Korin Desk（产品需求、版本规划、本地任务、任务进展、个人目标与 PlanZeal 同步、元数据字典、规划文档、周报复盘、企微通知与状态诊断）。适用于命令行或外部 Agent 直接读写 `~/.dsh/korin-desk/` 数据，所有读/写命令均支持 `--json` 稳定输出与无副作用 `--dry-run` 离线预览。
---

# Korin Desk CLI (`kd`) 使用手册

`kd` 是 Korin Desk 的官方零依赖命令行工具（Node >= 22.13.0，内置 `node:sqlite`），与 DSH 桌面端共享同一套 `~/.dsh/korin-desk/` 数据目录与核心服务。跨端并发写入通过 SQLite 事务内快照 `revision` 冲突校验（`SNAPSHOT_CONFLICT`）保护，而非仅依赖 WAL 模式。

## 触发场景

当用户需要以下操作时使用 `kd`：
- 需求库管理：查询、筛选、新建、编辑、绑定/解绑父子需求、删除需求、导出与企微表格导入（自动排除计划/随手记/资料等非需求记录）
- 版本管理：查看版本列表/详情/关联需求、新建或编辑版本、维护 UAT 与发版时间、生成发版资料包与版本交付总结
- 任务与进展：新建/拆分子任务、调整象限、标记完成/重开、设置阻塞/会议/材料状态、关联里程碑/版本/需求、记录与增量同步任务进展
- 目标与 PlanZeal 同步：查看/保存/发布个人 OKR 与季度里程碑，将本地任务（含进展记录）推送到 PlanZeal 或从 PlanZeal 拉取/暂存/转换/承接指派任务（远端同步前提：本机已安装并登录 PlanZeal CLI `pz`）
- 字典、规划、周报与通知：维护元数据字典、HTML 规划文档、周报复盘、产品周会纪要与企微群机器人通知（URL 输出自动脱敏为 `[REDACTED]`），以及纯只读状态诊断

## 全局选项与约定

- `--json`：**Agent 调用强烈建议始终附加**，仅向 stdout 输出单个 JSON 对象；成功为 `{ "ok": true, ... }`（预览附带 `"dryRun": true`），失败为 `{ "ok": false, "code": "...", "error": "...", "details"?: ... }`
- `--data-dir <path>`：覆盖默认数据目录（严格优先级：`--data-dir` > `KORIN_DESK_DATA_DIR` > `$DSH_HOME/korin-desk` > `~/.dsh/korin-desk`；缺少路径或传入空白/`--data-dir=` 返回退出码 `2`）
- `--dry-run`：离线预览写操作，执行同套本地参数校验，**不初始化目录、不修改源库/WAL/SHM/JSON/输出文件、不发起任何远端请求或外发通知**；无法离线核实的远端状态显式标记 `"remoteValidated": false`
- `--yes`：所有破坏性操作**必须**显式传入独立 `--yes`（禁止 `--yes=true` / `--yes false` 等含混写法，`--yes=false` 不授权），否则拒绝执行并返回退出码 `2` (`CONFIRM_REQUIRED`)。受保护命令包括：
  - `kd demand rm`
  - `kd version rm`
  - `kd task rm`
  - `kd progress rm`
  - `kd goal rm`
  - `kd goal milestone-rm`
  - `kd roadmap rm`
  - `kd review rm`
  - `kd pz convert-to-local --remove-from-pz`
- `--`：参数终止符；第一处独立 `--` 之后的所有参数均按位置参数原样传递（含 `--yes`、`--json`、`--help`）
- 破坏性命令与外发命令拒绝未知参数（返回退出码 `2` / `UNKNOWN_FLAG`），防止拼错 `--webhooks` 误落默认群
- 退出码：
  - `0`：成功
  - `1`：运行时/外部失败、快照冲突（`SNAPSHOT_CONFLICT`）、数据损坏（`DATA_READ_FAILED`）或部分完成（`PZ_REMOVE_FAILED`、`PROGRESS_SYNC_FAILED`、`NOTIFY_FAILED`）
  - `2`：参数错误、非法布尔值、未知危险参数、输入文件不存在或未确认破坏性操作
  - `3`：业务目标不存在、ID/版本号前缀歧义或数据库未初始化（`DB_NOT_FOUND`）

## 常用命令速查

### 1. 状态诊断（纯只读，不初始化库、不联网、不调用 git/pz）
```bash
kd status --json
```

### 2. 需求管理 (`kd demand`)
```bash
# 列表与筛选（subview: all | active | unscheduled；仅包含需求记录）
kd demand list --system 智链平台 --subview active --json
kd demand list --search "计费" --priority P0 --json

# 详情（支持完整 ID 或唯一前缀）
kd demand get <id-or-prefix> --json

# 新建（支持 --parent 挂靠已有父需求，强制单层父子结构；拒绝非需求系统）
kd demand add --title "Token 账单导出" --system 智链平台 --priority P1 --version V2.1 --milestone "M4 商业化结算闭环" --json

# 编辑
kd demand edit <id> --status 开发中 --acceptance-date 2027-01-20 --launch-date 2027-01-25 --json

# 父子关联 / 解绑
kd demand link <childId> --parent <parentId> --json
kd demand link <childId> --clear --json

# 删除（自动清空子需求 parent_id 及版本引用，需 --yes）
kd demand rm <id> --yes --json

# 导出与企微表格原子导入（单次快照合并提交）
kd demand export --xlsx --system 智链平台 --out ./demands.xlsx --json
kd demand export --csv --out ./demands.csv --json
kd demand export --md --json
kd demand import-wecom ./wecom-sheet.xlsx --json
```

### 3. 版本管理 (`kd version`)
```bash
kd version list --system 智链平台 --json
kd version get V2.1 --json
kd version add --version-no V2.1 --system 智链平台 --uat-date 2027-01-20 --launch-date 2027-01-25 --json
kd version edit V2.1 --status 测试中 --summary "商业化账单版本" --json
kd version docs V2.1 --out ./release-docs --unpack --json
kd version summary V2.1 --json
# 手工摘要默认受保护，后续自动读取不会覆盖，仅显式 --refresh 或再次 --set 可替换
kd version summary V2.1 --set "完成商业化计费与账单导出闭环" --json
kd version summary V2.1 --refresh --json
kd version rm V2.1 --yes --json
```

### 4. 本地任务 (`kd task`)
```bash
kd task list --status todo --quadrant q1 --json
kd task get <id> --json

# 新建任务与子任务（子任务自动继承父任务象限、截止日、相关方与目标）
kd task add "评审 Token 计费方案" --quadrant q1 --deadline 2027-01-15 --stakeholders 天眼,控制塔 --json
kd task add-sub <parentId> "准备计费口径对比表" --json

# 编辑 / 移动象限 / 完成 / 重开
kd task edit <id> --deadline 2027-01-18 --description "补充阶梯报价" --json
kd task move <id> q2 --json
kd task done <id> --json
kd task undo <id> --json

# 阻塞 / 会议 / 材料状态
kd task block <id> --reasons "等待财务确认税率" --type waiting --json
kd task block <id> --clear --json
kd task meeting <id> scheduled --json
kd task materials <id> pending --json

# 关联里程碑 / 版本 / 需求（写入 task-links.json）
kd task link <id> --milestones "M4 商业化结算闭环" --versions V2.1 --demands <demandId> --json

# 承接 PlanZeal 指派任务 / 删除任务（需 --yes）
kd task adopt-assigned <assignedId> --json
kd task rm <id> --yes --json
```

### 5. 任务进展 (`kd progress`)
```bash
kd progress list <taskId> --json
kd progress add <taskId> "已完成账单接口评审，本周提测" --json
# 若任务已绑定 PlanZeal，--sync 仅按时间升序追加未同步进展步骤（不修改远端任务标题/象限/状态）
kd progress add <taskId> "UAT 验收通过" --sync --json
# 删除进展需显式 --yes
kd progress rm <taskId> <entryId> --yes --json
```

### 6. 目标与季度里程碑 (`kd goal`)
```bash
kd goal list --offline --json
kd goal list --year 2027 --json
kd goal save --kind goal --name "智链平台商业化落地" --weight 40 --year 2027 --json
# 编辑已有目标时按传入字段合并，未传字段（如 weight、description）自动保留
kd goal save --kind goal --id <goalId> --name "智链平台商业化闭环" --json
kd goal save --kind milestone --goal-id <goalId> --title "Q1 桌面端正式上线" --year 2027 --quarter 1 --json
kd goal publish <goalId> --json
kd goal rm <goalId> --yes --json
kd goal milestone-rm <milestoneId> --yes --json
```

### 7. PlanZeal 同步 (`kd pz`)
> 前提：本机已安装并登录 `pz` CLI。
```bash
kd pz whoami --json
kd pz tasks --status todo --json
kd pz assigned --json
# 推送本地任务（含未同步进展按时间升序转为步骤）
kd pz push <localTaskId> --json
kd pz pull <localTaskId> --json
kd pz stage <remoteTaskId> --json
kd pz reconcile <localTaskId> --remote-id <remoteId> --json
# 远端转本地（若需同步删除远端，须同时传 --remove-from-pz 与独立 --yes）
kd pz convert-to-local <remoteTaskId> --json
kd pz convert-to-local <remoteTaskId> --remove-from-pz --yes --json
```

### 8. 元数据字典 (`kd dict`)
```bash
kd dict get --json
kd dict set --systems "智链平台,业务中台,技术中台" --stakeholders "天眼,控制塔,JusGo" --json
```

### 9. 规划文档 (`kd roadmap`)
```bash
kd roadmap list --system 智链平台 --json
kd roadmap add ./plan-2027.html --title "2027 年度规划" --system 智链平台 --year 2027 --json
kd roadmap edit <id> --summary "更新 Q2 节奏" --json
kd roadmap sync <id> --json
kd roadmap rm <id> --yes --json
```

### 10. 周报复盘与周会 (`kd review`)
```bash
kd review list --json
kd review save --week 2026-W52 --rag on_track --launched-summary "本周 2 个版本按期上线，无阻断。" --json
kd review weekly-meeting --date 2026-12-24 --json
kd review rm 2026-W52 --yes --json
```

### 11. 企微群通知 (`kd notify`)
```bash
# 查看与保存配置时，CLI 输出统一将 URL 脱敏为 [REDACTED]
kd notify config --json
kd notify config --add-webhook --id wh_prod --name "产品协同群" --url "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..." --default --json
# 显式指定目标群，或省略 --webhooks 时使用已配置的默认群；任意群投递失败返回退出码 1 (NOTIFY_FAILED)
kd notify send --content "V2.1 已提测，请相关方关注 UAT 验收" --webhooks wh_prod --json
```

## Agent 安全操作规范

1. **先查后改**：修改或删除前先用 `list` / `get --json` 确认目标 ID，避免前缀歧义（退出码 `3`）。
2. **删除必确认**：所有 `rm`、`milestone-rm` 及 `pz convert-to-local --remove-from-pz` 须经用户明确确认后再带独立 `--yes` 执行；不确定影响范围时先跑 `--dry-run`。
3. **部分完成不自动重试**：
   - `kd pz convert-to-local --remove-from-pz` 报 `1/PZ_REMOVE_FAILED` 时，本地任务与迁移已落盘，切勿盲目重试，先核对远端任务状态。
   - `kd progress add --sync` 报 `1/PROGRESS_SYNC_FAILED` 时，本地进展已落盘且 `details` 会标出已确认与未确认 ID，切勿自动重复执行。
   - `kd notify send` 报 `1/NOTIFY_FAILED` 时，检查 `details.results` 中各群成败，勿整批重发造成重复通知。
4. **快照冲突与 PlanZeal 同步规则**：
   - 若写入返回 `1/SNAPSHOT_CONFLICT`，说明桌面端或另一进程已修改数据，请重新读取最新状态后再合并修改。
   - 本地任务关联了本地草稿目标（`kg_*` / `km_*`）时，须先执行 `kd goal publish <goalId>` 再执行 `kd pz push <localTaskId>`。
   - 若 `kd pz push` 返回不确定状态（`pzUncertain`），切勿重复新建，先通过 `kd pz tasks` 核对远端，再用 `kd pz reconcile <localTaskId> [--remote-id <rid>]` 修复关联。
