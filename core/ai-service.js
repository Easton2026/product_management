"use strict";

const fs = require("fs");
const path = require("path");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function maskKey(key) {
  if (!key) return "";
  if (key.length <= 8) return "********";
  return `${key.slice(0, 4)}****${key.slice(-4)}`;
}

function createAiService(portableDataDir) {
  const configDir = path.join(portableDataDir, "config");
  const configPath = path.join(configDir, "ai-config.json");
  ensureDir(configDir);

  const defaultConfig = {
    enabled: false,
    baseUrl: "",
    model: "",
    apiKey: ""
  };

  function readRawConfig() {
    if (!fs.existsSync(configPath)) return { ...defaultConfig };
    try {
      return { ...defaultConfig, ...JSON.parse(fs.readFileSync(configPath, "utf8")) };
    } catch (_error) {
      return { ...defaultConfig };
    }
  }

  function publicConfig() {
    const config = readRawConfig();
    return {
      enabled: !!config.enabled,
      baseUrl: config.baseUrl || "",
      model: config.model || "",
      hasApiKey: !!config.apiKey,
      apiKeyMasked: maskKey(config.apiKey || ""),
      configPath
    };
  }

  function saveConfig(input) {
    const oldConfig = readRawConfig();
    const nextConfig = {
      enabled: !!input.enabled,
      baseUrl: String(input.baseUrl || "").trim(),
      model: String(input.model || "").trim(),
      apiKey: String(input.apiKey || "").trim() || oldConfig.apiKey || ""
    };
    fs.writeFileSync(configPath, JSON.stringify(nextConfig, null, 2), "utf8");
    return publicConfig();
  }

  function chatCompletionsUrl(baseUrl) {
    const value = String(baseUrl || "").trim().replace(/\/+$/, "");
    if (!value) throw new Error("请先填写 AI 网关地址");
    if (/\/chat\/completions$/i.test(value)) return value;
    return `${value}/chat/completions`;
  }

  async function requestChatCompletion(messages, options = {}) {
    const config = readRawConfig();
    if (!config.enabled) throw new Error("AI 未启用，请先在设置中启用");
    if (!config.baseUrl) throw new Error("请先填写 AI 网关地址");
    if (!config.model) throw new Error("请先填写模型名称");
    if (!config.apiKey) throw new Error("请先填写 API Key");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 45000);
    try {
      const response = await fetch(chatCompletionsUrl(config.baseUrl), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({
          model: config.model,
          messages,
          temperature: options.temperature ?? 0.2,
          response_format: options.responseFormat
        }),
        signal: controller.signal
      });

      const text = await response.text();
      if (!response.ok) {
        throw new Error(`AI 请求失败：${response.status} ${text.slice(0, 240)}`);
      }
      const json = JSON.parse(text);
      return json.choices?.[0]?.message?.content || "";
    } finally {
      clearTimeout(timeout);
    }
  }

  async function testConnection() {
    const content = await requestChatCompletion([
      { role: "system", content: "你是连接测试助手。" },
      { role: "user", content: "请只回复 OK" }
    ], { timeoutMs: 30000, temperature: 0 });
    return { ok: true, message: content || "OK" };
  }

  async function createDraft(text, configuredSystems) {
    const sysNames = Array.isArray(configuredSystems)
      ? configuredSystems.map((s) => (typeof s === "string" ? s : (s && s.id) || "")).filter(Boolean)
      : [];
    const sysRule = sysNames.length
      ? `system 尽量从：${sysNames.join("、")} 中选择；无法判断则为空。`
      : "system 根据输入内容填写归属系统；无法判断则为空。";
    const content = await requestChatCompletion([
      {
        role: "system",
        content: [
          "你是 CoreStudio 的本地录入助手。",
          "任务：把用户输入的一段中文工作记录，整理成结构化草稿。",
          "只输出 JSON，不要 Markdown，不要解释。",
          "JSON 字段：category、record_type、system、priority、title、summary、business_side、owner、expected_launch_date、received_date、status、special、version_no、notes、raw_text、meeting_topic、meeting_time、attendees、meeting_background、meeting_minutes、meeting_conclusion、follow_up_todos。",
          "category 只能是：需求/Bug、日常事务、版本、专项。",
          sysRule,
          "record_type 可以是：需求、Bug、优化改造、数据/报表、事务、需求版本、分步事务办理、事务沟通、会议纪要。",
          "如果输入内容像会议记录、音频纪要、参会人、后续安排，请优先归类为 category=专项，record_type=会议纪要。",
          "会议纪要必须保留完整信息：raw_text 放用户原文；meeting_minutes 放完整会议内容/纪要，不要只提取背景，不要丢弃任何要点。",
          "会议类字段拆分建议：meeting_background=背景与沟通回顾；meeting_conclusion=结论/测试方案/决定；follow_up_todos=后续工作安排/待办；attendees=参会人数组或逗号分隔文本。"
        ].join("\n")
      },
      { role: "user", content: String(text || "") }
    ], { temperature: 0.1, responseFormat: { type: "json_object" } });

    try {
      return { ok: true, draft: JSON.parse(content) };
    } catch (_error) {
      return { ok: true, draft: { raw: content } };
    }
  }

  async function createWorkSummary(payload) {
    const data = payload || {};
    const content = await requestChatCompletion([
      {
        role: "system",
        content: [
          "你是一个面向管理层的工作汇报助手。",
          "任务：根据用户提供的已完成需求/事务清单，按系统分组，归纳成价值点和完成工作。",
          "重要要求：",
          "1. 不要逐条照抄原始需求标题，要合并相似需求，概括成工作成果。",
          "2. 不要输出版本号本身，版本只可作为背景，不作为完成工作。",
          "3. records 中如有 value 字段，请优先把它作为价值点归纳依据，但仍需合并相似项。",
          "4. 每个系统下按如下格式输出：",
          "【系统名】",
          "价值点1：",
          "- 价值点描述，为了这个价值点完成了以下工作：",
          "- 概括性工作1",
          "- 概括性工作2",
          "价值点2：...",
          "5. 每个价值点下的完成工作要是概括后的短句，比如“完成用户昵称生成与修改能力建设”，不要写成单条需求标题清单。",
          "6. 语言要像给领导汇报，简洁、结果导向。",
          "7. 只输出正文，不要 Markdown 表格，不要解释你的处理过程。"
        ].join("\n")
      },
      { role: "user", content: JSON.stringify(data, null, 2) }
    ], { temperature: 0.25, timeoutMs: 60000 });
    return { ok: true, text: content };
  }

  async function createDemandValueDraft(payload) {
    const data = payload || {};
    const content = await requestChatCompletion([
      {
        role: "system",
        content: [
          "你是需求价值撰写助手。必须具体，不要套话。",
          "任务：根据需求标题、简述、系统、类型、优先级和对接业务端，生成一段可编辑的需求价值初稿。",
          "强制要求：",
          "1. 必须围绕标题中的具体对象、动作、业务场景写，不允许泛泛说‘完善系统能力、提升效率’。",
          "2. 如果用户传入 required_keywords，输出中必须尽量包含其中至少2个关键词。",
          "3. 不要使用‘通过完成该需求’作为开头，优先使用‘通过支持/打通/沉淀/优化/规范 + 具体对象’。",
          "4. 1段话，60到120字；面向KPI/季度总结；不要编造具体收益数字；不要输出标题、列表或解释。",
          "示例：标题=海运航司支持是否允许订阅的编辑；输出=通过支持海运航司订阅规则的编辑配置，将航司订阅控制从人工判断沉淀为可维护的业务规则，提升海运订舱链路的策略调整效率，减少异常订阅和跨团队确认成本。",
          "示例：标题=小程序/PC端支持修改用户昵称；输出=通过打通小程序与PC端昵称修改能力，完善用户基础资料自助维护链路，减少运营人工处理成本，并提升多端账号信息一致性和用户体验。"
        ].join("\n")
      },
      { role: "user", content: JSON.stringify(data, null, 2) }
    ], { temperature: 0.45, timeoutMs: 45000 });
    return { ok: true, text: String(content || "").trim() };
  }

  return {
    configPath,
    loadConfig: publicConfig,
    saveConfig,
    testConnection,
    createDraft,
    createWorkSummary,
    createDemandValueDraft
  };
}

module.exports = { createAiService };

