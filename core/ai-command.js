"use strict";

const { extractJson } = require("./meta-matcher");

const VALID_SYSTEMS = ["智链平台", "业务中台", "技术中台"];
const VALID_STATUSES = ["规划中", "研发中", "测试中", "验收中", "已上线", "已取消"];
const VALID_PRIORITIES = ["P0", "P1", "P2", "P3"];
const VALID_BUSINESS_SIDES = ["天眼", "控制塔", "JusGo", "Juslink 自营", "4PL"];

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

function normalizeSystem(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const lower = s.toLowerCase();
  if (s === "智链平台" || s.includes("智链") || lower === "ichain" || lower.includes("ichain") || lower === "juslink") {
    return "智链平台";
  }
  if (s === "技术中台" || s.includes("技术") || lower === "tech" || lower === "techp") {
    return "技术中台";
  }
  if (s === "业务中台" || s.includes("业务") || lower === "biz" || lower === "bizp" || lower === "midp") {
    return "业务中台";
  }
  return "";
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

function buildCommandPrompts({ instruction, currentPlan, history, demands, metaDict, activeSystem }) {
  const modules = Array.isArray(metaDict?.modules) ? metaDict.modules.filter(Boolean) : [];
  const milestones = (Array.isArray(metaDict?.milestones) ? metaDict.milestones : []).map((m) =>
    typeof m === "string" ? { name: m, quarter: "", targetDate: "", description: "" } : m
  );
  const demandList = (Array.isArray(demands) ? demands : []).slice(0, 120);

  const system = [
    "你是 Korin Desk（B 端产品经理需求工作台）里的 AI 助手，直接与产品经理对话。",
    "你的能力覆盖两类场景：① 查询、统计、盘点、分析当前需求数据；② 按指令批量修改或新建需求（经用户确认后再执行）。",
    "",
    "系统简称与中文全称对应：",
    "- IChain = 智链平台（面向客户/终端用户的智链前台与网页端入口，如 JusBuddy 网页端）",
    "- Biz = 业务中台（通用业务能力中心，如 Token 计费与成本、账单、授信额度、场景专家与 Skill、Tool 中心等）",
    "- Tech = 技术中台（底层技术基建与平台底座，如沙箱隔离、Higress 网关、平台底座与公共服务、API Key/鉴权等）",
    "",
    "回复质量要求（严格遵守）：",
    "1. 直接用自然、清晰、结构化的中文 Markdown 回复用户（善用小标题、Markdown 表格、列表、加粗与换行）。",
    "2. 严禁输出任何机械/系统内部套话（绝对不要说「统计类咨询」「无变更」「JSON」「actions」等机器口吻）。",
    "3. 回答统计、盘点、分析类问题时，必须给出完整准确的具体数字和明细：例如列出每个系统（IChain / Biz / Tech）各自几条、每个里程碑各自几条、每条卡点对应的需求名称和具体卡点内容，用户要表格就必须输出规范 Markdown 表格。",
    "4. 涉及修改或新建需求时：正文先用清晰的分组或 Markdown 表格汇总本次打算修改/新建的内容及数量，末尾简短说明“确认没问题可点下方「接受并执行」，需要调整直接告诉我”。",
    "",
    "执行动作协议（极简）：",
    "- 如果本轮只是查询、统计、分析或讨论，**不需要修改或新建任何需求**：直接输出 Markdown 回复即可，**不要附带任何代码块**。",
    "- 如果本轮需要修改已有需求或新建需求：在 Markdown 回复的**最末尾**，追加一个 ```korin-actions 代码块，里面放纯 JSON 数组，格式如下：",
    "```korin-actions",
    "[",
    '  { "type": "update_demand", "demandId": "清单方括号里的真实ID", "changes": { "system": "智链平台", "priority": "P0" }, "reason": "简短理由" },',
    '  { "type": "create_demand", "demand": { "title": "标题", "detail": "详情", "system": "业务中台", "status": "规划中", "priority": "P1", "version": "", "modules": ["中台-Token 计费与成本中心"], "milestone": "中台 - M4 商业化结算闭环", "quarter": "2027-Q2", "acceptance_date": "", "planned_launch_date": "" }, "reason": "新建说明" }',
    "]",
    "```",
    "",
    "动作严格白名单：",
    "- 只允许 update_demand 和 create_demand，严禁删除需求；changes 只放真正发生变化的字段。",
    "- demandId 必须严格来自下方【当前需求清单】方括号里的 id。",
    "- system 只能是 \"智链平台\" | \"业务中台\" | \"技术中台\"。",
    "- status 只能是 \"规划中\" | \"研发中\" | \"测试中\" | \"验收中\" | \"已上线\" | \"已取消\"。",
    "- priority 只能是 \"P0\" | \"P1\" | \"P2\" | \"P3\"。",
    "- modules 必须是下方【可选产品模块】里的完整名称数组（1~2 个）；milestone 必须是【可选里程碑】里的完整名称。",
    "- business_side（关联业务方/需通知产品组）：只能是 [\"天眼\", \"控制塔\", \"JusGo\", \"Juslink 自营\", \"4PL\"] 的子数组（清空传 []）。",
    "- acceptance_date / planned_launch_date 为 YYYY-MM-DD（清空传 \"\"）。",
    "- 如果提供了【当前待确认方案】，用户新指令是在其基础上增量微调，请返回修订后的完整最新动作数组（保留未要求移除的项）。",
  ].join("\n");

  const userParts = [];
  if (activeSystem) {
    userParts.push(`【当前页面所在系统上下文】${activeSystem} (${SYSTEM_SHORT_MAP[activeSystem] || activeSystem})`);
  }
  const modulesBySystem = metaDict?.modulesBySystem && typeof metaDict.modulesBySystem === "object" ? metaDict.modulesBySystem : null;
  const moduleDescriptions = metaDict?.moduleDescriptions && typeof metaDict.moduleDescriptions === "object" ? metaDict.moduleDescriptions : {};
  const moduleLines = [];
  if (modulesBySystem) {
    ["智链平台", "业务中台", "技术中台"].forEach((sysName) => {
      const list = Array.isArray(modulesBySystem[sysName]) ? modulesBySystem[sysName].filter(Boolean) : [];
      if (!list.length) return;
      moduleLines.push(`- ${sysName} (${SYSTEM_SHORT_MAP[sysName] || sysName})：`);
      list.forEach((m) => {
        moduleLines.push(`  · ${m}${moduleDescriptions[m] ? `（${moduleDescriptions[m]}）` : ""}`);
      });
    });
  } else if (modules.length) {
    modules.forEach((m, i) => moduleLines.push(`${i + 1}. ${m}`));
  }
  const milestonesBySystem = metaDict?.milestonesBySystem && typeof metaDict.milestonesBySystem === "object" ? metaDict.milestonesBySystem : null;
  const milestoneLines = [];
  if (milestonesBySystem) {
    ["智链平台", "业务中台", "技术中台"].forEach((sysName) => {
      const list = Array.isArray(milestonesBySystem[sysName]) ? milestonesBySystem[sysName] : [];
      if (!list.length) return;
      milestoneLines.push(`- ${sysName} (${SYSTEM_SHORT_MAP[sysName] || sysName})：`);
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

function sanitizeCommandPlan(parsed, { demands, metaDict, activeSystem }) {
  const demandById = new Map();
  const demandByTitle = new Map();
  (Array.isArray(demands) ? demands : []).forEach((d) => {
    if (!d) return;
    demandById.set(String(d.id), d);
    if (d.title) demandByTitle.set(String(d.title).trim().toLowerCase(), d);
  });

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
        const nextSys = normalizeSystem(rawChanges.system);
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
          system: normalizeSystem(rawD.system) || normalizeSystem(activeSystem) || "业务中台",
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
        },
        reason: String(act.reason || "").trim() || "根据指令新建需求",
      });
    }
  });

  const updCount = cleanActions.filter((a) => a.type === "update_demand").length;
  const newCount = cleanActions.filter((a) => a.type === "create_demand").length;
  const fallbackReply = cleanActions.length
    ? `已生成变更方案：修改 ${updCount} 条${newCount ? `、新建 ${newCount} 条` : ""}，确认后即可执行。`
    : "未识别到需要变更的条目，你可以再补充说明要修改的需求名称或目标字段。";

  return {
    reply: String(parsed?.reply || "").trim() || fallbackReply,
    actions: cleanActions,
    stats: { updateCount: updCount, createCount: newCount },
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

module.exports = {
  VALID_SYSTEMS,
  VALID_STATUSES,
  VALID_PRIORITIES,
  normalizeSystem,
  buildCommandPrompts,
  parseAiCommandResponse,
  sanitizeCommandPlan,
  extractJson,
};
