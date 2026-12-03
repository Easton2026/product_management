"use strict";

// ============================================================
// AI & Local-Fallback Meta Matcher for Product Modules & Milestones
// Strictly constrains outputs to the provided dictionary enums.
// ============================================================

function extractJson(text) {
  const str = String(text || "");
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(str);
  const body = fenced ? fenced[1] : str;
  const start = body.search(/[{[]/);
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  if (start < 0 || end < start) throw new Error("模型未返回有效 JSON");
  return JSON.parse(body.slice(start, end + 1));
}

function tokenize(text) {
  const clean = String(text || "").toLowerCase();
  const tokens = new Set();
  // English / alphanumeric words
  const words = clean.match(/[a-z0-9_]+/g) || [];
  words.forEach((w) => { if (w.length >= 2) tokens.add(w); });
  // Chinese 2-char and 3-char bigrams/trigrams
  const zhChunks = clean.match(/[\u4e00-\u9fa5]{2,}/g) || [];
  zhChunks.forEach((chunk) => {
    tokens.add(chunk);
    for (let i = 0; i < chunk.length - 1; i += 1) {
      tokens.add(chunk.slice(i, i + 2));
      if (i < chunk.length - 2) tokens.add(chunk.slice(i, i + 3));
    }
  });
  return tokens;
}

function overlapScore(tokensA, tokensB) {
  let score = 0;
  tokensA.forEach((t) => {
    if (tokensB.has(t)) score += t.length >= 3 ? 2.5 : 1.2;
  });
  return score;
}

const DOMAIN_HINTS = [
  // 智链平台 (IChain)
  { keywords: ["api key", "apikey", "cli", "tool", "授权", "mcp", "工具管理", "吊销"], moduleHint: "Tool" },
  { keywords: ["token", "计费", "额度", "授信", "账单", "价格", "计量", "成本", "权益", "后付费"], moduleHint: "Token" },
  { keywords: ["桌面", "dsh", "插件", "jusbuddy 桌面"], moduleHint: "桌面插件" },
  { keywords: ["skill", "专家", "知识库", "编排", "场景专家"], moduleHint: "Skill" },
  { keywords: ["网页", "web", "浏览器"], moduleHint: "网页端" },
  { keywords: ["higress", "网关", "埋点", "通知", "底座", "公共", "多租户", "沙箱", "协议"], moduleHint: "平台底座" },
  // 业务中台 (Biz)
  { keywords: ["登录", "认证", "密码", "验证码", "租户", "业务公司", "外部账号", "司机账号", "权限", "数据授权", "角色", "企业认证"], moduleHint: "账号租户与权限" },
  { keywords: ["主数据", "基础数据", "客户地址", "客户档案", "地址", "助记码", "船司", "航司", "快递公司", "数据映射", "节点", "字典", "标签"], moduleHint: "主数据与基础数据" },
  { keywords: ["营销", "推广", "banner", "活动", "福利", "签到", "盲盒", "体验包", "渠道", "推荐人", "公告", "帮助中心", "运营报表"], moduleHint: "运营与推广" },
  { keywords: ["官网", "门户", "工作台", "widget", "cloud", "hub", "产品协同", "用户反馈", "备案"], moduleHint: "门户与工作台" },
  { keywords: ["消息", "短信", "微信通知", "公众号", "用户通知", "im", "即时通讯", "关注服务"], moduleHint: "消息与协同通知" },
  { keywords: ["元数据", "表单自定义", "自定义表单", "流程", "审批", "规则引擎", "业务配置", "配置服务", "任务中心", "异常处理"], moduleHint: "配置与流程引擎" },
  { keywords: ["openapi", "系统回调", "回调", "业务事件", "编排", "数据转换", "文件服务", "文件生成", "导入导出", "日志服务", "短码", "分享"], moduleHint: "开放集成与文件" },
  // 技术中台 (Tech)
  { keywords: ["文档转换", "文档提取", "解析", "审核中心", "zip", "自然语言提取", "工作空间"], moduleHint: "智能文档转换中心" },
];

const MILESTONE_HINTS = [
  { keywords: ["api key", "授权", "higress", "mcp", "权益", "基建"], milestoneHint: "M0" },
  { keywords: ["poc", "dsh 插件搭建", "搭建"], milestoneHint: "M1" },
  { keywords: ["skill", "专家", "通知", "埋点", "tool 管理", "知识库", "桌面端"], milestoneHint: "M2" },
  { keywords: ["网页端", "web", "沙箱", "计费计算", "用量采集", "额度校验"], milestoneHint: "M3" },
  { keywords: ["账单", "授信", "价格配置", "用量统计", "额度分配", "结算", "商业化"], milestoneHint: "M4" },
];

function localFallbackMatch({ title, detail, remark, modules, moduleDescriptions, milestones, examples }) {
  const queryText = `${title || ""} ${detail || ""} ${remark || ""}`.trim();
  const queryLower = queryText.toLowerCase();
  const queryTokens = tokenize(queryText);

  const moduleList = Array.isArray(modules) ? modules : [];
  const descMap = moduleDescriptions && typeof moduleDescriptions === "object" ? moduleDescriptions : {};
  const milestoneList = (Array.isArray(milestones) ? milestones : []).map((m) =>
    typeof m === "string" ? { name: m, description: "" } : m
  );
  const exList = Array.isArray(examples) ? examples : [];

  // Score modules
  const modScores = new Map();
  moduleList.forEach((m) => {
    const descText = String(descMap[m] || "");
    let score = overlapScore(queryTokens, tokenize(`${m} ${descText}`));
    DOMAIN_HINTS.forEach((rule) => {
      if (m.toLowerCase().includes(rule.moduleHint.toLowerCase())) {
        rule.keywords.forEach((kw) => {
          if (queryLower.includes(kw)) score += 4;
        });
      }
    });
    modScores.set(m, score);
  });

  // Boost from historical examples
  exList.forEach((ex) => {
    const exText = `${ex.title || ""} ${ex.detail || ""}`;
    const sim = overlapScore(queryTokens, tokenize(exText));
    if (sim <= 1.5) return;
    (ex.modules || []).forEach((m) => {
      if (modScores.has(m)) modScores.set(m, modScores.get(m) + sim * 0.6);
    });
  });

  const rankedMods = Array.from(modScores.entries()).sort((a, b) => b[1] - a[1]);
  const pickedMods = [];
  if (rankedMods.length && rankedMods[0][1] > 0) {
    pickedMods.push(rankedMods[0][0]);
    if (rankedMods.length > 1 && rankedMods[1][1] >= Math.max(3, rankedMods[0][1] * 0.55)) {
      pickedMods.push(rankedMods[1][0]);
    }
  }

  // Score milestones
  const msScores = new Map();
  milestoneList.forEach((ms) => {
    let score = overlapScore(queryTokens, tokenize(`${ms.name} ${ms.description || ""}`));
    MILESTONE_HINTS.forEach((rule) => {
      if (ms.name.includes(rule.milestoneHint)) {
        rule.keywords.forEach((kw) => {
          if (queryLower.includes(kw)) score += 4;
        });
      }
    });
    msScores.set(ms.name, score);
  });

  exList.forEach((ex) => {
    if (!ex.milestone || !msScores.has(ex.milestone)) return;
    const sim = overlapScore(queryTokens, tokenize(`${ex.title || ""} ${ex.detail || ""}`));
    if (sim > 1.5) msScores.set(ex.milestone, msScores.get(ex.milestone) + sim * 0.6);
  });

  const rankedMs = Array.from(msScores.entries()).sort((a, b) => b[1] - a[1]);
  const bestMs = rankedMs.length && rankedMs[0][1] > 0 ? rankedMs[0][0] : (milestoneList[milestoneList.length - 1]?.name || "");
  const matchedMsObj = milestoneList.find((m) => m.name === bestMs);

  return {
    ok: true,
    engine: "local-rules",
    modules: pickedMods,
    milestone: bestMs,
    quarter: matchedMsObj?.quarter || "",
    confidence: rankedMods[0]?.[1] >= 4 ? "medium" : "low",
    reason: pickedMods.length
      ? `基于关键词与历史相似需求匹配（离线规则兜底）`
      : `关键词命中较弱，请人工核对选择`,
  };
}

function buildMatchPrompts({ system: sysScope, title, detail, remark, modules, moduleDescriptions, milestones, examples }) {
  const moduleNames = (Array.isArray(modules) ? modules : []).filter(Boolean);
  const descMap = moduleDescriptions && typeof moduleDescriptions === "object" ? moduleDescriptions : {};
  const milestoneObjs = (Array.isArray(milestones) ? milestones : []).map((m) =>
    typeof m === "string" ? { name: m, targetDate: "", quarter: "", description: "" } : m
  );
  const exList = (Array.isArray(examples) ? examples : []).slice(0, 12);

  const system = [
    "你是资深 B 端产品架构助手，负责根据需求标题与描述，将其精准归类到已有的「产品模块」和「里程碑」。",
    "严格规则：",
    "1. modules 只能从给定的【可选产品模块】列表中选择 1~2 个最相关的完整名称（仅填模块名，不要带后面破折号的说明），绝对禁止自造名称或修改字符。",
    "2. milestone 只能从给定的【可选里程碑】列表中选择 1 个最合理的完整名称，绝对禁止自造名称。",
    "3. 只输出纯 JSON 对象，不要 Markdown，不要多余说明。",
    'JSON 格式：{"modules": ["模块1"], "milestone": "里程碑名称", "confidence": "high|medium|low", "reason": "不超过40字的简洁归类理由"}',
  ].join("\n");

  const userParts = [];
  if (sysScope) {
    userParts.push(`【需求归属系统】${sysScope}`, "");
  }
  userParts.push(
    "【可选产品模块（严格枚举）】",
    moduleNames.map((m, i) => `${i + 1}. ${m}${descMap[m] ? ` — 覆盖：${descMap[m]}` : ""}`).join("\n"),
    "",
    "【可选里程碑（严格枚举）】",
    milestoneObjs.map((m, i) => `${i + 1}. ${m.name}${m.quarter ? ` (${m.quarter})` : ""}${m.description ? ` — ${m.description}` : ""}`).join("\n"),
  );

  if (exList.length) {
    userParts.push("", "【历史已归类参考示例】");
    exList.forEach((ex) => {
      userParts.push(`- 需求「${ex.title}」 -> 模块: [${(ex.modules || []).join(", ")}], 里程碑: ${ex.milestone || "无"}`);
    });
  }

  userParts.push(
    "",
    "【待匹配的新需求】",
    `需求名称：${title || ""}`,
    `需求详情：${detail || "无"}`,
    remark ? `备注/卡点：${remark}` : ""
  );

  return { system, user: userParts.filter(Boolean).join("\n") };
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
  const exactNorm = candidates.filter((c) => canonicalizeKey(c) === norm);
  if (exactNorm.length === 1) return exactNorm[0];
  return "";
}

function sanitizeAiResult(parsed, modules, milestones) {
  const validMods = Array.isArray(modules) ? modules.filter(Boolean) : [];
  const milestoneObjs = (Array.isArray(milestones) ? milestones : []).map((m) =>
    typeof m === "string" ? { name: m, quarter: "" } : m
  );
  const validMsNames = milestoneObjs.map((m) => m.name).filter(Boolean);
  const validMsMap = new Map(milestoneObjs.map((m) => [m.name, m]));

  const pickedSet = new Set();
  const pickedMods = [];
  (Array.isArray(parsed?.modules) ? parsed.modules : []).forEach((m) => {
    const resolved = resolveCanonical(m, validMods);
    if (resolved && !pickedSet.has(resolved) && pickedMods.length < 2) {
      pickedSet.add(resolved);
      pickedMods.push(resolved);
    }
  });

  const resolvedMsName = resolveCanonical(parsed?.milestone, validMsNames);
  const matchedMs = resolvedMsName ? validMsMap.get(resolvedMsName) : null;

  return {
    modules: pickedMods,
    milestone: matchedMs ? matchedMs.name : "",
    quarter: matchedMs?.quarter || "",
    confidence: ["high", "medium", "low"].includes(parsed?.confidence) ? parsed.confidence : "medium",
    reason: String(parsed?.reason || "").trim() || "基于需求语义与模块职责自动匹配",
  };
}

module.exports = {
  extractJson,
  buildMatchPrompts,
  sanitizeAiResult,
  localFallbackMatch,
};
