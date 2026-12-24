"use strict";

const fs = require("node:fs");
const { createWecomWebhookService } = require("../wecom-webhook.js");
const {
  argError,
  parseArgs,
  getStringFlag,
  getListFlag,
  formatTable,
  formatOutput,
} = require("./format.js");

const HELP = `用法: kd notify <subcommand> [options]

子命令:
  config  查看或更新企微 Webhook 配置
          查看: kd notify config
          添加/更新单条 Webhook: kd notify config --add-webhook --name <群名> --url <webhookUrl> [--id <id>] [--business-sides a,b] [--default]
          整体覆盖: kd notify config --file <json文件> | --payload <json字符串>
  send    发送企微群机器人文本通知
          kd notify send --content <正文> [--webhooks <id1,id2>] [--mentions <userid或手机号>]
          kd notify send --file <正文文件> [--webhooks <id1,id2>] [--mentions <userid或手机号>]`;

function renderConfigHuman(cfg) {
  const sections = [
    `企微 Webhook 列表 (${cfg.webhooks.length}):`,
    formatTable(
      [
        { label: "ID", key: "id", maxWidth: 20 },
        { label: "名称", key: "name", maxWidth: 20 },
        { label: "默认", get: (w) => (w.isDefault ? "是" : "否"), maxWidth: 6 },
        { label: "业务方", get: (w) => (w.businessSides || []).join("、") || "-", maxWidth: 20 },
        { label: "URL", key: "url", maxWidth: 44 },
      ],
      cfg.webhooks
    ),
  ];
  if (cfg.contacts.length) {
    sections.push(
      "",
      `联系人映射 (${cfg.contacts.length}):`,
      formatTable(
        [
          { label: "业务方", key: "businessSide", maxWidth: 16 },
          { label: "姓名", key: "name", maxWidth: 16 },
          { label: "Mention ID", key: "mentionId", maxWidth: 24 },
        ],
        cfg.contacts
      )
    );
  }
  return sections.join("\n");
}

module.exports = async function handleNotify(argv, ctx) {
  const sub = argv[0];
  if (!sub || sub === "-h" || sub === "--help") {
    formatOutput(ctx, { help: HELP }, HELP);
    return;
  }

  const service = createWecomWebhookService(ctx.dataDir, { fetch: ctx.fetch });
  const { positionals, flags } = parseArgs(argv.slice(1), ["add-webhook", "default"]);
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
      const current = service.loadConfig();
      const id = getStringFlag(flags, "id") || `wh_${Date.now().toString(36)}`;
      const entry = {
        id,
        name,
        url,
        businessSides: getListFlag(flags, "business-sides") || [],
        isDefault: Boolean(flags.default),
      };
      const idx = current.webhooks.findIndex((w) => w.id === id);
      const nextWebhooks =
        idx >= 0
          ? current.webhooks.map((w, i) => (i === idx ? entry : w))
          : [...current.webhooks, entry];
      const nextCfg = { ...current, webhooks: nextWebhooks };
      if (ctx.dryRun) {
        formatOutput(ctx, { dryRun: true, config: nextCfg }, `[dry-run 预览] 将保存 Webhook: ${entry.id} (${entry.name})`);
        return;
      }
      const saved = service.saveConfig(nextCfg);
      formatOutput(ctx, saved, `已保存 Webhook 配置: ${entry.id} (${entry.name})`);
      return;
    }

    if (filePath || payloadRaw) {
      let nextCfg;
      try {
        nextCfg = filePath ? JSON.parse(fs.readFileSync(filePath, "utf8")) : JSON.parse(payloadRaw);
      } catch (err) {
        throw argError(`配置 JSON 解析失败：${err.message}`, "INVALID_JSON");
      }
      if (ctx.dryRun) {
        formatOutput(ctx, { dryRun: true, config: nextCfg }, `[dry-run 预览] 将更新企微 Webhook 配置`);
        return;
      }
      const saved = service.saveConfig(nextCfg);
      formatOutput(ctx, saved, `已更新企微 Webhook 配置 (${saved.config.webhooks.length} 个群)`);
      return;
    }

    const config = service.loadConfig();
    formatOutput(ctx, { config, configPath: service.configPath }, renderConfigHuman(config));
    return;
  }

  if (sub === "send") {
    let content = getStringFlag(flags, "content") || positionals.join(" ").trim();
    const filePath = getStringFlag(flags, "file");
    if (!content && filePath) {
      if (!fs.existsSync(filePath)) throw argError(`文件不存在：${filePath}`, "FILE_NOT_FOUND");
      content = fs.readFileSync(filePath, "utf8").trim();
    }
    if (!content) throw argError("请提供通知正文（--content <正文> 或 --file <文件>）", "MISSING_CONTENT");

    const webhookIds = getListFlag(flags, "webhooks", "webhook") || [];
    const mentionIds = getListFlag(flags, "mentions", "mention") || [];

    if (ctx.dryRun) {
      const cfg = service.loadConfig();
      const targets = webhookIds.length
        ? cfg.webhooks.filter((w) => webhookIds.includes(w.id))
        : cfg.webhooks.filter((w) => w.isDefault);
      formatOutput(
        ctx,
        { dryRun: true, targets: targets.map((t) => ({ id: t.id, name: t.name })), content, mentionIds },
        `[dry-run 预览] 将向 ${targets.length} 个企微群发送通知 (${content.slice(0, 60)})`
      );
      return;
    }

    const res = await service.sendNotification({ content, webhookIds, mentionIds });
    formatOutput(
      ctx,
      res,
      `企微通知发送完成: 成功 ${res.sentCount}，失败 ${res.failedCount}`
    );
    return;
  }

  throw argError(`未知 notify 子命令：${sub}`, "UNKNOWN_SUBCOMMAND");
};
