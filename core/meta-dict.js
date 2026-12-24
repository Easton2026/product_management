"use strict";

const fs = require("fs");
const path = require("path");

const SYSTEM_KEYS = ["智链平台", "业务中台", "技术中台"];

const DEFAULT_MODULES_BY_SYSTEM = {
  "智链平台": [
    "中台-Tool 及CLI 中心",
    "中台-Token 计费与成本中心",
    "中台-平台底座与公共服务",
    "中台-JusBuddy 桌面插件",
    "中台-场景专家及Skill",
    "中台-JusBuddy 网页端",
  ],
  "业务中台": [
    "账号租户与权限",
    "主数据与基础数据",
    "运营与推广",
    "门户与工作台",
    "消息与协同通知",
    "配置与流程引擎",
    "开放集成与文件",
  ],
  "技术中台": [
    "智能文档转换中心",
  ],
};

const DEFAULT_MODULE_DESCRIPTIONS = {
  // 智链平台 (IChain)
  "中台-Tool 及CLI 中心": "API Key、Tool 管理、CLI 工具、MCP 协议与应用授权",
  "中台-Token 计费与成本中心": "Token 计量计费、额度校验、授信额度、价格配置、账单与用量明细",
  "中台-平台底座与公共服务": "Higress 通道、多租户授权、沙箱隔离、埋点与公共服务底座",
  "中台-JusBuddy 桌面插件": "DSH 桌面插件、客户端体验与桌面端集成",
  "中台-场景专家及Skill": "官方/自建场景专家、Skill 管理与编排、知识库管理",
  "中台-JusBuddy 网页端": "JusBuddy Web 端会话、页面功能与交互",
  // 业务中台 (Biz)
  "账号租户与权限": "统一登录、统一认证、租户中心、租户体系、租户配置、业务公司中心、外部账号绑定、权限服务、数据权限、数据授权",
  "主数据与基础数据": "租户主数据、JusLink基础数据、基础数据服务、地址服务、数据映射、节点服务、字典服务、标签服务",
  "运营与推广": "营销活动、福利任务、Banner 与分平台推广、渠道推荐、运营报表、公告中心、帮助中心",
  "门户与工作台": "官网（中英文/Cloud）、Hub/智链门户、Widget管理、产品协同、用户反馈",
  "消息与协同通知": "消息中心、消息服务、用户通知、IM、即时通讯、关注服务",
  "配置与流程引擎": "应用元数据、表单自定义、流程中心、规则引擎、业务配置、配置服务、任务中心、异常处理",
  "开放集成与文件": "OpenAPI、系统回调、业务事件、编排中心、数据转换、文件服务、文件生成、日志服务",
  // 技术中台 (Tech)
  "智能文档转换中心": "AI 文档解析与数据提取、ZIP 压缩包提取、审核中心、工作空间与文档类型配置",
};

const DEFAULT_MODULES = flattenModulesBySystem(DEFAULT_MODULES_BY_SYSTEM);

const DEFAULT_MILESTONES_BY_SYSTEM = {
  "智链平台": [
    { name: "M0 基建准入", targetDate: "2026-12-31", quarter: "2026-Q4", description: "API Key、授权、MCP 协议、Higress 通道等基建能力" },
    { name: "M1 桌面插件 POC 跑通", targetDate: "2026-12-31", quarter: "2026-Q4", description: "DSH 桌面端插件基础搭建与 POC 验证" },
    { name: "M2 桌面端正式上线", targetDate: "2027-01-31", quarter: "2027-Q1", description: "桌面端 Skill/专家自建、知识库管理、Tool 管理中心、通知与埋点" },
    { name: "M3 Web 端正式上线", targetDate: "2027-04-15", quarter: "2027-Q2", description: "JusBuddy 网页端、沙箱隔离、Token 计量计费与额度校验" },
    { name: "M4 商业化结算闭环", targetDate: "2027-06-30", quarter: "2027-Q2", description: "客户账单、授信额度、价格配置与用量统计明细" },
    { name: "常规迭代", targetDate: "", quarter: "", description: "日常功能优化与常规迭代事项" },
  ],
  "业务中台": [
    { name: "中台 - 常规迭代", targetDate: "", quarter: "", description: "日常功能优化、运营推广与各业务方常规协作需求" },
  ],
  "技术中台": [
    { name: "常规迭代", targetDate: "", quarter: "", description: "日常功能优化与技术中台迭代事项" },
  ],
};

const DEFAULT_MILESTONES = flattenMilestonesBySystem(DEFAULT_MILESTONES_BY_SYSTEM);

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function normalizeModules(list) {
  const seen = new Set();
  const out = [];
  (Array.isArray(list) ? list : []).forEach((item) => {
    const text = String(item || "").trim();
    if (text && !seen.has(text)) {
      seen.add(text);
      out.push(text);
    }
  });
  return out;
}

function flattenModulesBySystem(bySys) {
  const seen = new Set();
  const out = [];
  SYSTEM_KEYS.forEach((sys) => {
    (Array.isArray(bySys?.[sys]) ? bySys[sys] : []).forEach((m) => {
      const text = String(m || "").trim();
      if (text && !seen.has(text)) {
        seen.add(text);
        out.push(text);
      }
    });
  });
  Object.keys(bySys || {}).forEach((sys) => {
    if (SYSTEM_KEYS.includes(sys)) return;
    (Array.isArray(bySys[sys]) ? bySys[sys] : []).forEach((m) => {
      const text = String(m || "").trim();
      if (text && !seen.has(text)) {
        seen.add(text);
        out.push(text);
      }
    });
  });
  return out;
}

const DEFAULT_SYSTEMS = [
  { id: "智链平台", label: "IChain" },
  { id: "业务中台", label: "Biz" },
  { id: "技术中台", label: "Tech" },
];

const DEFAULT_STAKEHOLDERS = ["天眼", "控制塔", "JusGo", "Juslink 自营", "4PL", "大数据"];

function normalizeStakeholders(raw) {
  const seen = new Set();
  const out = [];
  (Array.isArray(raw) ? raw : []).forEach((item) => {
    const text = String(item || "").trim();
    if (text && !seen.has(text)) {
      seen.add(text);
      out.push(text);
    }
  });
  return out;
}

function normalizeSystems(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const seen = new Set();
  const out = [];
  list.forEach((item) => {
    const id = typeof item === "string"
      ? item.trim()
      : String((item && (item.id || item.name || item.fullName)) || "").trim();
    if (!id || seen.has(id)) return;
    seen.add(id);
    const label = typeof item === "string"
      ? id
      : String((item && (item.label || item.short || item.name || item.id)) || id).trim();
    const description = typeof item === "string"
      ? ""
      : String((item && (item.description || item.desc || item.hint)) || "").trim();
    out.push({ id, label: label || id, description });
  });
  return out;
}

function normalizeModulesBySystem(rawBySys, legacyFlatModules, systemIds) {
  const hasExplicit = rawBySys && typeof rawBySys === "object" && !Array.isArray(rawBySys);
  const out = {};
  const baseIds = Array.isArray(systemIds) ? systemIds : [];
  const keys = Array.from(new Set([...baseIds, ...Object.keys(hasExplicit ? rawBySys : {})]));
  keys.forEach((sys) => {
    if (hasExplicit && Array.isArray(rawBySys[sys])) {
      out[sys] = normalizeModules(rawBySys[sys]);
    } else if (!hasExplicit && sys === "智链平台" && Array.isArray(legacyFlatModules) && legacyFlatModules.length) {
      out[sys] = normalizeModules(legacyFlatModules);
    } else if (DEFAULT_MODULES_BY_SYSTEM[sys]) {
      out[sys] = [...DEFAULT_MODULES_BY_SYSTEM[sys]];
    } else {
      out[sys] = [];
    }
  });
  return out;
}

function normalizeModuleDescriptions(rawDesc) {
  const merged = { ...DEFAULT_MODULE_DESCRIPTIONS };
  if (rawDesc && typeof rawDesc === "object" && !Array.isArray(rawDesc)) {
    Object.keys(rawDesc).forEach((k) => {
      const key = String(k || "").trim();
      if (!key) return;
      const val = String(rawDesc[k] || "").trim();
      if (val) merged[key] = val;
    });
  }
  return merged;
}

function normalizeMilestones(list) {
  const seen = new Set();
  const out = [];
  (Array.isArray(list) ? list : []).forEach((item) => {
    if (!item) return;
    const obj = typeof item === "string"
      ? { name: item.trim(), targetDate: "", quarter: "", description: "" }
      : {
          name: String(item.name || "").trim(),
          targetDate: String(item.targetDate || item.end_date || "").trim(),
          quarter: String(item.quarter || "").trim(),
          description: String(item.description || "").trim(),
        };
    if (obj.name && !seen.has(obj.name)) {
      seen.add(obj.name);
      out.push(obj);
    }
  });
  return out;
}

function flattenMilestonesBySystem(bySys) {
  const seen = new Set();
  const out = [];
  SYSTEM_KEYS.forEach((sys) => {
    normalizeMilestones(bySys?.[sys]).forEach((m) => {
      if (!seen.has(m.name)) {
        seen.add(m.name);
        out.push(m);
      }
    });
  });
  Object.keys(bySys || {}).forEach((sys) => {
    if (SYSTEM_KEYS.includes(sys)) return;
    normalizeMilestones(bySys[sys]).forEach((m) => {
      if (!seen.has(m.name)) {
        seen.add(m.name);
        out.push(m);
      }
    });
  });
  return out;
}

function normalizeMilestonesBySystem(rawBySys, legacyFlatMilestones, systemIds) {
  const hasExplicit = rawBySys && typeof rawBySys === "object" && !Array.isArray(rawBySys);
  const out = {};
  const baseIds = Array.isArray(systemIds) ? systemIds : [];
  const keys = Array.from(new Set([...baseIds, ...Object.keys(hasExplicit ? rawBySys : {})]));
  keys.forEach((sys) => {
    if (hasExplicit && Array.isArray(rawBySys[sys])) {
      out[sys] = normalizeMilestones(rawBySys[sys]);
    } else if (!hasExplicit && sys === "智链平台" && Array.isArray(legacyFlatMilestones) && legacyFlatMilestones.length) {
      out[sys] = normalizeMilestones(legacyFlatMilestones);
    } else if (DEFAULT_MILESTONES_BY_SYSTEM[sys]) {
      out[sys] = DEFAULT_MILESTONES_BY_SYSTEM[sys].map((m) => ({ ...m }));
    } else {
      out[sys] = [{ name: "常规迭代", targetDate: "", quarter: "", description: "Regular iteration items" }];
    }
  });
  return out;
}

function createMetaDictStore(dataDir) {
  const configDir = path.join(dataDir, "config");
  const filePath = path.join(configDir, "meta-dict.json");

  function load(options = {}) {
    const strict = Boolean(options && options.strict);
    if (!fs.existsSync(filePath)) {
      return {
        systems: [],
        systemsConfigured: false,
        stakeholders: [],
        modulesBySystem: {},
        moduleDescriptions: {},
        modules: [],
        milestonesBySystem: {},
        milestones: [],
        filePath,
      };
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
      const hasLegacyContent = Boolean(
        (parsed.modulesBySystem && Object.keys(parsed.modulesBySystem).length) ||
        (parsed.milestonesBySystem && Object.keys(parsed.milestonesBySystem).length) ||
        (Array.isArray(parsed.modules) && parsed.modules.length)
      );
      const parsedSystems = normalizeSystems(parsed.systems);
      const systems = parsedSystems.length
        ? parsedSystems
        : (parsed.systems === undefined && hasLegacyContent ? DEFAULT_SYSTEMS.map((s) => ({ ...s })) : []);
      const sysIds = systems.map((s) => s.id);
      const systemsConfigured = parsed.systemsConfigured !== undefined ? Boolean(parsed.systemsConfigured) : systems.length > 0;
      const stakeholders = Array.isArray(parsed.stakeholders)
        ? normalizeStakeholders(parsed.stakeholders)
        : (hasLegacyContent ? [...DEFAULT_STAKEHOLDERS] : []);
      const modulesBySystem = normalizeModulesBySystem(parsed.modulesBySystem, parsed.modules, sysIds);
      const moduleDescriptions = normalizeModuleDescriptions(parsed.moduleDescriptions);
      const milestonesBySystem = normalizeMilestonesBySystem(parsed.milestonesBySystem, parsed.milestones, sysIds);
      return {
        systems,
        systemsConfigured,
        stakeholders,
        modulesBySystem,
        moduleDescriptions,
        modules: flattenModulesBySystem(modulesBySystem),
        milestonesBySystem,
        milestones: flattenMilestonesBySystem(milestonesBySystem),
        filePath,
      };
    } catch (err) {
      if (strict) {
        throw Object.assign(new Error(`读取元数据字典失败：${err.message}`), {
          exitCode: 1,
          code: "DATA_READ_FAILED",
        });
      }
      return {
        systems: [],
        systemsConfigured: false,
        stakeholders: [],
        modulesBySystem: {},
        moduleDescriptions: {},
        modules: [],
        milestonesBySystem: {},
        milestones: [],
        filePath,
      };
    }
  }

  function save(input = {}) {
    const current = load();
    let systems = current.systems;
    let systemsConfigured = current.systemsConfigured;
    if (Array.isArray(input.systems)) {
      systems = normalizeSystems(input.systems);
      systemsConfigured = true;
    }
    if (input.systemsConfigured !== undefined) {
      systemsConfigured = Boolean(input.systemsConfigured);
    }
    const stakeholders = Array.isArray(input.stakeholders)
      ? normalizeStakeholders(input.stakeholders)
      : current.stakeholders;
    const sysIds = systems.map((s) => s.id);
    let modulesBySystem = current.modulesBySystem;
    if (input.modulesBySystem && typeof input.modulesBySystem === "object") {
      modulesBySystem = normalizeModulesBySystem(input.modulesBySystem, null, sysIds);
    } else if (input.modules !== undefined) {
      const firstSys = sysIds[0] || "智链平台";
      modulesBySystem = {
        ...current.modulesBySystem,
        [firstSys]: normalizeModules(input.modules),
      };
    } else {
      modulesBySystem = normalizeModulesBySystem(current.modulesBySystem, null, sysIds);
    }
    let milestonesBySystem = current.milestonesBySystem;
    if (input.milestonesBySystem && typeof input.milestonesBySystem === "object") {
      milestonesBySystem = normalizeMilestonesBySystem(input.milestonesBySystem, null, sysIds);
    } else if (input.milestones !== undefined) {
      const firstSys = sysIds[0] || "智链平台";
      milestonesBySystem = {
        ...current.milestonesBySystem,
        [firstSys]: normalizeMilestones(input.milestones),
      };
    } else {
      milestonesBySystem = normalizeMilestonesBySystem(current.milestonesBySystem, null, sysIds);
    }
    const moduleDescriptions = input.moduleDescriptions !== undefined
      ? normalizeModuleDescriptions(input.moduleDescriptions)
      : current.moduleDescriptions;
    const next = {
      systems,
      systemsConfigured,
      stakeholders,
      modulesBySystem,
      moduleDescriptions,
      modules: flattenModulesBySystem(modulesBySystem),
      milestonesBySystem,
      milestones: flattenMilestonesBySystem(milestonesBySystem),
      updatedAt: new Date().toISOString(),
    };
    ensureDir(configDir);
    fs.writeFileSync(filePath, JSON.stringify(next, null, 2), "utf8");
    return { ...next, filePath };
  }

  return { load, save, filePath };
}

module.exports = {
  SYSTEM_KEYS,
  DEFAULT_MODULES_BY_SYSTEM,
  DEFAULT_MODULE_DESCRIPTIONS,
  DEFAULT_MODULES,
  DEFAULT_MILESTONES_BY_SYSTEM,
  DEFAULT_MILESTONES,
  createMetaDictStore,
};
