"use strict";

const fs = require("fs");
const path = require("path");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function cleanDemandTitle(title) {
  return String(title || "")
    .trim()
    .replace(/^(管理端|客户端|基础能力|桌面端插件|平台底座)\s*[·•\-—–:]\s*/, "")
    .trim();
}

function buildLocalFallbackSummary(demands) {
  const list = Array.isArray(demands) ? demands : [];
  if (!list.length) return "暂未关联需求";
  const titles = list.map((d) => cleanDemandTitle(d.title)).filter(Boolean);
  if (!titles.length) return "包含 " + list.length + " 项迭代能力交付";
  if (titles.length === 1) {
    const detail = String(list[0].detail || "").replace(/\s+/g, " ").trim();
    return detail && detail.length <= 36 ? detail : titles[0];
  }
  return "覆盖" + titles.slice(0, 3).join("、") + "等核心能力建设";
}

function buildReleaseSummaryPrompts({ versionNo, system, demands }) {
  const list = (Array.isArray(demands) ? demands : []).slice(0, 35);
  const systemPrompt = [
    "你是资深 B 端产品总监，负责把一个版本所包含的全部需求提炼成一句自然、精准、高密度的中文「版本交付总结」。",
    "",
    "严格要求：",
    "1. 必须通读并综合本版本下【全部需求】的标题与详情，用流畅的自然语言概括这个版本整体交付了什么核心业务价值或能力闭环。",
    "2. 严禁简单罗列需求标题，绝对禁止出现「xxx、xxx等5项」「涵盖A、B等」这类敷衍的截断拼接写法！",
    "3. 长度控制在 20 ~ 45 个汉字之间，一句话或两短句，清晰易读。",
    "4. 不要带版本号、不要带“本版本主要/本次上线”等废话前缀、不要加引号或列表符号。",
    "",
    "好示例：完成 MCP 协议与 Higress 外部网关基建，打通多租户混合授权及 Tool 权益计费闭环。",
    "坏示例（严禁）：MCP 协议能力建设、Higress 通道建设等5项",
  ].join("\n");

  const demandLines = list.map((d, idx) => {
    const detail = String(d.detail || "").replace(/\s+/g, " ").trim().slice(0, 120);
    return `${idx + 1}. 【${d.title || "未命名需求"}】${detail ? `：${detail}` : ""}`;
  });

  const userPrompt = [
    `版本：${versionNo || "未命名版本"}${system ? `（${system}）` : ""}`,
    `包含的全部需求（共 ${list.length} 条）：`,
    demandLines.join("\n"),
    "",
    "请综合以上全部需求内容，直接输出一句精炼自然的中文版本总结（20~45字，禁止出现“等X项”）：",
  ].join("\n");

  return { system: systemPrompt, user: userPrompt };
}

function sanitizeSummaryText(raw) {
  let s = String(raw || "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[\r\n]+/g, " ")
    .replace(/^["'“”「」【】\-\*\s]+|["'“”「」【】\s]+$/g, "")
    .replace(/^(本版本主要|本版本|本次版本|本次上线|主要包含|涵盖)[:：]?\s*/, "")
    .trim();
  if (s.length > 60) s = s.slice(0, 59) + "…";
  return s;
}

function createReleaseSummaryStore(dataDir) {
  const configDir = path.join(dataDir, "config");
  const filePath = path.join(configDir, "release-summaries.json");
  ensureDir(configDir);

  function loadAll() {
    if (!fs.existsSync(filePath)) return {};
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveEntry(versionKey, entry) {
    const key = String(versionKey || "").trim();
    if (!key) return entry;
    const all = loadAll();
    all[key] = {
      summary: String(entry.summary || "").trim(),
      signature: String(entry.signature || "").trim(),
      engine: String(entry.engine || "").trim(),
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(filePath, JSON.stringify(all, null, 2), "utf8");
    return all[key];
  }

  return {
    filePath,
    loadAll,
    saveEntry,
  };
}

module.exports = {
  createReleaseSummaryStore,
  buildReleaseSummaryPrompts,
  buildLocalFallbackSummary,
  sanitizeSummaryText,
};
