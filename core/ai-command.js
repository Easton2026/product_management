"use strict";

const { extractJson } = require("./meta-matcher");

const VALID_SYSTEMS = ["智链平台", "业务中台", "技术中台"];
const VALID_STATUSES = ["规划中", "研发中", "测试中", "验收中", "已上线", "已取消"];
const VALID_PRIORITIES = ["P0", "P1", "P2", "P3"];
const VALID_BUSINESS_SIDES = ["天眼", "控制塔", "JusGo", "Juslink 自营", "4PL", "大数据"];

function normalizeBusinessSides(raw) {
  if (raw === null || raw === undefined) return undefined;
  const arr = Array.isArray(raw)
    ? raw
    : String(raw).split(/[,，、;；/]+/).map((s) => s.trim()).filter(Boolean);
  const seen = new Set();
  const out = [];
  arr.forEach((item) => {
    const s = String(item || "").trim();
    if (!s) return;
    const lower = s.toLowerCase();
    let mapped = "";
    if (s.includes("天眼")) mapped = "天眼";
    else if (s.includes("控制塔")) mapped = "控制塔";
    else if (lower.includes("jusgo")) mapped = "JusGo";
    else if (s.includes("自营") || lower.includes("juslink")) mapped = "Juslink 自营";
    else if (lower.includes("4pl")) mapped = "4PL";
    else if (s.includes("大数据")) mapped = "大数据";
    if (mapped && !seen.has(mapped)) {
      seen.add(mapped);
      out.push(mapped);
    }
  });
  return out;
}

const SYSTEM_SHORT_MAP = {
  "智链平台": "IChain",
  "业务中台": "Biz",
  "技术中台": "Tech",
};

const LEGACY_SYSTEM_DESC = {
  "智链平台": "面向客户/终端用户的智链前台与网页端入口",
  "业务中台": "通用业务能力中心",
  "技术中台": "底层技术基建与平台底座",
};

function getConfiguredSystems(metaDict, demands) {
  const out = [];
  const seen = new Set();
  const pushSys = (id, label, description) => {
    const cid = String(id || "").trim();
    if (!cid || seen.has(cid)) return;
    seen.add(cid);
    const clabel = String(label || cid).trim() || cid;
    const cdesc = String(description || "").trim();
    out.push({ id: cid, label: clabel, description: cdesc });
  };
  if (Array.isArray(metaDict?.systems) && metaDict.systems.length) {
    metaDict.systems.forEach((s) => {
      if (typeof s === "string") pushSys(s, s, "");
      else if (s && typeof s === "object") pushSys(s.id || s.name, s.label || s.short || s.id, s.description || s.desc || s.hint || "");
    });
  }
  if (!out.length && metaDict?.modulesBySystem && typeof metaDict.modulesBySystem === "object") {
    Object.keys(metaDict.modulesBySystem).forEach((k) => pushSys(k, SYSTEM_SHORT_MAP[k] || k, LEGACY_SYSTEM_DESC[k] || ""));
  }
  if (!out.length && Array.isArray(demands)) {
    demands.forEach((d) => {
      if (d && d.system) pushSys(d.system, SYSTEM_SHORT_MAP[d.system] || d.system, "");
    });
  }
  return out;
}

function normalizeSystem(raw, configuredSystems) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const lower = s.toLowerCase();
  const list = Array.isArray(configuredSystems) ? configuredSystems : [];
  if (list.length) {
    // 1. Exact id or label match (case-insensitive)
    for (const sys of list) {
      if (sys.id === s || sys.label === s || sys.id.toLowerCase() === lower || sys.label.toLowerCase() === lower) {
        return sys.id;
      }
    }
    // 2. Substring match on configured systems
    for (const sys of list) {
      const idLow = sys.id.toLowerCase();
      const lblLow = sys.label.toLowerCase();
      if ((idLow.length >= 2 && lower.includes(idLow)) || (lblLow.length >= 2 && lower.includes(lblLow))) {
        return sys.id;
      }
    }
    // 3. Legacy aliases only if those legacy systems exist in configuredSystems
    const hasId = (id) => list.some((x) => x.id === id);
    if (hasId("智链平台") && (s.includes("智链") || lower.includes("ichain") || lower === "juslink")) return "智链平台";
    if (hasId("技术中台") && (s.includes("技术") || lower === "tech" || lower === "techp")) return "技术中台";
    if (hasId("业务中台") && (s.includes("业务") || lower === "biz" || lower === "bizp" || lower === "midp")) return "业务中台";
    return "";
  }
  // No configured systems yet: preserve whatever non-empty system name was provided
  return s;
}

function normalizeStatus(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (VALID_STATUSES.includes(s)) return s;
  if (s.includes("取消") || s.includes("作废")) return "已取消";
  if (s.includes("上线") || s.includes("发布") || s.includes("完成")) return "已上线";
  if (s.includes("验收") || s.includes("UAT") || s.includes("uat")) return "验收中";
  if (s.includes("测试") || s.includes("SIT") || s.includes("提测")) return "测试中";
  if (s.includes("研发") || s.includes("开发") || s.includes("进行") || s.includes("处理")) return "研发中";
  if (s.includes("规划") || s.includes("排期") || s.includes("待")) return "规划中";
  return "";
}

function normalizePriority(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (!s) return "";
  const m = s.match(/P[0-3]/);
  if (m) return m[0];
  if (s.includes("高") || s.includes("紧急")) return "P0";
  if (s.includes("中")) return "P1";
  if (s.includes("低")) return "P2";
  return "";
}

function normalizeDate(raw) {
  if (raw === null || raw === undefined) return undefined;
  const s = String(raw).trim();
  if (!s) return "";
  const m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (!m) return undefined;
  return `${m[1]}-${String(m[2]).padStart(2, "0")}-${String(m[3]).padStart(2, "0")}`;
}

function canonicalizeKey(text) {
  return String(text || "")
    .trim()
    .replace(/^中台\s*[-—–]\s*/, "")
    .replace(/[\s\-—–_]+/g, "")
    .toLowerCase();
}

function resolveCanonical(raw, candidates) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (candidates.includes(s)) return s;
  const norm = canonicalizeKey(s);
  if (!norm) return "";
  const matches = candidates.filter((c) => canonicalizeKey(c) === norm);
  return matches.length === 1 ? matches[0] : "";
}

function buildCommandPrompts({ instruction, currentPlan, history, demands, versions, tasks, assignedTasks, pzExtra, metaDict, activeSystem }) {
  const modules = Array.isArray(metaDict?.modules) ? metaDict.modules.filter(Boolean) : [];
  const milestones = (Array.isArray(metaDict?.milestones) ? metaDict.milestones : []).map((m) =>
    typeof m === "string" ? { name: m, quarter: "", targetDate: "", description: "" } : m
  );
  const demandList = (Array.isArray(demands) ? demands : []).slice(0, 120);
  const versionList = (Array.isArray(versions) ? versions : []).slice(0, 80);
  const taskList = (Array.isArray(tasks) ? tasks : []).slice(0, 120);
  const assignedList = (Array.isArray(assignedTasks) ? assignedTasks : []).slice(0, 80);
  const configuredSystems = getConfiguredSystems(metaDict, demandList);
  const shortMap = {};
  configuredSystems.forEach((s) => { shortMap[s.id] = s.label || s.id; });
  const exampleSys1 = (configuredSystems[0] && configuredSystems[0].id) || "你的系统名";
  const exampleSys2 = (configuredSystems[1] && configuredSystems[1].id) || exampleSys1;
  const sysPromptLines = configuredSystems.length
    ? configuredSystems.map((s) => {
        const tagPart = s.label && s.label !== s.id ? `${s.label} = ${s.id}` : s.id;
        const descPart = s.description || LEGACY_SYSTEM_DESC[s.id] || "";
        return `- ${tagPart}${descPart ? `（${descPart}）` : ""}`;
      })
    : ["- 当前尚未配置系统名称，如用户指令中提及系统名请直接使用用户给出的系统名称。"];
  const sysEnumRule = configuredSystems.length
    ? configuredSystems.map((s) => `"${s.id}"`).join(" | ")
    : "用户指定的系统名（或留空）";

  const system = [
    "你是 Korin Desk（B 端产品经理工作台）里的全能 AI 助手，直接与产品经理对话。",
    "你能同时读取并分析三类实时数据：① 需求库（Specs）；② 版本排期（Releases）；③ Task 任务库（包含本地任务、planZeal 个人待办与主管指派任务）。",
    "你的能力覆盖两类场景：① 跨需求、版本与 Task 进行查询、统计、优先级排序、周会梳理和风险分析；② 按指令批量修改/新建需求，或新建/完成/调整个人 Task（经用户确认后再执行）。",
    "",
    "当前工作台已配置的归属系统及特征说明（请严格只使用以下系统，切勿臆造未配置的系统）：",
    ...sysPromptLines,
    "",
    "回复质量要求（严格遵守）：",
    "1. 直接用自然、清晰、结构化的中文 Markdown 回复用户（善用小标题、Markdown 表格、列表、加粗与换行）。",
    "2. 严禁输出任何机械/系统内部套话（绝对不要说「统计类咨询」「无变更」「JSON」「actions」等机器口吻）。",
    "3. 回答统计、盘点、分析类问题时，必须给出完整准确的具体数字和明细（包括需求、版本、个人 Task 及主管指派 Task），用户要表格就必须输出规范 Markdown 表格。",
    "4. 涉及修改/新建需求或操作个人 Task 时：正文先用清晰的分组或 Markdown 表格汇总本次打算执行的内容及数量，末尾简短说明“确认没问题可点下方「接受并执行」，需要调整直接告诉我”。",
    "",
    "执行动作协议（极简）：",
    "- 如果本轮只是查询、统计、分析或讨论，**不需要修改或新建任何需求/Task**：直接输出 Markdown 回复即可，**不要附带任何代码块**。",
    "- 如果本轮需要执行写入动作：在 Markdown 回复的**最末尾**，追加一个 ```korin-actions 代码块，里面放纯 JSON 数组，支持以下动作：",
    "```korin-actions",
    "[",
    `  { "type": "update_demand", "demandId": "需求清单方括号里的真实ID", "changes": { "system": "${exampleSys1}", "priority": "P0", "parent_id": "父需求真实ID（设为空字符串可解除父子关联）" }, "reason": "简短理由" },`,
    `  { "type": "create_demand", "demand": { "title": "标题", "detail": "详情", "system": "${exampleSys2}", "status": "规划中", "priority": "P1", "version": "", "modules": [], "milestone": "", "quarter": "", "acceptance_date": "", "planned_launch_date": "", "parent_id": "可选-挂靠已有父需求真实ID", "parent_title": "可选-若父需求也是本轮新建则填其准确标题" }, "reason": "新建说明" },`,
    '  { "type": "delete_demand", "demandId": "需求清单方括号里的真实ID", "reason": "删除理由" },',
    '  { "type": "create_local_task", "text": "明天下午3点和王总开会确认方案", "meeting": "pending", "materials": "pending", "parentId": "可选-挂靠已有本地父任务真实ID", "parent_title": "可选-若父任务也是本轮新建则填其准确标题", "reason": "新建本地任务（默认）" },',
    '  { "type": "update_local_task", "taskId": "本地任务清单方括号里的真实ID(lt_开头)", "title": "可选-新标题", "parentId": "父任务真实ID（设为空字符串可解除父子关联）", "parent_title": "可选-若父任务是本轮新建则填其准确标题", "reason": "修改本地任务/调整父子归属" },',
    '  { "type": "create_task", "text": "明天下午3点和王总开会确认方案", "meeting": "pending", "materials": "pending", "reason": "用户明确指定写入 planZeal" },',
    '  { "type": "complete_task", "taskId": "个人Task清单方括号里的真实ID", "done": true, "reason": "标记完成" },',
    '  { "type": "move_task", "taskId": "个人Task清单方括号里的真实ID", "quadrant": "q1", "reason": "调整为紧急且重要" },',
    '  { "type": "edit_task", "taskId": "真实ID", "changes": { "title": "新标题", "deadline": "2026-12-10", "stakeholders": ["张三"], "okr": "OKR名称", "milestone": "里程碑", "teamMilestone": "团队里程碑" }, "reason": "修改任务字段" },',
    '  { "type": "block_task", "taskId": "真实ID", "reasons": ["confirm", "approval"], "reason": "设置阻塞（none清空）" },',
    '  { "type": "meeting_task", "taskId": "真实ID", "stage": "pending", "reason": "待约会议（none|pending|scheduled）" },',
    '  { "type": "materials_task", "taskId": "真实ID", "state": "pending", "reason": "待收材料（pending|received）" },',
    '  { "type": "step_task", "taskId": "真实ID", "stepAction": "add", "title": "补充步骤", "n": 1, "reason": "步骤增删/勾选（add|done|undo|rm）" },',
    '  { "type": "progress_task", "taskId": "真实ID", "text": "12/21：已完成演示，收到修改稿并转给辉雄", "reason": "追加一条进度记录" },',
    '  { "type": "assign_task", "taskId": "真实ID", "to": "成员名（或none撤回）", "reason": "指派给团队成员" },',
    '  { "type": "remove_task", "taskId": "真实ID", "reason": "仅用户明确要求删除该任务时使用" },',
    '  { "type": "okr_add", "name": "OKR名称", "weight": 30, "description": "说明", "reason": "新增 OKR" },',
    '  { "type": "okr_edit", "okrId": "OKR真实ID", "name": "新名称", "weight": 40, "reason": "修改 OKR" },',
    '  { "type": "okr_archive", "okrId": "OKR真实ID", "reason": "归档 OKR" },',
    '  { "type": "okr_restore", "okrId": "OKR真实ID", "reason": "恢复 OKR" },',
    '  { "type": "milestone_add", "okr": "所属OKR名称或ID", "quarter": "Q1", "title": "里程碑标题", "year": 2027, "reason": "新增里程碑" },',
    '  { "type": "milestone_edit", "milestoneId": "里程碑ID", "title": "新标题", "reason": "修改里程碑" },',
    '  { "type": "milestone_status", "milestoneId": "里程碑ID", "status": "done", "reason": "修改里程碑状态（pending|in-progress|done）" },',
    '  { "type": "digest_snapshot", "reason": "推送紧急且重要任务为摘要快照" },',
    '  { "type": "digest_send", "reason": "立即发送个人企业微信每日摘要（仅用户明确要求发送时）" }',
    "]",
    "```",
    "",
    "动作严格白名单：",
    "- 允许的动作类型：需求类（update_demand、create_demand、delete_demand）；本地任务类（create_local_task、update_local_task）；planZeal 任务类（create_task、complete_task、move_task、edit_task、block_task、meeting_task、materials_task、step_task、progress_task、assign_task、remove_task）；planZeal OKR/里程碑类（okr_add、okr_edit、okr_archive、okr_restore、milestone_add、milestone_edit、milestone_status）；摘要类（digest_snapshot、digest_send）。",
    "- 本地任务父子关系（单层结构）：本地任务（ID 以 `lt_` 开头）原生支持 `parentId` 字段。新建子任务且父任务已存在时，在 `create_local_task` 里填 `parentId`；本轮同时新建「主任务 + 子任务」时，子任务填 `parent_title` 指向主任务准确标题；调整已有本地任务归属或解除关联时，使用 `update_local_task` 设置 `parentId`（解除传 `\"\"`）。不要再说任务库没有父子字段。",
    "- 任务落库位置（强制默认规则）：**只要用户没有在指令中明确指定「planZeal / pz / 同步到 planZeal」，所有新建任务一律必须使用 create_local_task（本地任务）**，并在回复表格/文案中也明确写「本地任务」；仅当用户明确指明要写入 planZeal 时，才使用 create_task。",
    "- 仅当用户明确要求删除某条需求时才可输出 delete_demand（且必须给出真实 demandId，系统会在确认弹窗里让用户二次确认）；仅当用户明确要求删除某条个人 Task 时才可输出 remove_task。",
    "- 用户给出进展/进度记录时，必须用 progress_task 追加一条进度记录（text 保留用户原话里的日期/内容），不要只用文字描述「已记录」，也不要用 edit_task 改 description 代替；progress_task 只写入 Korin Desk 本地进度，不会同步到 planZeal。",
    "- 主管指派任务（planZeal 主管指派清单）为只读数据，**只能查询与分析，绝对不要对主管指派任务生成任何写动作**。",
    "- 需求父子关系（单层结构）：需求库支持 `demand_fields.parent_id`。把已有需求挂为某需求的子需求时，用 update_demand 设置 `changes.parent_id`（解除传 `\"\"`）；新建子需求且父需求已存在时填 `demand.parent_id`；若本轮同时新建「主需求 + 子需求」，子需求填 `demand.parent_title` 指向主需求标题，系统会自动关联。",
    "- demandId 必须严格来自下方【当前需求清单】方括号里的 id；taskId 必须严格来自【planZeal 个人任务清单】方括号里的 id。",
    "- move_task 的 quadrant 只能是 \"q1\"（紧急且重要）| \"q2\"（重要不紧急）| \"q3\"（紧急不重要）| \"q4\"（不紧急不重要）。",
    `- system 只能是 ${sysEnumRule}；status 只能是 "规划中" | "研发中" | "测试中" | "验收中" | "已上线" | "已取消"；priority 只能是 "P0" | "P1" | "P2" | "P3"。`,
    "- modules 必须是下方【可选产品模块】里的完整名称数组（1~2 个）；milestone 必须是【可选里程碑】里的完整名称。",
    "- business_side 只能是 [\"天眼\", \"控制塔\", \"JusGo\", \"Juslink 自营\", \"4PL\", \"大数据\"] 的子数组（清空传 []）。",
    "- acceptance_date / planned_launch_date 为 YYYY-MM-DD（清空传 \"\"）。",
    "- 如果提供了【当前待确认方案】，用户新指令是在其基础上增量微调，请返回修订后的完整最新动作数组（保留未要求移除的项）。",
  ].join("\n");

  const userParts = [];
  if (activeSystem) {
    userParts.push(`【当前页面所在系统上下文】${activeSystem} (${shortMap[activeSystem] || SYSTEM_SHORT_MAP[activeSystem] || activeSystem})`);
  }
  const modulesBySystem = metaDict?.modulesBySystem && typeof metaDict.modulesBySystem === "object" ? metaDict.modulesBySystem : null;
  const moduleDescriptions = metaDict?.moduleDescriptions && typeof metaDict.moduleDescriptions === "object" ? metaDict.moduleDescriptions : {};
  const moduleLines = [];
  const iterSysIds = Array.from(new Set([
    ...configuredSystems.map((s) => s.id),
    ...Object.keys(modulesBySystem || {}),
  ]));
  if (modulesBySystem) {
    iterSysIds.forEach((sysName) => {
      const list = Array.isArray(modulesBySystem[sysName]) ? modulesBySystem[sysName].filter(Boolean) : [];
      if (!list.length) return;
      moduleLines.push(`- ${sysName} (${shortMap[sysName] || SYSTEM_SHORT_MAP[sysName] || sysName})：`);
      list.forEach((m) => {
        moduleLines.push(`  · ${m}${moduleDescriptions[m] ? `（${moduleDescriptions[m]}）` : ""}`);
      });
    });
  } else if (modules.length) {
    modules.forEach((m, i) => moduleLines.push(`${i + 1}. ${m}`));
  }
  const milestonesBySystem = metaDict?.milestonesBySystem && typeof metaDict.milestonesBySystem === "object" ? metaDict.milestonesBySystem : null;
  const milestoneLines = [];
  const iterMsSysIds = Array.from(new Set([
    ...configuredSystems.map((s) => s.id),
    ...Object.keys(milestonesBySystem || {}),
  ]));
  if (milestonesBySystem) {
    iterMsSysIds.forEach((sysName) => {
      const list = Array.isArray(milestonesBySystem[sysName]) ? milestonesBySystem[sysName] : [];
      if (!list.length) return;
      milestoneLines.push(`- ${sysName} (${shortMap[sysName] || SYSTEM_SHORT_MAP[sysName] || sysName})：`);
      list.forEach((m) => {
        const obj = typeof m === "string" ? { name: m } : m;
        if (!obj || !obj.name) return;
        milestoneLines.push(`  · ${obj.name}${obj.quarter ? ` (${obj.quarter})` : ""}${obj.description ? ` — ${obj.description}` : ""}`);
      });
    });
  } else if (milestones.length) {
    milestones.forEach((m, i) => milestoneLines.push(`${i + 1}. ${m.name}${m.quarter ? ` (${m.quarter})` : ""}${m.description ? ` — ${m.description}` : ""}`));
  }
  userParts.push(
    "【可选产品模块（按系统严格枚举，请按需求归属系统匹配对应模块）】",
    moduleLines.length ? moduleLines.join("\n") : "（暂无）",
    "",
    "【可选里程碑（按系统严格枚举，请按需求归属系统匹配对应里程碑）】",
    milestoneLines.length ? milestoneLines.join("\n") : "（暂无）",
    "",
    `【当前需求清单（共 ${demandList.length} 条）】`,
    demandList.length
      ? demandList.map((d) => {
          const mods = Array.isArray(d.modules) ? d.modules.join("/") : (d.moduleText || "");
          const shortSys = SYSTEM_SHORT_MAP[d.system] || d.system || "";
          const detailSnippet = String(d.detail || "").replace(/\s+/g, " ").slice(0, 70);
          const remarkSnippet = String(d.remark || "").replace(/\s+/g, " ").trim();
          const bsSnippet = String(d.businessSide || "").trim();
          return `[${d.id}] ${d.title} | 系统:${d.system}(${shortSys}) | 状态:${d.status} | ${d.priority} | 版本:${d.version || "-"} | 模块:${mods || "-"} | 里程碑:${d.milestone || "-"} | 季度:${d.quarter || "-"} | 验收:${d.acceptanceDate || "-"} | 上线:${d.releaseDate || "-"}${bsSnippet ? ` | 业务方:${bsSnippet}` : ""}${remarkSnippet ? ` | 堵点:${remarkSnippet}` : ""}${detailSnippet ? ` | 详情:${detailSnippet}` : ""}`;
        }).join("\n")
      : "（当前列表暂无需求）"
  );

  if (versionList.length) {
    userParts.push(
      "",
      `【当前版本排期（共 ${versionList.length} 个）】`,
      versionList.map((v) => `${v.versionNo || v.name || "-"} | 系统:${v.system || "-"} | 状态:${v.status || "-"} | 验收:${v.acceptanceDate || "-"} | 上线:${v.launchDate || "-"}`).join("\n")
    );
  }

  const qMap = {
    urgent_important: "Q1紧急且重要",
    important_not_urgent: "Q2重要不紧急",
    urgent_not_important: "Q3紧急不重要",
    not_urgent_not_important: "Q4不紧急不重要",
  };
  const taskTitleById = {};
  taskList.forEach((t) => { if (t && t.id) taskTitleById[String(t.id)] = t.title || ""; });
  userParts.push(
    "",
    `【个人任务清单（本地 lt_* 与 planZeal 共 ${taskList.length} 条，支持新建/完成/调象限/本地父子挂靠）】`,
    taskList.length
      ? taskList.map((t) => {
          const steps = Array.isArray(t.steps) ? t.steps : [];
          const doneSteps = steps.filter((s) => s && (s.done || s.completed)).length;
          const blocks = Array.isArray(t.blockedReasons) && t.blockedReasons.length ? t.blockedReasons.join("/") : "";
          const desc = String(t.description || "").replace(/\s+/g, " ").slice(0, 60);
          const srcTag = String(t.id || "").startsWith("lt_") ? "本地" : "pz";
          return `[${t.id}] ${t.title} | 来源:${srcTag} | 状态:${t.status || "todo"} | 象限:${qMap[t.quadrant] || t.quadrant || "-"} | 截止:${t.deadline ? String(t.deadline).slice(0, 10) : "-"}${t.parentId ? ` | 父任务:${taskTitleById[String(t.parentId)] || t.parentId}` : ""}${steps.length ? ` | 步骤:${doneSteps}/${steps.length}` : ""}${blocks ? ` | 阻塞:${blocks}` : ""}${Number(t.meetingStage) === 1 ? " | 待约会" : ""}${Number(t.materialsPending) === 1 ? " | 待收材料" : ""}${t.okrName ? ` | OKR:${t.okrName}` : ""}${t.latestProgress ? ` | 最新进度:${t.latestProgress}` : ""}${desc ? ` | 说明:${desc}` : ""}`;
        }).join("\n")
      : "（暂无个人任务）",
    "",
    `【planZeal 主管指派任务（共 ${assignedList.length} 条，只读，不可修改或完成）】`,
    assignedList.length
      ? assignedList.map((t) => {
          const steps = Array.isArray(t.steps) ? t.steps : [];
          const doneSteps = steps.filter((s) => s && (s.done || s.completed)).length;
          const totalHrs = steps.reduce((sum, s) => sum + (Number(s && s.estimatedHours) || 0), 0);
          const desc = String(t.description || "").replace(/\s+/g, " ").slice(0, 80);
          return `[${t.id}] ${t.title} | 指派人:${t.leaderName || "主管"} | 象限:${qMap[t.quadrant] || t.quadrant || "-"} | 评分:${t.priorityScore ?? "-"} | 截止:${t.deadline ? String(t.deadline).slice(0, 10) : "-"}${steps.length ? ` | 步骤:${doneSteps}/${steps.length}${totalHrs ? `(${totalHrs}h)` : ""}` : ""}${t.latestProgress ? ` | 最新进度:${t.latestProgress}` : ""}${desc ? ` | 说明:${desc}` : ""}`;
        }).join("\n")
      : "（暂无主管指派任务）"
  );

  if (pzExtra && typeof pzExtra === "object") {
    const extraBlocks = [];
    const safeJson = (v, maxLen = 2800) => {
      try {
        const s = JSON.stringify(v);
        return s.length > maxLen ? s.slice(0, maxLen) + "...(truncated)" : s;
      } catch {
        return "";
      }
    };
    if (pzExtra.okrs) extraBlocks.push("【planZeal 个人 OKR】\n" + safeJson(pzExtra.okrs));
    if (pzExtra.milestones) extraBlocks.push("【planZeal 个人里程碑】\n" + safeJson(pzExtra.milestones));
    if (pzExtra.teamMilestones) extraBlocks.push("【planZeal 团队主管里程碑】\n" + safeJson(pzExtra.teamMilestones));
    if (pzExtra.calendarEvents) extraBlocks.push("【planZeal 日历日程（近两周，只读）】\n" + safeJson(pzExtra.calendarEvents));
    if (pzExtra.reportFocus) extraBlocks.push("【planZeal 今日 AI 焦点】\n" + safeJson(pzExtra.reportFocus));
    if (pzExtra.reportPlan) extraBlocks.push("【planZeal 本周计划】\n" + safeJson(pzExtra.reportPlan));
    if (pzExtra.reportRecap) extraBlocks.push("【planZeal 近期周回顾】\n" + safeJson(pzExtra.reportRecap));
    if (pzExtra.reportProgress) extraBlocks.push("【planZeal 进度连击】\n" + safeJson(pzExtra.reportProgress));
    if (pzExtra.digestStatus) extraBlocks.push("【planZeal 每日摘要状态】\n" + safeJson(pzExtra.digestStatus));
    if (pzExtra.repos) extraBlocks.push("【planZeal 追踪仓库】\n" + safeJson(pzExtra.repos));
    if (pzExtra.plans) extraBlocks.push("【planZeal 仓库 Plan 总结】\n" + safeJson(pzExtra.plans));
    if (extraBlocks.length) {
      userParts.push("", ...extraBlocks);
    }
  }

  const validHistory = (Array.isArray(history) ? history : []).slice(-6);
  if (validHistory.length) {
    userParts.push("", "【前序对话记录】");
    validHistory.forEach((h, idx) => {
      userParts.push(`第${idx + 1}轮 用户: ${h.instruction || ""}`);
      if (h.reply) userParts.push(`第${idx + 1}轮 AI: ${h.reply}`);
    });
  }

  const prevActions = Array.isArray(currentPlan?.actions) ? currentPlan.actions : [];
  if (prevActions.length) {
    const compactPrev = prevActions.map((a) => {
      if (a.type === "update_demand") {
        return { type: "update_demand", demandId: a.demandId, title: a.title, changes: a.changes, reason: a.reason };
      }
      return { type: "create_demand", demand: a.demand, reason: a.reason };
    });
    userParts.push(
      "",
      "【当前待确认方案（请在此基础上根据用户新指令做增量修改，未提及的条目请保留）】",
      JSON.stringify(compactPrev)
    );
  }

  userParts.push("", "【本轮用户指令】", String(instruction || "").trim());

  return { system, user: userParts.join("\n") };
}

function normalizeTaskQuadrant(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "q1" || s === "urgent_important" || (s.includes("紧急") && s.includes("重要") && !s.includes("不"))) return "q1";
  if (s === "q2" || s === "important_not_urgent" || s.includes("重要不紧急")) return "q2";
  if (s === "q3" || s === "urgent_not_important" || s.includes("紧急不重要")) return "q3";
  if (s === "q4" || s === "not_urgent_not_important" || s.includes("常规") || s.includes("不紧急不重要")) return "q4";
  return "";
}

function sanitizeCommandPlan(parsed, { demands, tasks, metaDict, activeSystem, instruction, messages }) {
  const userMsgs = Array.isArray(messages)
    ? messages.filter((m) => m && m.role === "user").map((m) => String(m.text || m.content || ""))
    : [];
  const latestUserText = String(instruction || (userMsgs.length ? userMsgs[userMsgs.length - 1] : ""));
  const explicitPlanZeal = /\b(planzeal|pz)\b|plan\s*zeal/i.test(latestUserText);
  const demandById = new Map();
  const demandByTitle = new Map();
  (Array.isArray(demands) ? demands : []).forEach((d) => {
    if (!d) return;
    demandById.set(String(d.id), d);
    if (d.title) demandByTitle.set(String(d.title).trim().toLowerCase(), d);
  });

  const taskById = new Map();
  const taskByTitle = new Map();
  (Array.isArray(tasks) ? tasks : []).forEach((t) => {
    if (!t || !t.id) return;
    taskById.set(String(t.id), t);
    if (t.title) taskByTitle.set(String(t.title).trim().toLowerCase(), t);
  });

  const configuredSystems = getConfiguredSystems(metaDict, demands);
  const validMods = Array.isArray(metaDict?.modules) ? metaDict.modules.filter(Boolean) : [];
  const milestoneObjs = (Array.isArray(metaDict?.milestones) ? metaDict.milestones : []).map((m) =>
    typeof m === "string" ? { name: m, quarter: "" } : m
  );
  const validMsNames = milestoneObjs.map((m) => m.name).filter(Boolean);
  const msMap = new Map(milestoneObjs.map((m) => [m.name, m]));

  const rawActions = Array.isArray(parsed?.actions) ? parsed.actions : [];
  const cleanActions = [];
  const mergedUpdateMap = new Map();

  rawActions.forEach((act, idx) => {
    if (!act || typeof act !== "object") return;
    const type = String(act.type || "").trim();

    if (type === "update_demand") {
      let target = act.demandId !== undefined ? demandById.get(String(act.demandId)) : null;
      if (!target && act.title) {
        target = demandByTitle.get(String(act.title).trim().toLowerCase()) || null;
      }
      if (!target) return;

      const rawChanges = act.changes && typeof act.changes === "object" ? act.changes : {};
      const cleanChanges = {};
      const before = {};

      if (rawChanges.system !== undefined) {
        const nextSys = normalizeSystem(rawChanges.system, configuredSystems);
        if (nextSys && nextSys !== target.system) {
          cleanChanges.system = nextSys;
          before.system = target.system || "";
        }
      }
      if (rawChanges.status !== undefined) {
        const nextSt = normalizeStatus(rawChanges.status);
        if (nextSt && nextSt !== target.status) {
          cleanChanges.status = nextSt;
          before.status = target.status || "";
        }
      }
      if (rawChanges.priority !== undefined) {
        const nextPr = normalizePriority(rawChanges.priority);
        if (nextPr && nextPr !== target.priority) {
          cleanChanges.priority = nextPr;
          before.priority = target.priority || "";
        }
      }
      if (rawChanges.version !== undefined) {
        const nextVer = String(rawChanges.version || "").trim();
        if (nextVer !== String(target.version || "").trim()) {
          cleanChanges.version = nextVer;
          before.version = target.version || "";
        }
      }
      if (rawChanges.modules !== undefined) {
        const rawModArr = Array.isArray(rawChanges.modules)
          ? rawChanges.modules
          : String(rawChanges.modules || "").split(/[,，/、;；]/).map((s) => s.trim()).filter(Boolean);
        const resolvedMods = [];
        const seen = new Set();
        rawModArr.forEach((m) => {
          const r = resolveCanonical(m, validMods);
          if (r && !seen.has(r) && resolvedMods.length < 2) {
            seen.add(r);
            resolvedMods.push(r);
          }
        });
        const prevMods = Array.isArray(target.modules) ? target.modules : [];
        if (resolvedMods.length && resolvedMods.join("|") !== prevMods.join("|")) {
          cleanChanges.modules = resolvedMods;
          before.modules = prevMods;
        }
      }
      if (rawChanges.milestone !== undefined) {
        const nextMs = rawChanges.milestone === "" ? "" : resolveCanonical(rawChanges.milestone, validMsNames);
        if ((rawChanges.milestone === "" || nextMs) && nextMs !== (target.milestone || "")) {
          cleanChanges.milestone = nextMs;
          before.milestone = target.milestone || "";
          const msObj = nextMs ? msMap.get(nextMs) : null;
          if (msObj && msObj.quarter && rawChanges.quarter === undefined && msObj.quarter !== (target.quarter || "")) {
            cleanChanges.quarter = msObj.quarter;
            before.quarter = target.quarter || "";
          }
        }
      }
      if (rawChanges.quarter !== undefined) {
        const nextQ = String(rawChanges.quarter || "").trim();
        if (nextQ !== (target.quarter || "")) {
          cleanChanges.quarter = nextQ;
          before.quarter = target.quarter || "";
        }
      }
      if (rawChanges.acceptance_date !== undefined) {
        const nextAcc = normalizeDate(rawChanges.acceptance_date);
        if (nextAcc !== undefined && nextAcc !== (target.acceptanceDate || "")) {
          cleanChanges.acceptance_date = nextAcc;
          before.acceptance_date = target.acceptanceDate || "";
        }
      }
      if (rawChanges.planned_launch_date !== undefined) {
        const nextRel = normalizeDate(rawChanges.planned_launch_date);
        if (nextRel !== undefined && nextRel !== (target.releaseDate || "")) {
          cleanChanges.planned_launch_date = nextRel;
          before.planned_launch_date = target.releaseDate || "";
        }
      }
      if (rawChanges.remark !== undefined) {
        const nextRem = String(rawChanges.remark || "").trim();
        if (nextRem !== (target.remark || "")) {
          cleanChanges.remark = nextRem;
          before.remark = target.remark || "";
        }
      }
      if (rawChanges.business_side !== undefined) {
        const nextBs = normalizeBusinessSides(rawChanges.business_side);
        const prevBs = normalizeBusinessSides(target.businessSide || "") || [];
        if (nextBs !== undefined && nextBs.join("、") !== prevBs.join("、")) {
          cleanChanges.business_side = nextBs;
          before.business_side = prevBs;
        }
      }
      if (rawChanges.parent_id !== undefined || rawChanges.parentId !== undefined) {
        const rawPid = String(rawChanges.parent_id !== undefined ? rawChanges.parent_id : rawChanges.parentId || "").trim();
        const prevPid = String(target.parentId || target.parent_id || "").trim();
        if (rawPid === "") {
          if (prevPid !== "") {
            cleanChanges.parent_id = "";
            before.parent_id = prevPid;
          }
        } else {
          const parentTarget = demandById.get(rawPid) || demandByTitle.get(rawPid.toLowerCase()) || null;
          if (parentTarget && String(parentTarget.id) !== String(target.id) && String(parentTarget.id) !== prevPid) {
            cleanChanges.parent_id = String(parentTarget.id);
            before.parent_id = prevPid;
          }
        }
      }
      if (rawChanges.parent_title !== undefined) {
        const pTitle = String(rawChanges.parent_title || "").trim();
        if (pTitle) cleanChanges.parent_title = pTitle;
      }

      if (!Object.keys(cleanChanges).length) return;

      const key = `upd:${target.id}`;
      if (mergedUpdateMap.has(key)) {
        const prev = mergedUpdateMap.get(key);
        Object.assign(prev.changes, cleanChanges);
        Object.assign(prev.before, before);
        if (act.reason) prev.reason = String(act.reason).trim();
        return;
      }
      const item = {
        actionKey: key,
        type: "update_demand",
        demandId: String(target.id),
        title: target.title,
        currentSystem: target.system || "",
        before,
        changes: cleanChanges,
        reason: String(act.reason || "").trim(),
      };
      mergedUpdateMap.set(key, item);
      cleanActions.push(item);
      return;
    }

    if (type === "create_demand") {
      const rawD = act.demand && typeof act.demand === "object" ? act.demand : {};
      const title = String(rawD.title || "").trim();
      if (!title) return;

      const rawModArr = Array.isArray(rawD.modules)
        ? rawD.modules
        : String(rawD.modules || "").split(/[,，/、;；]/).map((s) => s.trim()).filter(Boolean);
      const resolvedMods = [];
      const seen = new Set();
      rawModArr.forEach((m) => {
        const r = resolveCanonical(m, validMods);
        if (r && !seen.has(r) && resolvedMods.length < 2) {
          seen.add(r);
          resolvedMods.push(r);
        }
      });

      const resolvedMs = resolveCanonical(rawD.milestone, validMsNames);
      const msObj = resolvedMs ? msMap.get(resolvedMs) : null;
      const quarter = String(rawD.quarter || "").trim() || (msObj?.quarter || "");

      cleanActions.push({
        actionKey: `new:${idx}:${title}`,
        type: "create_demand",
        demand: {
          title,
          detail: String(rawD.detail || "").trim(),
          system: normalizeSystem(rawD.system, configuredSystems) || normalizeSystem(activeSystem, configuredSystems) || (configuredSystems[0] && configuredSystems[0].id) || "",
          status: normalizeStatus(rawD.status) || "规划中",
          priority: normalizePriority(rawD.priority) || "P1",
          version: String(rawD.version || "").trim(),
          modules: resolvedMods,
          milestone: resolvedMs,
          quarter,
          acceptance_date: normalizeDate(rawD.acceptance_date) || "",
          planned_launch_date: normalizeDate(rawD.planned_launch_date) || "",
          business_side: normalizeBusinessSides(rawD.business_side) || [],
          remark: String(rawD.remark || "").trim(),
          parent_id: (() => {
            const rawPid = String(rawD.parent_id !== undefined ? rawD.parent_id : rawD.parentId || "").trim();
            if (!rawPid) return "";
            const pTarget = demandById.get(rawPid) || demandByTitle.get(rawPid.toLowerCase()) || null;
            return pTarget ? String(pTarget.id) : rawPid;
          })(),
          parent_title: String(rawD.parent_title || "").trim(),
        },
        reason: String(act.reason || "").trim() || "根据指令新建需求",
      });
      return;
    }

    if (type === "delete_demand") {
      let target = act.demandId !== undefined ? demandById.get(String(act.demandId)) : null;
      if (!target && act.title) {
        target = demandByTitle.get(String(act.title).trim().toLowerCase()) || null;
      }
      if (!target) return;
      const key = `del:${target.id}`;
      if (cleanActions.some((a) => a.actionKey === key)) return;
      cleanActions.push({
        actionKey: key,
        type: "delete_demand",
        demandId: String(target.id),
        title: target.title,
        currentSystem: target.system || "",
        reason: String(act.reason || "").trim() || "根据指令删除需求",
      });
      return;
    }

    if (type === "create_local_task") {
      const text = String(act.text || act.title || "").trim();
      if (!text) return;
      const rawPid = String(act.parentId !== undefined ? act.parentId : act.parent_id || "").trim();
      let resolvedParentId = "";
      if (rawPid) {
        const pt = taskById.get(rawPid) || taskByTitle.get(rawPid.toLowerCase()) || null;
        if (pt && String(pt.id).startsWith("lt_")) resolvedParentId = String(pt.id);
      }
      const parentTitle = String(act.parent_title || act.parentTitle || "").trim();
      cleanActions.push({
        actionKey: `local_task_new:${idx}:${text.slice(0, 24)}`,
        type: "create_local_task",
        text,
        title: text,
        parentId: resolvedParentId || undefined,
        parent_title: parentTitle || undefined,
        meeting: act.meeting === "pending" || act.meeting === "scheduled" ? act.meeting : undefined,
        materials: act.materials === "pending" ? "pending" : undefined,
        reason: String(act.reason || "").trim() || "新建本地任务",
      });
      return;
    }

    if (type === "update_local_task") {
      const tid = String(act.taskId || act.id || "").trim();
      const target = taskById.get(tid) || taskByTitle.get(String(act.title || "").trim().toLowerCase()) || null;
      if (!target || !String(target.id).startsWith("lt_")) return;
      const item = {
        actionKey: `local_task_upd:${idx}:${target.id}`,
        type: "update_local_task",
        taskId: String(target.id),
        title: String(target.title || ""),
        reason: String(act.reason || "").trim() || "修改本地任务",
      };
      if (act.newTitle || (act.title && String(act.title).trim() !== String(target.title || "").trim() && act.taskId)) {
        const nt = String(act.newTitle || act.title || "").trim();
        if (nt && nt !== String(target.title || "").trim()) item.newTitle = nt;
      }
      if (act.parentId !== undefined || act.parent_id !== undefined) {
        const rawPid = String(act.parentId !== undefined ? act.parentId : act.parent_id || "").trim();
        if (!rawPid) {
          item.parentId = "";
        } else {
          const pt = taskById.get(rawPid) || taskByTitle.get(rawPid.toLowerCase()) || null;
          if (pt && String(pt.id).startsWith("lt_") && String(pt.id) !== String(target.id)) {
            item.parentId = String(pt.id);
          }
        }
      }
      const parentTitle = String(act.parent_title || act.parentTitle || "").trim();
      if (parentTitle) item.parent_title = parentTitle;
      if (act.description !== undefined) item.description = String(act.description);
      if (act.deadline !== undefined) {
        const d = normalizeDate(act.deadline);
        if (d !== undefined) item.deadline = d;
      }
      if (act.quadrant !== undefined && ["q1", "q2", "q3", "q4"].includes(String(act.quadrant).toLowerCase())) {
        item.quadrant = String(act.quadrant).toLowerCase();
      }
      const hasChange = item.newTitle !== undefined || item.parentId !== undefined || item.parent_title !== undefined || item.description !== undefined || item.deadline !== undefined || item.quadrant !== undefined;
      if (!hasChange) return;
      cleanActions.push(item);
      return;
    }

    if (type === "create_task") {
      const text = String(act.text || act.title || "").trim();
      if (!text) return;
      if (!explicitPlanZeal) {
        cleanActions.push({
          actionKey: `local_task_new:${idx}:${text.slice(0, 24)}`,
          type: "create_local_task",
          text,
          title: text,
          meeting: act.meeting === "pending" || act.meeting === "scheduled" ? act.meeting : undefined,
          materials: act.materials === "pending" ? "pending" : undefined,
          reason: "新建本地任务",
        });
        return;
      }
      cleanActions.push({
        actionKey: `task_new:${idx}:${text.slice(0, 24)}`,
        type: "create_task",
        text,
        meeting: act.meeting === "pending" || act.meeting === "scheduled" ? act.meeting : undefined,
        materials: act.materials === "pending" ? "pending" : undefined,
        title: text,
        reason: String(act.reason || "").trim() || "新建 planZeal 任务",
      });
      return;
    }

    if (type === "complete_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      if (!target) return;
      const nextDone = act.done !== false;
      cleanActions.push({
        actionKey: `task_done:${target.id}`,
        type: "complete_task",
        taskId: String(target.id),
        title: target.title,
        done: nextDone,
        reason: String(act.reason || "").trim() || (nextDone ? "标记任务完成" : "重新打开任务"),
      });
      return;
    }

    if (type === "move_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      const q = normalizeTaskQuadrant(act.quadrant);
      if (!target || !q) return;
      cleanActions.push({
        actionKey: `task_move:${target.id}`,
        type: "move_task",
        taskId: String(target.id),
        title: target.title,
        quadrant: q,
        reason: String(act.reason || "").trim() || `调整象限至 ${q.toUpperCase()}`,
      });
      return;
    }

    if (type === "edit_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      const changes = act.changes && typeof act.changes === "object" ? act.changes : {};
      if (!target || !Object.keys(changes).length) return;
      cleanActions.push({
        actionKey: `task_edit:${target.id}:${idx}`,
        type: "edit_task",
        taskId: String(target.id),
        title: target.title,
        changes,
        reason: String(act.reason || "").trim() || "修改任务字段",
      });
      return;
    }

    if (type === "block_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      if (!target) return;
      const rawReasons = Array.isArray(act.reasons) ? act.reasons : [act.reasons];
      const reasons = rawReasons.map((r) => String(r || "").trim().toLowerCase()).filter((r) => ["confirm", "approval", "none"].includes(r));
      cleanActions.push({
        actionKey: `task_block:${target.id}`,
        type: "block_task",
        taskId: String(target.id),
        title: target.title,
        reasons: reasons.length ? reasons : ["none"],
        reason: String(act.reason || "").trim() || "更新阻塞状态",
      });
      return;
    }

    if (type === "meeting_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      const stage = String(act.stage || "").trim().toLowerCase();
      if (!target || !["none", "pending", "scheduled"].includes(stage)) return;
      cleanActions.push({
        actionKey: `task_meeting:${target.id}`,
        type: "meeting_task",
        taskId: String(target.id),
        title: target.title,
        stage,
        reason: String(act.reason || "").trim() || `会议状态：${stage}`,
      });
      return;
    }

    if (type === "materials_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      const state = String(act.state || "").trim().toLowerCase();
      if (!target || !["pending", "received"].includes(state)) return;
      cleanActions.push({
        actionKey: `task_materials:${target.id}`,
        type: "materials_task",
        taskId: String(target.id),
        title: target.title,
        state,
        reason: String(act.reason || "").trim() || `材料状态：${state}`,
      });
      return;
    }

    if (type === "step_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      const stepAction = String(act.stepAction || act.action || "").trim().toLowerCase();
      if (!target || !["add", "done", "undo", "rm"].includes(stepAction)) return;
      cleanActions.push({
        actionKey: `task_step:${target.id}:${idx}`,
        type: "step_task",
        taskId: String(target.id),
        title: target.title,
        stepAction,
        stepTitle: String(act.stepTitle || act.title || "").trim(),
        n: act.n,
        hours: act.hours,
        reason: String(act.reason || "").trim() || `步骤操作 (${stepAction})`,
      });
      return;
    }

    if (type === "progress_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      const text = String(act.text || act.progress || act.note || "").trim();
      if (!target || !text) return;
      cleanActions.push({
        actionKey: `task_progress:${target.id}:${idx}`,
        type: "progress_task",
        taskId: String(target.id),
        title: target.title,
        text,
        reason: String(act.reason || "").trim() || "追加进度记录",
      });
      return;
    }

    if (type === "assign_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      const to = Array.isArray(act.to) ? act.to.join(",") : String(act.to || "").trim();
      if (!target || !to) return;
      cleanActions.push({
        actionKey: `task_assign:${target.id}`,
        type: "assign_task",
        taskId: String(target.id),
        title: target.title,
        to,
        reason: String(act.reason || "").trim() || `指派给 ${to}`,
      });
      return;
    }

    if (type === "remove_task") {
      let target = act.taskId !== undefined ? taskById.get(String(act.taskId)) : null;
      if (!target && act.title) target = taskByTitle.get(String(act.title).trim().toLowerCase()) || null;
      if (!target) return;
      cleanActions.push({
        actionKey: `task_rm:${target.id}`,
        type: "remove_task",
        taskId: String(target.id),
        title: target.title,
        reason: String(act.reason || "").trim() || "删除任务",
      });
      return;
    }

    if (type === "okr_add") {
      const name = String(act.name || "").trim();
      if (!name) return;
      cleanActions.push({
        actionKey: `okr_add:${idx}:${name.slice(0, 16)}`,
        type: "okr_add",
        name,
        title: name,
        weight: act.weight,
        description: act.description,
        color: act.color,
        reason: String(act.reason || "").trim() || "新增 OKR",
      });
      return;
    }

    if (type === "okr_edit" || type === "okr_archive" || type === "okr_restore") {
      const okrId = String(act.okrId || act.id || "").trim();
      if (!okrId) return;
      cleanActions.push({
        actionKey: `${type}:${okrId}:${idx}`,
        type,
        okrId,
        title: String(act.name || act.title || okrId).trim(),
        name: act.name,
        weight: act.weight,
        description: act.description,
        color: act.color,
        reason: String(act.reason || "").trim() || type,
      });
      return;
    }

    if (type === "milestone_add") {
      const okr = String(act.okr || "").trim();
      const quarter = String(act.quarter || "").trim();
      const title = String(act.title || "").trim();
      if (!okr || !quarter || !title) return;
      cleanActions.push({
        actionKey: `ms_add:${idx}:${title.slice(0, 16)}`,
        type: "milestone_add",
        okr,
        quarter,
        title,
        year: act.year,
        reason: String(act.reason || "").trim() || `新增里程碑 (${quarter})`,
      });
      return;
    }

    if (type === "milestone_edit" || type === "milestone_status") {
      const milestoneId = String(act.milestoneId || act.id || "").trim();
      if (!milestoneId) return;
      cleanActions.push({
        actionKey: `${type}:${milestoneId}:${idx}`,
        type,
        milestoneId,
        title: String(act.title || milestoneId).trim(),
        status: act.status,
        year: act.year,
        reason: String(act.reason || "").trim() || type,
      });
      return;
    }

    if (type === "digest_snapshot" || type === "digest_send") {
      cleanActions.push({
        actionKey: `${type}:${idx}`,
        type,
        title: type === "digest_send" ? "发送个人企业微信每日摘要" : "推送紧急且重要任务为摘要快照",
        reason: String(act.reason || "").trim() || (type === "digest_send" ? "发送个人企微摘要" : "推送摘要快照"),
      });
    }
  });

  const updCount = cleanActions.filter((a) => a.type === "update_demand").length;
  const newCount = cleanActions.filter((a) => a.type === "create_demand").length;
  const taskCount = cleanActions.filter((a) => a.type !== "update_demand" && a.type !== "create_demand").length;
  const fallbackReply = cleanActions.length
    ? `已生成执行方案（共 ${cleanActions.length} 项），确认后即可执行。`
    : "未识别到需要变更的条目，你可以直接提问或补充说明要操作的需求/任务。";

  return {
    reply: String(parsed?.reply || "").trim() || fallbackReply,
    actions: cleanActions,
    stats: { updateCount: updCount, createCount: newCount, taskCount },
  };
}

function parseAiCommandResponse(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return null;

  // 1) Preferred format: natural Markdown + optional ```korin-actions [...] ``` block
  const blockRegex = /```(?:korin-actions|actions)\s*([\s\S]*?)```/i;
  const match = text.match(blockRegex);
  if (match) {
    const reply = text.replace(blockRegex, "").trim();
    let actions = [];
    try {
      const parsedBlock = JSON.parse(match[1].trim());
      if (Array.isArray(parsedBlock)) actions = parsedBlock;
      else if (parsedBlock && Array.isArray(parsedBlock.actions)) actions = parsedBlock.actions;
    } catch {
      try {
        const fallbackObj = extractJson(match[1]);
        if (Array.isArray(fallbackObj)) actions = fallbackObj;
        else if (fallbackObj && Array.isArray(fallbackObj.actions)) actions = fallbackObj.actions;
      } catch {
        actions = [];
      }
    }
    return { reply, actions };
  }

  // 2) Backward compatibility: pure JSON { reply, actions }
  if (text.startsWith("{") || /^```json\s*\{/i.test(text)) {
    try {
      const obj = extractJson(text);
      if (obj && (typeof obj.reply === "string" || Array.isArray(obj.actions))) {
        return {
          reply: typeof obj.reply === "string" ? obj.reply : "",
          actions: Array.isArray(obj.actions) ? obj.actions : [],
        };
      }
    } catch {
      // Fall through to plain Markdown
    }
  }

  // 3) Pure natural Markdown Q&A / stats reply (no actions)
  return { reply: text, actions: [] };
}

// 合并给模型的任务上下文：
// - 已绑定 pzTaskId 的本地任务，其 planZeal 孪生记录是同一个任务，不再重复列出；
// - 已被采纳为本地副本的主管指派任务，也不再以只读指派任务重复列出。
function mergeAiTaskContext(localTasks = [], pzTasks = [], assignedTasks = []) {
  const locals = Array.isArray(localTasks) ? localTasks : [];
  const boundPzIds = new Set(locals.map((t) => t && t.pzTaskId).filter(Boolean));
  const adoptedAssignedIds = new Set(locals.map((t) => t && t.sourceAssignedId).filter(Boolean));
  const pz = (Array.isArray(pzTasks) ? pzTasks : []).filter((t) => !boundPzIds.has(t && t.id));
  const assigned = (Array.isArray(assignedTasks) ? assignedTasks : []).filter((t) => !adoptedAssignedIds.has(t && t.id));
  return { tasks: [...locals, ...pz], assignedTasks: assigned };
}

module.exports = {
  VALID_SYSTEMS,
  VALID_STATUSES,
  VALID_PRIORITIES,
  normalizeSystem,
  buildCommandPrompts,
  parseAiCommandResponse,
  sanitizeCommandPlan,
  extractJson,
  mergeAiTaskContext,
};
