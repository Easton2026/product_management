"use strict";

const fs = require("node:fs");
const path = require("node:path");

const REDACTED_URL = "[REDACTED]";

function makeWebhookError(message, { status = 400, exitCode = 2, code = "INVALID_ARGUMENT", details } = {}) {
  const err = new Error(message);
  err.status = status;
  err.exitCode = exitCode;
  err.code = code;
  if (details !== undefined) err.details = details;
  return err;
}

function sanitizeErrorText(raw) {
  return String(raw || "未知错误")
    .replace(/https?:\/\/[^\s"'`<>]+/gi, REDACTED_URL)
    .replace(/([?&]key=)[^&\s"'`]+/gi, "$1" + REDACTED_URL)
    .replace(/\bkey=[A-Za-z0-9_-]{6,}/gi, "key=" + REDACTED_URL);
}

function isValidHttpUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return false;
  try {
    const parsed = new URL(s);
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.hostname) {
      return false;
    }
    // Reject embedded credentials (userinfo) — Node fetch/Request rejects them too.
    if (parsed.username || parsed.password) {
      return false;
    }
    if (typeof Request === "function") {
      new Request(parsed.toString(), { method: "POST" });
    }
    return true;
  } catch {
    return false;
  }
}

function assertNoConflictingWebhookIds(list) {
  const urlById = new Map();
  const conflicts = new Set();
  for (const w of Array.isArray(list) ? list : []) {
    const id = String(w?.id || "").trim();
    if (!id) continue;
    const url = String(w?.url || "").trim();
    if (urlById.has(id) && urlById.get(id) !== url) {
      conflicts.add(id);
    } else {
      urlById.set(id, url);
    }
  }
  if (conflicts.size > 0) {
    const safeIds = Array.from(conflicts).map((id) => sanitizeErrorText(id));
    throw makeWebhookError(`存在同 ID 但地址冲突的企微群 Webhook 配置：${safeIds.join(", ")}`, {
      status: 400,
      exitCode: 2,
      code: "CONFLICTING_WEBHOOK_ID",
      details: { conflictingIds: safeIds },
    });
  }
}

function deduplicateWebhooksById(list) {
  const seen = new Set();
  const out = [];
  for (const w of list) {
    const id = String(w?.id || "").trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(w);
  }
  return out;
}

function redactWebhookConfig(cfg = {}) {
  const normalized = normalizeWecomWebhookConfig(cfg);
  const webhooks = normalized.webhooks.map((w) => ({
    id: sanitizeErrorText(w.id || ""),
    name: sanitizeErrorText(w.name || ""),
    url: w.url ? REDACTED_URL : "",
    businessSides: (Array.isArray(w.businessSides) ? w.businessSides : []).map((s) => sanitizeErrorText(s)),
    isDefault: Boolean(w.isDefault),
  }));
  const contacts = normalized.contacts.map((c) => ({
    businessSide: sanitizeErrorText(c.businessSide || ""),
    name: sanitizeErrorText(c.name || ""),
    mentionId: sanitizeErrorText(c.mentionId || ""),
  }));
  return { webhooks, contacts };
}

function normalizeWecomWebhookConfig(raw = {}) {
  const webhooks = Array.isArray(raw.webhooks)
    ? raw.webhooks
        .map((w, idx) => ({
          id: String((w && w.id) || `wh_${Date.now().toString(36)}_${idx}`).trim(),
          name: String((w && w.name) || "").trim(),
          url: String((w && w.url) || "").trim(),
          businessSides: Array.isArray(w && w.businessSides)
            ? w.businessSides.map((s) => String(s || "").trim()).filter(Boolean)
            : [],
          isDefault: Boolean(w && w.isDefault),
        }))
        .filter((w) => w.name || w.url)
    : [];

  const contacts = Array.isArray(raw.contacts)
    ? raw.contacts
        .map((c) => ({
          businessSide: String((c && c.businessSide) || "").trim(),
          name: String((c && c.name) || "").trim(),
          mentionId: String((c && c.mentionId) || "").trim(),
        }))
        .filter((c) => c.businessSide || c.name)
    : [];

  return { webhooks, contacts };
}

function createWecomWebhookService(dataDir, options = {}) {
  const configPath = path.join(dataDir, "config", "wecom-webhooks.json");
  const fetchImpl = options.fetch || globalThis.fetch;

  function loadConfig(opts = {}) {
    const strict = Boolean(opts && opts.strict);
    try {
      if (!fs.existsSync(configPath)) {
        return { webhooks: [], contacts: [] };
      }
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
      return normalizeWecomWebhookConfig(parsed);
    } catch (err) {
      if (strict) {
        throw makeWebhookError(`读取企微 Webhook 配置失败：${sanitizeErrorText(err.message)}`, {
          status: 500,
          exitCode: 1,
          code: "DATA_READ_FAILED",
        });
      }
      return { webhooks: [], contacts: [] };
    }
  }

  function saveConfig(body = {}) {
    const config = normalizeWecomWebhookConfig(body);
    assertNoConflictingWebhookIds(config.webhooks);
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), "utf8");
    return { ok: true, config, configPath };
  }

  function resolveTargets(body = {}, opts = {}) {
    const allowDefault = Boolean(opts && opts.allowDefault);
    const hasExplicitIds = body.webhookIds !== undefined;
    const config = loadConfig();
    assertNoConflictingWebhookIds(config.webhooks);
    let targets = [];

    if (hasExplicitIds) {
      if (!Array.isArray(body.webhookIds)) {
        throw makeWebhookError("webhookIds 必须为非空字符串数组", {
          status: 400,
          exitCode: 2,
          code: "INVALID_WEBHOOK_IDS",
        });
      }
      if (!body.webhookIds.length || body.webhookIds.some((x) => typeof x !== "string" || !x.trim())) {
        throw makeWebhookError("webhookIds 必须为非空字符串数组，不允许非字符串或空白项", {
          status: 400,
          exitCode: 2,
          code: "INVALID_WEBHOOK_IDS",
        });
      }
      const uniqueIds = Array.from(new Set(body.webhookIds.map((x) => x.trim())));
      const dedupedConfig = deduplicateWebhooksById(config.webhooks);
      const byId = new Map(dedupedConfig.map((w) => [String(w.id), w]));
      const unknownIds = uniqueIds.filter((id) => !byId.has(id));
      if (unknownIds.length) {
        const safeUnknown = unknownIds.map((id) => sanitizeErrorText(id));
        throw makeWebhookError(`存在未知的企微群 Webhook ID：${safeUnknown.join(", ")}`, {
          status: 400,
          exitCode: 3,
          code: "NOT_FOUND",
          details: { unknownIds: safeUnknown },
        });
      }
      targets = uniqueIds.map((id) => byId.get(id));
    } else if (allowDefault) {
      targets = deduplicateWebhooksById(config.webhooks.filter((w) => w.isDefault));
      if (!targets.length) {
        throw makeWebhookError("未配置默认企微群 Webhook，请先配置默认群或显式指定 --webhooks", {
          status: 400,
          exitCode: 2,
          code: "NO_DEFAULT_WEBHOOK",
        });
      }
    } else {
      throw makeWebhookError("请至少选择一个目标企微群 Webhook", {
        status: 400,
        exitCode: 2,
        code: "MISSING_WEBHOOK_IDS",
      });
    }

    // Validate every target URL strictly with new URL() BEFORE sending any request (zero partial fetch).
    const invalidTargets = targets.filter((t) => !isValidHttpUrl(t.url));
    if (invalidTargets.length) {
      throw makeWebhookError(
        `以下企微群 Webhook 地址无效（需为含有效主机的 http:// 或 https:// 地址）：${invalidTargets.map((t) => sanitizeErrorText(t.id)).join(", ")}`,
        {
          status: 400,
          exitCode: 2,
          code: "INVALID_WEBHOOK_URL",
          details: { invalidIds: invalidTargets.map((t) => sanitizeErrorText(t.id)) },
        }
      );
    }

    return targets;
  }

  async function sendNotification(body = {}, opts = {}) {
    const content = String(body.content || "").trim();
    if (!content) {
      throw makeWebhookError("通知内容不能为空", { status: 400, exitCode: 2, code: "MISSING_CONTENT" });
    }

    const targets = resolveTargets(body, opts);

    const rawMentions = Array.isArray(body.mentionIds)
      ? body.mentionIds.map((x) => String(x || "").trim()).filter(Boolean)
      : [];
    const mentionedList = [];
    const mentionedMobileList = [];
    for (const item of rawMentions) {
      if (/^1\d{10}$/.test(item)) {
        if (!mentionedMobileList.includes(item)) mentionedMobileList.push(item);
      } else {
        if (!mentionedList.includes(item)) mentionedList.push(item);
      }
    }

    const textPayload = { content };
    if (mentionedList.length) textPayload.mentioned_list = mentionedList;
    if (mentionedMobileList.length) textPayload.mentioned_mobile_list = mentionedMobileList;

    const payloadBody = JSON.stringify({ msgtype: "text", text: textPayload });
    const results = [];

    for (const target of targets) {
      try {
        const resp = await fetchImpl(target.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payloadBody,
          signal: AbortSignal.timeout(15_000),
        });
        let data = null;
        let jsonOk = false;
        try {
          data = await resp.json();
          jsonOk = Boolean(data && typeof data === "object" && !Array.isArray(data));
        } catch {
          jsonOk = false;
        }
        if (!resp.ok) {
          throw Object.assign(new Error(`HTTP ${resp.status}`), { safeError: `HTTP ${resp.status}` });
        }
        if (!jsonOk || data.errcode !== 0) {
          const safeCodeMsg =
            jsonOk && typeof data.errcode === "number"
              ? `企微接口返回错误 (errcode=${data.errcode})`
              : "企微返回了无效响应";
          throw Object.assign(new Error(safeCodeMsg), { safeError: safeCodeMsg });
        }
        results.push({ id: target.id, name: target.name || target.id, ok: true });
      } catch (err) {
        const isTimeout = err && (err.name === "TimeoutError" || err.name === "AbortError");
        const safeMsg = isTimeout
          ? "请求超时"
          : err && err.safeError
            ? err.safeError
            : "网络请求失败";
        results.push({
          id: target.id,
          name: target.name || target.id,
          ok: false,
          error: safeMsg,
        });
      }
    }

    const sentCount = results.filter((r) => r.ok).length;
    const failedCount = results.length - sentCount;
    return {
      ok: failedCount === 0,
      sentCount,
      failedCount,
      results,
    };
  }

  return {
    configPath,
    loadConfig,
    saveConfig,
    resolveTargets,
    sendNotification,
  };
}

module.exports = {
  REDACTED_URL,
  isValidHttpUrl,
  assertNoConflictingWebhookIds,
  sanitizeErrorText,
  redactWebhookConfig,
  normalizeWecomWebhookConfig,
  createWecomWebhookService,
};
