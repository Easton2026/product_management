"use strict";

const fs = require("node:fs");
const path = require("node:path");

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

  function loadConfig() {
    try {
      if (!fs.existsSync(configPath)) {
        return { webhooks: [], contacts: [] };
      }
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
      return normalizeWecomWebhookConfig(parsed);
    } catch {
      return { webhooks: [], contacts: [] };
    }
  }

  function saveConfig(body = {}) {
    const config = normalizeWecomWebhookConfig(body);
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), "utf8");
    return { ok: true, config, configPath };
  }

  async function sendNotification(body = {}) {
    const content = String(body.content || "").trim();
    if (!content) throw Object.assign(new Error("通知内容不能为空"), { status: 400 });

    const webhookIds = Array.isArray(body.webhookIds) ? body.webhookIds.map(String).filter(Boolean) : [];
    const config = loadConfig();
    const targets = webhookIds.length
      ? config.webhooks.filter((w) => webhookIds.includes(String(w.id)) && w.url)
      : config.webhooks.filter((w) => w.isDefault && w.url);
    if (!targets.length) {
      throw Object.assign(
        new Error(webhookIds.length ? "未找到有效的企微群 Webhook 配置" : "请至少选择一个目标企微群 Webhook"),
        { status: 400 }
      );
    }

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
        if (!/^https?:\/\//i.test(target.url)) {
          throw new Error("Webhook 地址需以 http:// 或 https:// 开头");
        }
        const resp = await fetchImpl(target.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payloadBody,
          signal: AbortSignal.timeout(15_000),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || (typeof data.errcode === "number" && data.errcode !== 0)) {
          throw new Error(data.errmsg || `HTTP ${resp.status}`);
        }
        results.push({ id: target.id, name: target.name || target.id, ok: true });
      } catch (err) {
        results.push({
          id: target.id,
          name: target.name || target.id,
          ok: false,
          error: (err && err.message) || String(err),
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
    sendNotification,
  };
}

module.exports = {
  normalizeWecomWebhookConfig,
  createWecomWebhookService,
};
