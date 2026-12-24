---
name: korin-desk
description: 通过 `kd` 命令行操作 Korin Desk（产品需求、版本规划、本地任务、任务进展、个人目标与 PlanZeal 同步、元数据字典与状态诊断）。适用于命令行或外部 Agent 直接读写 `~/.dsh/korin-desk/` 数据，所有读/写命令均支持 `--json` 稳定输出与 `--dry-run` 预览。
---

# Korin Desk CLI (`kd`) 使用手册

`kd` 是 Korin Desk 的官方零依赖命令行工具（Node >= 22），与 DSH 桌面端共享同一套 `~/.dsh/korin-desk/` 数据目录（SQLite WAL 模式并发安全）与核心服务。

## 触发场景

当用户需要以下操作时使用 `kd`：
- 需求库管理：查询、筛选、新建、编辑、绑定/解绑父子需求、删除需求
- 版本管理：查看版本列表/详情/关联需求、新建或编辑版本、维护 UAT 与发版时间
- 任务与进展：新建/拆分子任务、调整象限、标记完成/重开、设置阻塞/会议/材料状态、关联里程碑/版本/需求、记录任务进展
- 目标与 PlanZeal 同步：查看/保存/发布个人 OKR 与季度里程碑，将本地任务（含进展记录）推送到 PlanZeal 或从 PlanZeal 拉取/承接指派任务
- 字典与诊断：查看/更新系统与业务方元数据字典，检查数据目录与各表计数

## 全局选项与约定

- `--json`：**Agent 调用强烈建议始终附加**，成功输出 `{ "ok": true, ... }`，失败输出 `{ "ok": false, "error": "...", "code": "..." }`
- `--data-dir <path>`：覆盖默认数据目录（优先级：`--data-dir` > `KORIN_DESK_DATA_DIR` > `$DSH_HOME/korin-desk` > `~/.dsh/korin-desk`）
- `--dry-run`：写操作仅预览，不修改 SQLite 或 JSON 文件
- `--yes`：所有破坏性删除命令（`demand rm` / `version rm` / `task rm` / `goal rm` / `goal milestone-rm`）**必须**显式传入 `--yes`，否则拒绝执行并返回退出码 `2`
- 退出码：`0` 成功，`1` 运行错误，`2` 参数错误或缺少确认，`3` 目标不存在或 ID 前缀歧义

## 常用命令速查

### 1. 状态诊断
```bash
kd status --json
```

### 2. 需求管理 (`kd demand`)
```bash
# 列表与筛选（subview: all | active | unscheduled）
kd demand list --system 智链平台 --subview active --json
kd demand list --search "计费" --priority P0 --json

# 详情（支持完整 ID 或唯一前缀）
kd demand get <id-or-prefix> --json

# 新建（支持 --parent 挂靠已有父需求，强制单层父子结构）
kd demand add --title "Token 账单导出" --system 智链平台 --priority P1 --version V2.1 --milestone "M4 商业化结算闭环" --json

# 编辑
kd demand edit <id> --status 开发中 --acceptance-date 2027-01-20 --launch-date 2027-01-25 --json

# 父子关联 / 解绑
kd demand link <childId> --parent <parentId> --json
kd demand link <childId> --clear --json

# 删除（自动清空其子需求的 parent_id，需 --yes）
kd demand rm <id> --yes --json

# 导出与企微表格导入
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
kd version summary V2.1 --set "完成商业化计费与账单导出闭环" --json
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

# 承接 PlanZeal 指派任务 / 删除任务
kd task adopt-assigned <assignedId> --json
kd task rm <id> --yes --json
```

### 5. 任务进展 (`kd progress`)
```bash
kd progress list <taskId> --json
kd progress add <taskId> "已完成账单接口评审，本周提测" --json
# 若任务已推送至 PlanZeal，可加 --sync 将未同步进展按时间升序写入步骤 1..N
kd progress add <taskId> "UAT 验收通过" --sync --json
kd progress rm <taskId> <entryId> --json
```

### 6. 目标与季度里程碑 (`kd goal`)
```bash
kd goal list --offline --json
kd goal list --year 2027 --json
kd goal save --kind goal --name "智链平台商业化落地" --weight 40 --year 2027 --json
kd goal save --kind milestone --goal-id <goalId> --title "Q1 桌面端正式上线" --year 2027 --quarter 1 --json
kd goal publish <goalId> --json
kd goal rm <goalId> --yes --json
kd goal milestone-rm <milestoneId> --yes --json
```

### 7. PlanZeal 同步 (`kd pz`)
```bash
kd pz whoami --json
kd pz tasks --status todo --json
kd pz assigned --json
# 推送本地任务（含未同步进展按时间升序转为步骤）
kd pz push <localTaskId> --json
kd pz pull <localTaskId> --json
kd pz stage <remoteTaskId> --json
kd pz reconcile <localTaskId> --remote-id <remoteId> --json
kd pz convert-to-local <remoteTaskId> --json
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
kd notify config --json
kd notify config --add-webhook --id wh_prod --name "产品协同群" --url "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..." --default --json
kd notify send --content "V2.1 已提测，请相关方关注 UAT 验收" --webhooks wh_prod --json
```

## Agent 安全操作规范

1. **先查后改**：修改或删除前先用 `list` / `get --json` 确认目标 ID，避免前缀歧义（退出码 `3`）。
2. **删除必确认**：涉及 `rm` / `milestone-rm` 时，须经用户明确确认后再带 `--yes` 执行；不确定影响范围时先跑 `--dry-run`。
3. **PlanZeal 同步规则**：
   - 本地任务关联了本地草稿目标（`kg_*` / `km_*`）时，须先执行 `kd goal publish <goalId>` 再执行 `kd pz push <localTaskId>`。
   - 若 `kd pz push` 因网络中断返回不确定状态（`pzUncertain`），切勿重复新建，先通过 `kd pz tasks` 核对远端，再用 `kd pz reconcile <localTaskId> [--remote-id <rid>]` 修复关联。
