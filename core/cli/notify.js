"use strict";

const fs = require("node:fs");
const {
  createWecomWebhookService,
  isValidHttpUrl,
  assertNoConflictingWebhookIds,
  normalizeWecomWebhookConfig,
  redactWebhookConfig,
  sanitizeErrorText,
} = require("../wecom-webhook.js");
const {
  argError,
  runtimeError,
  parseArgs,
  getStringFlag,
  getListFlag,
  getRawListFlag,
  formatTable,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd notify <subcommand> [options]

子命令:
  config  查看或更新企微 Webhook 配置（CLI 输出始终脱敏 URL 为 [REDACTED]）
          查看: kd notify config
          添加/更新单条 Webhook: kd notify config --add-webhook --name <群名> --url <webhookUrl> [--id <id>] [--business-sides a,b] [--default]
          整体覆盖: kd notify config --file <json文件> | --payload <json字符串>
  send    发送企微群机器人文本通知（未传 --webhooks 时使用默认群；部分或全部失败返回退出码 1）
          kd notify send --content <正文> [--webhooks <id1,id2>] [--mentions <userid或手机号>]
          kd notify send --file <正文文件> [--webhooks <id1,id2>] [--mentions <userid或手机号>]`;

function renderConfigHuman(cfg) {
  const safeCfg = redactWebhookConfig(cfg);
  const sections = [
    `企微 Webhook 列表 (${safeCfg.webhooks.length}):`,
    formatTable(
      [
        { label: "ID", key: "id", maxWidth: 20 },
        { label: "名称", key: "name", maxWidth: 20 },
        { label: "默认", get: (w) => (w.isDefault ? "是" : "否"), maxWidth: 6 },
        { label: "业务方", get: (w) => (w.businessSides || []).join("、") || "-", maxWidth: 20 },
        { label: "URL", key: "url", maxWidth: 16 },
      ],
      safeCfg.webhooks
    ),
  ];
  if (safeCfg.contacts.length) {
    sections.push(
      "",
      `联系人映射 (${safeCfg.contacts.length}):`,
      formatTable(
        [
          { label: "业务方", key: "businessSide", maxWidth: 16 },
          { label: "姓名", key: "name", maxWidth: 16 },
          { label: "Mention ID", key: "mentionId", maxWidth: 24 },
        ],
        safeCfg.contacts
      )
    );
  }
  return sections.join("\n");
}

function readJsonFileStrict(filePath) {
  if (!fs.existsSync(filePath)) {
    throw argError(`配置文件不存在：${filePath}`, "FILE_NOT_FOUND");
  }
  let raw;
  try {
    raw = fs.readFileSync(filePath, "utf8");
  } catch (err) {
    throw runtimeError(`读取配置文件失败：${sanitizeErrorText(err.message)}`, "FILE_READ_FAILED");
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw argError("配置 JSON 语法错误，请检查 JSON 格式（已省略原始输入内容）", "INVALID_JSON");
  }
}

module.exports = async function handleNotify(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const service = createWecomWebhookService(ctx.dataDir, { fetch: ctx.fetch });
  const allowedBySub = {
    send: ["content", "file", "webhooks", "webhook", "mentions", "mention"],
    config: ["add-webhook", "default", "name", "url", "id", "business-sides", "file", "payload"],
  };
  const parseOpts = allowedBySub[sub] ? { allowedFlags: allowedBySub[sub] } : {};
  const { positionals, flags } = parseArgs(argv.slice(1), ["add-webhook", "default"], parseOpts);
  if (flags.help) {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  if (sub === "config") {
    const filePath = getStringFlag(flags, "file");
    const payloadRaw = getStringFlag(flags, "payload");

    if (flags["add-webhook"]) {
      const name = getStringFlag(flags, "name");
      const url = getStringFlag(flags, "url");
      if (!name || !url) {
        throw argError("添加 Webhook 需提供 --name 和 --url", "MISSING_ARGS");
      }
      if (!isValidHttpUrl(url)) {
        throw argError("Webhook 地址无效，需为含有效主机的 http:// 或 https:// 地址", "INVALID_WEBHOOK_URL");
      }
      const current = service.loadConfig();
      const id = getStringFlag(flags, "id") || `wh_${Date.now().toString(36)}`;
      const entry = {
        id,
        name,
        url: url.trim(),
        businessSides: getListFlag(flags, "business-sides") || [],
        isDefault: Boolean(flags.default),
      };
      const idx = current.webhooks.findIndex((w) => w.id === id);
      const nextWebhooks =
        idx >= 0
          ? current.webhooks.map((w, i) => (i === idx ? entry : w))
          : [...current.webhooks, entry];
      const nextCfg = { ...current, webhooks: nextWebhooks };
      assertNoConflictingWebhookIds(nextCfg.webhooks);
      const redactedCfg = redactWebhookConfig(nextCfg);
      const safeId = sanitizeErrorText(entry.id);
      const safeName = sanitizeErrorText(entry.name);
      if (ctx.dryRun) {
        formatOutput(
          ctx,
          { dryRun: true, config: redactedCfg },
          `[dry-run 预览] 将保存 Webhook: ${safeId} (${safeName})`
        );
        return;
      }
      const saved = service.saveConfig(nextCfg);
      formatOutput(
        ctx,
        { config: redactWebhookConfig(saved.config) },
        `已保存 Webhook 配置: ${safeId} (${safeName})`
      );
      return;
    }

    if (filePath !== undefined || payloadRaw !== undefined) {
      let nextCfg;
      if (filePath !== undefined) {
        nextCfg = readJsonFileStrict(filePath);
      } else {
        try {
          nextCfg = JSON.parse(payloadRaw);
        } catch {
          throw argError("配置 JSON 语法错误，请检查 JSON 格式（已省略原始输入内容）", "INVALID_JSON");
        }
      }
      if (!nextCfg || typeof nextCfg !== "object" || Array.isArray(nextCfg)) {
        throw argError("Webhook 配置必须为 JSON 对象", "INVALID_PAYLOAD");
      }
      const normalizedCfg = normalizeWecomWebhookConfig(nextCfg);
      assertNoConflictingWebhookIds(normalizedCfg.webhooks);
      const redactedPreview = redactWebhookConfig(normalizedCfg);
      if (ctx.dryRun) {
        formatOutput(
          ctx,
          { dryRun: true, config: redactedPreview },
          `[dry-run 预览] 将更新企微 Webhook 配置 (${redactedPreview.webhooks.length} 个群)`
        );
        return;
      }
      const saved = service.saveConfig(normalizedCfg);
      const redactedSaved = redactWebhookConfig(saved.config);
      formatOutput(
        ctx,
        { config: redactedSaved },
        `已更新企微 Webhook 配置 (${redactedSaved.webhooks.length} 个群)`
      );
      return;
    }

    const config = service.loadConfig();
    const safeCfg = redactWebhookConfig(config);
    formatOutput(ctx, { config: safeCfg }, renderConfigHuman(safeCfg));
    return;
  }

  if (sub === "send") {
    const rawContentFlag = getStringFlag(flags, "content");
    let content = String(rawContentFlag !== undefined ? rawContentFlag : positionals.join(" ")).trim();
    const filePath = getStringFlag(flags, "file");
    if (!content && filePath !== undefined) {
      if (!fs.existsSync(filePath)) throw argError(`文件不存在：${filePath}`, "FILE_NOT_FOUND");
      try {
        content = fs.readFileSync(filePath, "utf8").trim();
      } catch (err) {
        throw runtimeError(`读取通知文件失败：${sanitizeErrorText(err.message)}`, "FILE_READ_FAILED");
      }
    }
    if (!content) throw argError("请提供通知正文（--content <正文> 或 --file <文件>）", "MISSING_CONTENT");

    const hasWebhooksFlag = flags.webhooks !== undefined || flags.webhook !== undefined;
    const explicitWebhookIds = hasWebhooksFlag ? getRawListFlag(flags, "webhooks", "webhook") || [] : undefined;
    const mentionIds = getListFlag(flags, "mentions", "mention") || [];

    const sendBody = {
      content,
      mentionIds,
      ...(hasWebhooksFlag ? { webhookIds: explicitWebhookIds } : {}),
    };
    const sendOpts = { allowDefault: !hasWebhooksFlag };

    // Both dry-run and real send share the exact same target resolution & URL validation.
    const targets = service.resolveTargets(sendBody, sendOpts);

    if (ctx.dryRun) {
      formatOutput(
        ctx,
        {
          dryRun: true,
          targets: targets.map((t) => ({
            id: sanitizeErrorText(t.id),
            name: sanitizeErrorText(t.name),
            isDefault: Boolean(t.isDefault),
          })),
          contentLength: content.length,
          mentionCount: mentionIds.length,
        },
        `[dry-run 预览] 将向 ${targets.length} 个企微群发送通知（正文 ${content.length} 字符，提及 ${mentionIds.length} 人）`
      );
      return;
    }

    const res = await service.sendNotification(sendBody, sendOpts);
    if (!res.ok || res.failedCount > 0) {
      const safeResults = (res.results || []).map((r) => ({
        id: sanitizeErrorText(r.id),
        name: sanitizeErrorText(r.name),
        ok: Boolean(r.ok),
        ...(r.error ? { error: sanitizeErrorText(r.error) } : {}),
      }));
      throw runtimeError(
        `企微通知投递未全部成功：成功 ${res.sentCount}，失败 ${res.failedCount}`,
        "NOTIFY_FAILED",
        {
          sentCount: res.sentCount,
          failedCount: res.failedCount,
          results: safeResults,
        }
      );
    }

    const safeSuccessResults = (res.results || []).map((r) => ({
      id: sanitizeErrorText(r.id),
      name: sanitizeErrorText(r.name),
      ok: Boolean(r.ok),
    }));
    formatOutput(
      ctx,
      {
        sentCount: res.sentCount,
        failedCount: res.failedCount,
        results: safeSuccessResults,
      },
      `企微通知发送完成: 成功 ${res.sentCount}，失败 ${res.failedCount}`
    );
    return;
  }

  throw argError(`未知 notify 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
