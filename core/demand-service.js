"use strict";

const crypto = require("node:crypto");
const { openCoreStudioDatabase, readCoreStudioSnapshot } = require("./database.js");
const { createMetaDictStore } = require("./meta-dict.js");
const { normalizeVersionBody } = require("./release-summary.js");

const LEGACY_DEMAND_SYSTEMS = ["智链平台", "业务中台", "技术中台"];
const NON_DEMAND_CATEGORIES = new Set([
  "__demandPlan",
  "行政",
  "Inbox",
  "收件箱",
  "文员",
  "计划",
  "随手记",
  "随手杂记",
  "资料",
  "资料记录",
]);

function localStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return {
    created_at: [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-"),
    created_time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function clean(value) {
  return String(value ?? "").trim();
}

function splitList(raw) {
  if (Array.isArray(raw)) return raw.map((s) => clean(s)).filter(Boolean);
  if (typeof raw === "string") {
    return raw
      .split(/[,，、;；/|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function makeError(message, { status = 400, exitCode = 2, code = "INVALID_ARGUMENT", details } = {}) {
  const err = new Error(message);
  err.status = status;
  err.exitCode = exitCode;
  err.code = code;
  if (details !== undefined) err.details = details;
  return err;
}

function normalizeSystemCategory(raw, metaDict) {
  const value = clean(raw);
  if (!value) return "";
  if (value === "智驱平台" || value.includes("智驱")) return "智链平台";
  const systems = Array.isArray(metaDict?.systems) ? metaDict.systems : [];
  const matched = systems.find((s) => s && (clean(s.id) === value || clean(s.label) === value));
  if (matched) return clean(matched.id);
  return value;
}

function isDemandSystem(raw, metaDict) {
  const value = clean(raw);
  if (!value) return false;
  if (NON_DEMAND_CATEGORIES.has(value)) return false;
  const norm = normalizeSystemCategory(value, metaDict);
  if (!norm || NON_DEMAND_CATEGORIES.has(norm)) return false;
  if (LEGACY_DEMAND_SYSTEMS.includes(norm)) return true;
  const systems = Array.isArray(metaDict?.systems) ? metaDict.systems : [];
  return systems.some((s) => s && (clean(s.id) === norm || clean(s.label) === norm || clean(s.id) === value || clean(s.label) === value));
}

function isDemandRecord(record, metaDict) {
  if (!record || typeof record !== "object") return false;
  const tags = clean(record.tags);
  if (tags === "__demandPlan") return false;
  if (record.special_type === "随手杂记" || record.type === "quickNote") return false;
  if (record.special_type === "资料记录") return false;
  if (NON_DEMAND_CATEGORIES.has(clean(record.special_type))) return false;
  if (NON_DEMAND_CATEGORIES.has(clean(record.demand_fields?.record_type))) return false;
  // Priority on tags per desktop classification rules.
  if (tags) {
    return isDemandSystem(tags, metaDict);
  }
  if (record.plan_fields) return false;
  return isDemandSystem(record?.demand_fields?.system, metaDict);
}

function resolveAllowedSystem(rawSystem, metaDict, fallbackSystem = "业务中台") {
  const raw = clean(rawSystem);
  if (!raw) {
    const systems = Array.isArray(metaDict?.systems) ? metaDict.systems : [];
    const firstValid = systems.find((s) => s && isDemandSystem(s.id, metaDict));
    const candidate = firstValid ? clean(firstValid.id) : fallbackSystem;
    if (!isDemandSystem(candidate, metaDict)) {
      throw makeError(`默认需求系统无效：${candidate}（请检查元数据字典配置）`, {
        status: 400,
        exitCode: 2,
        code: "INVALID_SYSTEM",
      });
    }
    return normalizeSystemCategory(candidate, metaDict);
  }
  if (!isDemandSystem(raw, metaDict)) {
    throw makeError(`无效的需求系统：${raw}（禁止使用非需求分类或未注册系统）`, {
      status: 400,
      exitCode: 2,
      code: "INVALID_SYSTEM",
    });
  }
  return normalizeSystemCategory(raw, metaDict);
}

function getDemandSystem(record, metaDict) {
  const raw = clean(record?.tags || record?.demand_fields?.system);
  return normalizeSystemCategory(raw, metaDict) || raw;
}

function getDemandStatus(record) {
  return clean(record?.demand_fields?.status || record?.status);
}

function getDemandVersionFields(record) {
  const f = record?.demand_fields || {};
  return [f.iteration_version, f.version_no, f.version, f.planned_version]
    .map((v) => clean(v))
    .filter(Boolean);
}

function getDemandVersion(record) {
  const list = getDemandVersionFields(record);
  return list[0] || "";
}

function getDemandMilestone(record) {
  const f = record?.demand_fields || {};
  return clean(record?.special || f.milestone);
}

function getDemandPriority(record) {
  return clean(record?.demand_fields?.priority);
}

function getDemandParentId(record) {
  return clean(record?.demand_fields?.parent_id);
}

function isClosedStatus(status) {
  const s = clean(status);
  return ["已上线", "已发生产", "已完成", "已取消", "已作废"].includes(s) || s.includes("取消") || s.includes("作废");
}

function isCanceledStatus(status) {
  const s = clean(status);
  return s.includes("取消") || s.includes("作废");
}

function normalizedVersionKey(rawVersion, system, metaDict) {
  const sys = normalizeSystemCategory(system, metaDict);
  const body = normalizeVersionBody(rawVersion, sys);
  return body ? body.toUpperCase() : "";
}

function extractCandidateVersionKeys(record, metaDict) {
  const sys = getDemandSystem(record, metaDict);
  const keys = new Set();
  for (const raw of getDemandVersionFields(record)) {
    const direct = normalizedVersionKey(raw, sys, metaDict);
    if (direct) keys.add(direct);
    // Support multi-version slash/comma separated values without substring bleed (V2.1 != V2.10)
    const parts = raw.split(/[/,，、;；]+/).map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      const k = normalizedVersionKey(part, sys, metaDict);
      if (k) keys.add(k);
    }
  }
  return keys;
}

function demandMatchesVersionRecord(record, versionRecord, metaDict) {
  if (!isDemandRecord(record, metaDict) || !versionRecord) return false;
  const linkedIds = new Set(
    Array.isArray(versionRecord.linked_demand_ids) ? versionRecord.linked_demand_ids.map(String) : []
  );
  if (linkedIds.has(String(record.id))) return true;

  const verSys = normalizeSystemCategory(versionRecord.system, metaDict);
  const verNo = clean(versionRecord.version_no || versionRecord.fields?.version_no);
  const verKey = normalizedVersionKey(verNo, verSys, metaDict);
  if (!verKey) return false;

  const recSys = getDemandSystem(record, metaDict);
  if (verSys && recSys && verSys !== recSys) return false;

  const recKeys = extractCandidateVersionKeys(record, metaDict);
  return recKeys.has(verKey);
}

function demandMatchesVersionFilter(record, rawVersionFilter, metaDict) {
  const sys = getDemandSystem(record, metaDict);
  const targetKey = normalizedVersionKey(rawVersionFilter, sys, metaDict);
  if (!targetKey) return false;
  const recKeys = extractCandidateVersionKeys(record, metaDict);
  return recKeys.has(targetKey);
}

function validateIsoDateOrEmpty(value, label) {
  const s = clean(value);
  if (!s) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    throw makeError(`${label} 格式无效：${s}（需为 YYYY-MM-DD）`, {
      status: 400,
      exitCode: 2,
      code: "INVALID_DATE",
    });
  }
  const dt = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== s) {
    throw makeError(`${label} 不是合法日期：${s}`, {
      status: 400,
      exitCode: 2,
      code: "INVALID_DATE",
    });
  }
  return s;
}

function resolveRecordByIdOrPrefix(records, idOrPrefix, label = "需求", allRecords = null) {
  const query = clean(idOrPrefix);
  if (!query) {
    throw makeError(`缺少${label} ID`, { status: 400, exitCode: 2, code: "MISSING_ID" });
  }
  const exact = records.find((r) => String(r?.id) === query);
  if (exact) return exact;

  // If the exact ID exists in full records as a non-demand record, reject immediately as NOT_FOUND
  // rather than falling back to prefix matching another demand (e.g. 'a' matching 'a1').
  if (Array.isArray(allRecords) && allRecords.some((r) => String(r?.id) === query)) {
    throw makeError(`未找到${label}：${query}`, { status: 404, exitCode: 3, code: "NOT_FOUND" });
  }

  const matches = records.filter((r) => String(r?.id || "").startsWith(query));
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) {
    throw makeError(
      `${label} ID 前缀 "${query}" 匹配到 ${matches.length} 条记录，请提供更长的前缀：${matches
        .slice(0, 5)
        .map((m) => m.id)
        .join(", ")}`,
      {
        status: 409,
        exitCode: 3,
        code: "AMBIGUOUS_PREFIX",
        details: matches.map((m) => ({ id: m.id, title: m.title || "" })),
      }
    );
  }
  throw makeError(`未找到${label}：${query}`, { status: 404, exitCode: 3, code: "NOT_FOUND" });
}

function generateDemandId(existingIds) {
  let id = `${Date.now()}_${crypto.randomBytes(2).toString("hex")}`;
  while (existingIds.has(id)) {
    id = `${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
  }
  return id;
}

function syncVersionsForDemandLink(allVersions, demandId, prevDemand, nextDemand, metaDict) {
  const versions = Array.isArray(allVersions) ? allVersions : [];
  const dId = String(demandId);
  const nextSys = nextDemand ? getDemandSystem(nextDemand, metaDict) : "";
  const nextVer = nextDemand ? getDemandVersion(nextDemand) : "";
  const nextVerKey = nextVer ? normalizedVersionKey(nextVer, nextSys, metaDict) : "";

  const prevSys = prevDemand ? getDemandSystem(prevDemand, metaDict) : "";
  const prevVer = prevDemand ? getDemandVersion(prevDemand) : "";
  const prevVerKey = prevVer ? normalizedVersionKey(prevVer, prevSys, metaDict) : "";

  const targetChanged = !nextDemand || prevSys !== nextSys || prevVerKey !== nextVerKey;

  let matchedNextVersionIds = [];
  if (nextDemand && nextVerKey) {
    matchedNextVersionIds = versions
      .filter((v) => {
        const vSys = normalizeSystemCategory(v?.system, metaDict);
        const vKey = normalizedVersionKey(v?.version_no || v?.fields?.version_no, vSys, metaDict);
        return vKey === nextVerKey && (!vSys || !nextSys || vSys === nextSys);
      })
      .map((v) => String(v.id));
    if (matchedNextVersionIds.length > 1) {
      throw makeError(`系统 "${nextSys}" 下存在多个同名版本 "${nextVer}"，无法唯一关联`, {
        status: 409,
        exitCode: 3,
        code: "AMBIGUOUS_PREFIX",
        details: matchedNextVersionIds,
      });
    }
  }
  const targetVerId = matchedNextVersionIds.length === 1 ? matchedNextVersionIds[0] : "";

  return versions.map((v) => {
    const vId = String(v.id);
    const linked = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(String) : [];
    const hasLink = linked.includes(dId);

    if (!nextDemand) {
      if (!hasLink) return v;
      return { ...v, linked_demand_ids: linked.filter((id) => id !== dId) };
    }

    if (!targetChanged) return v;

    if (vId === targetVerId) {
      if (hasLink) return v;
      return { ...v, linked_demand_ids: [...linked, dId] };
    }
    if (hasLink) {
      return { ...v, linked_demand_ids: linked.filter((id) => id !== dId) };
    }
    return v;
  });
}

function createDemandService(dataDirOrOptions) {
  const isObj = dataDirOrOptions && typeof dataDirOrOptions === "object";
  const dataDir = isObj ? dataDirOrOptions.dataDir : dataDirOrOptions;
  const externalStore = isObj ? dataDirOrOptions.store : null;

  function loadMetaDict() {
    if (!dataDir) return { systems: [] };
    return createMetaDictStore(dataDir).load();
  }

  function readSnapshot() {
    if (externalStore) return externalStore.loadAll();
    return readCoreStudioSnapshot(dataDir);
  }

  function withWriteStore(fn) {
    if (externalStore) return fn(externalStore);
    const store = openCoreStudioDatabase(dataDir);
    try {
      return fn(store);
    } finally {
      store.close();
    }
  }

  function listDemands(filters = {}) {
    const metaDict = loadMetaDict();
    const snapshot = readSnapshot();
    const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
    const demandRecords = allRecords.filter((r) => isDemandRecord(r, metaDict));
    let records = demandRecords;

    const systemRaw = clean(filters.system);
    const status = clean(filters.status);
    const version = clean(filters.version);
    const milestone = clean(filters.milestone);
    const priority = clean(filters.priority).toUpperCase();
    const parent = clean(filters.parent);
    const search = clean(filters.search).toLowerCase();
    const subview = clean(filters.subview || "all").toLowerCase();

    if (systemRaw) {
      const targetSys = normalizeSystemCategory(systemRaw, metaDict);
      records = records.filter((r) => getDemandSystem(r, metaDict) === targetSys);
    }
    if (status) {
      records = records.filter((r) => getDemandStatus(r) === status);
    }
    if (version) {
      records = records.filter((r) => demandMatchesVersionFilter(r, version, metaDict));
    }
    if (milestone) {
      const mLower = milestone.toLowerCase();
      records = records.filter((r) => getDemandMilestone(r).toLowerCase().includes(mLower));
    }
    if (priority) {
      records = records.filter((r) => getDemandPriority(r).toUpperCase() === priority);
    }
    if (parent) {
      if (["none", "root", "top"].includes(parent.toLowerCase())) {
        records = records.filter((r) => !getDemandParentId(r));
      } else {
        const parentRec = resolveRecordByIdOrPrefix(demandRecords, parent, "父需求", allRecords);
        records = records.filter((r) => getDemandParentId(r) === String(parentRec.id));
      }
    }
    if (subview === "active") {
      records = records.filter((r) => !isClosedStatus(getDemandStatus(r)));
    } else if (subview === "unscheduled") {
      records = records.filter((r) => !isClosedStatus(getDemandStatus(r)) && !getDemandVersion(r));
    } else if (subview !== "all") {
      throw makeError(`无效的 subview 值：${filters.subview}（可选 all | active | unscheduled）`, {
        status: 400,
        exitCode: 2,
        code: "INVALID_SUBVIEW",
      });
    }
    if (search) {
      records = records.filter((r) => {
        const f = r?.demand_fields || {};
        const haystack = [
          r?.id,
          r?.title,
          r?.tags,
          r?.special,
          r?.associated_party,
          f.system,
          f.status,
          f.priority,
          f.iteration_version,
          f.version_no,
          f.version,
          f.planned_version,
          f.system_module,
          f.module,
          f.requester,
          f.business_side,
          f.wecom_quarter,
          f.wecom_remark,
          f.remark,
          f.detail_spec,
          f.detail,
        ]
          .map((v) => String(v || ""))
          .join(" ")
          .toLowerCase();
        return haystack.includes(search);
      });
    }

    return { ok: true, data: records, total: records.length };
  }

  function getDemand(idOrPrefix) {
    const metaDict = loadMetaDict();
    const snapshot = readSnapshot();
    const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
    const demandRecords = allRecords.filter((r) => isDemandRecord(r, metaDict));
    const demand = resolveRecordByIdOrPrefix(demandRecords, idOrPrefix, "需求", allRecords);
    const demandId = String(demand.id);
    const parentId = getDemandParentId(demand);
    const parentRecord = parentId ? demandRecords.find((r) => String(r.id) === parentId) : null;
    const parent = parentRecord
      ? {
          id: String(parentRecord.id),
          title: clean(parentRecord.title),
          system: getDemandSystem(parentRecord, metaDict),
          status: getDemandStatus(parentRecord),
          priority: getDemandPriority(parentRecord),
        }
      : null;
    const children = demandRecords.filter((r) => getDemandParentId(r) === demandId);
    return { ok: true, data: demand, parent, children };
  }

  function validateParentLink(demandRecords, targetId, parentIdOrPrefix, allRecords = null) {
    const rawParent = clean(parentIdOrPrefix);
    if (!rawParent) return "";
    const parentRec = resolveRecordByIdOrPrefix(demandRecords, rawParent, "父需求", allRecords);
    const resolvedPid = String(parentRec.id);
    if (targetId && resolvedPid === String(targetId)) {
      throw makeError("需求不能将自身设为父需求", { status: 400, exitCode: 2, code: "SELF_PARENT" });
    }
    if (getDemandParentId(parentRec)) {
      throw makeError(`目标需求 ${resolvedPid} 本身已是子需求，需求父子层级仅支持 1 层`, {
        status: 400,
        exitCode: 2,
        code: "MAX_DEPTH_EXCEEDED",
      });
    }
    if (targetId && demandRecords.some((r) => getDemandParentId(r) === String(targetId))) {
      throw makeError(`需求 ${targetId} 已包含子需求，不能再挂载为其他需求的子需求（仅支持 1 层父子）`, {
        status: 400,
        exitCode: 2,
        code: "HAS_CHILDREN",
      });
    }
    return resolvedPid;
  }

  function buildNewDemandRecord(payload, { existingIds, demandRecords, allRecords, metaDict }) {
    const title = clean(payload.title);
    if (!title) {
      throw makeError("缺少需求标题（--title）", { status: 400, exitCode: 2, code: "MISSING_TITLE" });
    }
    const sys = resolveAllowedSystem(payload.system, metaDict);
    const status = clean(payload.status) || "规划中";
    const priority = clean(payload.priority) || "P1";
    const version = clean(payload.version || payload.iteration_version || payload.version_no);
    const milestone = clean(payload.milestone || payload.special);
    const quarter = clean(payload.quarter || payload.wecom_quarter);
    const modules = splitList(payload.modules ?? payload.module ?? payload.system_module);
    const modStr = modules.join(" / ");
    const requester = clean(payload.requester);
    const businessSide = splitList(payload.business_side ?? payload.businessSide).join("、");
    const acceptanceDate = validateIsoDateOrEmpty(payload.acceptance_date || payload.acceptanceDate, "验收时间");
    const plannedLaunchDate = validateIsoDateOrEmpty(
      payload.planned_launch_date || payload.plannedLaunchDate || payload.launchDate,
      "计划上线时间"
    );
    const remark = clean(payload.remark || payload.wecom_remark);
    const detail = clean(payload.detail || payload.detail_spec);
    const rawParent = clean(payload.parent_id ?? payload.parentId ?? payload.parent);
    const parentId = rawParent ? validateParentLink(demandRecords, null, rawParent, allRecords) : "";

    const stamp = localStamp();
    const firstLine = (detail.split(/\r?\n/)[0] || "").trim();
    const id = generateDemandId(existingIds);
    existingIds.add(id);

    return {
      id,
      title,
      pinyin: "",
      current_log: firstLine,
      logs: [],
      associated_party: businessSide,
      special: milestone,
      tags: sys,
      status,
      created_at: stamp.created_at,
      created_time: stamp.created_time,
      updated_at: stamp.created_at,
      attachments: [],
      demand_fields: {
        record_type: "需求",
        demand_type: "需求",
        system: sys,
        status,
        priority,
        iteration_version: version,
        version_no: version,
        system_module: modStr,
        module: modStr,
        requester,
        business_side: businessSide,
        wecom_quarter: quarter,
        acceptance_date: acceptanceDate,
        planned_launch_date: plannedLaunchDate,
        expected_launch_date: plannedLaunchDate,
        wecom_remark: remark,
        remark,
        detail_spec: detail,
        detail,
        parent_id: parentId,
      },
    };
  }

  function addDemand(payload = {}, options = {}) {
    const metaDict = loadMetaDict();
    const prepare = (snapshot) => {
      const records = Array.isArray(snapshot.records) ? snapshot.records : [];
      const demandRecords = records.filter((r) => isDemandRecord(r, metaDict));
      const existingIds = new Set(records.map((r) => String(r?.id || "")));
      const record = buildNewDemandRecord(payload, { existingIds, demandRecords, allRecords: records, metaDict });
      const nextVersions = syncVersionsForDemandLink(snapshot.versions, record.id, null, record, metaDict);
      return { record, nextRecords: [record, ...records], nextVersions };
    };

    // Always validate against read-only snapshot first so rejected writes never create/open a DB.
    const preSnap = readSnapshot();
    const prePrepared = prepare(preSnap);
    if (options.dryRun) {
      return { ok: true, dryRun: true, data: prePrepared.record };
    }

    return withWriteStore((store) => {
      const baseRevision = preSnap.revision;
      store.saveAll({
        records: prePrepared.nextRecords,
        specials: preSnap.specials,
        versions: prePrepared.nextVersions,
        baseRevision,
      });
      return { ok: true, data: prePrepared.record };
    });
  }

  function importDemands(items = [], options = {}) {
    const metaDict = loadMetaDict();
    const prepare = (snapshot) => {
      const records = Array.isArray(snapshot.records) ? snapshot.records : [];
      const demandRecords = records.filter((r) => isDemandRecord(r, metaDict));
      const existingIds = new Set(records.map((r) => String(r?.id || "")));
      const existingKeys = new Set(
        demandRecords.map((r) => `${getDemandSystem(r, metaDict)}::${clean(r.title).toLowerCase()}`)
      );

      const created = [];
      const skipped = [];
      let workingVersions = Array.isArray(snapshot.versions) ? snapshot.versions : [];

      for (const item of items) {
        const sys = resolveAllowedSystem(item.system, metaDict);
        const title = clean(item.title);
        if (!title) {
          throw makeError("导入数据中存在空标题需求", { status: 400, exitCode: 2, code: "MISSING_TITLE" });
        }
        const key = `${sys}::${title.toLowerCase()}`;
        if (existingKeys.has(key)) {
          skipped.push({ title, system: sys });
          continue;
        }
        existingKeys.add(key);
        const record = buildNewDemandRecord(
          { ...item, system: sys, title },
          { existingIds, demandRecords: [...created, ...demandRecords], allRecords: records, metaDict }
        );
        workingVersions = syncVersionsForDemandLink(workingVersions, record.id, null, record, metaDict);
        created.push(record);
      }

      return {
        created,
        skipped,
        nextRecords: [...created.slice().reverse(), ...records],
        nextVersions: workingVersions,
      };
    };

    const preSnap = readSnapshot();
    const prePrepared = prepare(preSnap);
    if (options.dryRun) {
      return {
        ok: true,
        dryRun: true,
        toCreateCount: prePrepared.created.length,
        skippedCount: prePrepared.skipped.length,
        toCreate: prePrepared.created,
        skipped: prePrepared.skipped,
      };
    }

    if (prePrepared.created.length === 0) {
      return {
        ok: true,
        createdCount: 0,
        skippedCount: prePrepared.skipped.length,
        created: [],
        skipped: prePrepared.skipped,
      };
    }

    return withWriteStore((store) => {
      store.saveAll({
        records: prePrepared.nextRecords,
        specials: preSnap.specials,
        versions: prePrepared.nextVersions,
        baseRevision: preSnap.revision,
      });
      return {
        ok: true,
        createdCount: prePrepared.created.length,
        skippedCount: prePrepared.skipped.length,
        created: prePrepared.created,
        skipped: prePrepared.skipped,
      };
    });
  }

  function editDemand(idOrPrefix, patch = {}, options = {}) {
    const metaDict = loadMetaDict();
    const prepare = (snapshot) => {
      const records = Array.isArray(snapshot.records) ? snapshot.records : [];
      const demandRecords = records.filter((r) => isDemandRecord(r, metaDict));
      const target = resolveRecordByIdOrPrefix(demandRecords, idOrPrefix, "需求", records);
      const targetId = String(target.id);
      const today = localStamp().created_at;

      const nextFields = { ...(target.demand_fields || {}) };
      const next = { ...target, demand_fields: nextFields, updated_at: today };

      if (patch.title !== undefined) {
        const t = clean(patch.title);
        if (!t) throw makeError("需求标题不能为空", { status: 400, exitCode: 2, code: "EMPTY_TITLE" });
        next.title = t;
      }
      if (patch.system !== undefined) {
        const s = resolveAllowedSystem(patch.system, metaDict);
        next.tags = s;
        nextFields.system = s;
      }
      if (patch.status !== undefined) {
        const s = clean(patch.status);
        next.status = s;
        nextFields.status = s;
      }
      if (patch.priority !== undefined) {
        nextFields.priority = clean(patch.priority);
      }
      if (patch.version !== undefined || patch.iteration_version !== undefined) {
        const v = clean(patch.version !== undefined ? patch.version : patch.iteration_version);
        nextFields.iteration_version = v;
        nextFields.version_no = v;
        if (nextFields.version !== undefined) nextFields.version = v;
        if (nextFields.planned_version !== undefined) nextFields.planned_version = v;
      }
      if (patch.milestone !== undefined || patch.special !== undefined) {
        const m = clean(patch.milestone !== undefined ? patch.milestone : patch.special);
        next.special = m;
      }
      if (patch.quarter !== undefined || patch.wecom_quarter !== undefined) {
        nextFields.wecom_quarter = clean(patch.quarter !== undefined ? patch.quarter : patch.wecom_quarter);
      }
      if (patch.modules !== undefined || patch.module !== undefined) {
        const rawMod = patch.modules !== undefined ? patch.modules : patch.module;
        const modStr = splitList(rawMod).join(" / ");
        nextFields.system_module = modStr;
        nextFields.module = modStr;
      }
      if (patch.requester !== undefined) {
        nextFields.requester = clean(patch.requester);
      }
      if (patch.business_side !== undefined || patch.businessSide !== undefined) {
        const rawBs = patch.business_side !== undefined ? patch.business_side : patch.businessSide;
        const bsStr = splitList(rawBs).join("、");
        nextFields.business_side = bsStr;
        next.associated_party = bsStr;
      }
      if (patch.acceptance_date !== undefined || patch.acceptanceDate !== undefined) {
        nextFields.acceptance_date = validateIsoDateOrEmpty(
          patch.acceptance_date !== undefined ? patch.acceptance_date : patch.acceptanceDate,
          "验收时间"
        );
      }
      if (
        patch.planned_launch_date !== undefined ||
        patch.plannedLaunchDate !== undefined ||
        patch.launchDate !== undefined
      ) {
        const ld = validateIsoDateOrEmpty(
          patch.planned_launch_date !== undefined
            ? patch.planned_launch_date
            : patch.plannedLaunchDate !== undefined
              ? patch.plannedLaunchDate
              : patch.launchDate,
          "计划上线时间"
        );
        nextFields.planned_launch_date = ld;
        nextFields.expected_launch_date = ld;
      }
      if (patch.remark !== undefined || patch.wecom_remark !== undefined) {
        const rm = clean(patch.remark !== undefined ? patch.remark : patch.wecom_remark);
        nextFields.wecom_remark = rm;
        nextFields.remark = rm;
      }
      if (patch.detail !== undefined || patch.detail_spec !== undefined) {
        const dt = clean(patch.detail !== undefined ? patch.detail : patch.detail_spec);
        nextFields.detail_spec = dt;
        nextFields.detail = dt;
        if (dt) next.current_log = (dt.split(/\r?\n/)[0] || "").trim();
      }
      if (patch.parent_id !== undefined || patch.parentId !== undefined || patch.parent !== undefined) {
        const rawParent =
          patch.parent_id !== undefined
            ? patch.parent_id
            : patch.parentId !== undefined
              ? patch.parentId
              : patch.parent;
        nextFields.parent_id = validateParentLink(demandRecords, targetId, rawParent, records);
      }

      const nextRecords = records.map((r) => (String(r.id) === targetId ? next : r));
      const nextVersions = syncVersionsForDemandLink(snapshot.versions, targetId, target, next, metaDict);
      return { next, nextRecords, nextVersions };
    };

    const preSnap = readSnapshot();
    const prePrepared = prepare(preSnap);
    if (options.dryRun) {
      return { ok: true, dryRun: true, data: prePrepared.next };
    }

    return withWriteStore((store) => {
      store.saveAll({
        records: prePrepared.nextRecords,
        specials: preSnap.specials,
        versions: prePrepared.nextVersions,
        baseRevision: preSnap.revision,
      });
      return { ok: true, data: prePrepared.next };
    });
  }

  function linkDemandParent(idOrPrefix, parentIdOrEmpty, options = {}) {
    return editDemand(idOrPrefix, { parent_id: clean(parentIdOrEmpty) }, options);
  }

  function removeDemand(idOrPrefix, options = {}) {
    const metaDict = loadMetaDict();
    const prepare = (snapshot) => {
      const records = Array.isArray(snapshot.records) ? snapshot.records : [];
      const demandRecords = records.filter((r) => isDemandRecord(r, metaDict));
      const target = resolveRecordByIdOrPrefix(demandRecords, idOrPrefix, "需求", records);
      const targetId = String(target.id);
      const today = localStamp().created_at;

      const clearedChildren = [];
      const nextRecords = records
        .filter((r) => String(r.id) !== targetId)
        .map((r) => {
          if (!isDemandRecord(r, metaDict) || getDemandParentId(r) !== targetId) return r;
          clearedChildren.push(String(r.id));
          return {
            ...r,
            updated_at: today,
            demand_fields: {
              ...(r.demand_fields || {}),
              parent_id: "",
            },
          };
        });
      const nextVersions = syncVersionsForDemandLink(snapshot.versions, targetId, target, null, metaDict);
      return { target, targetId, clearedChildren, nextRecords, nextVersions };
    };

    const preSnap = readSnapshot();
    const prePrepared = prepare(preSnap);
    if (options.dryRun) {
      return {
        ok: true,
        dryRun: true,
        removed: prePrepared.target,
        clearedChildIds: prePrepared.clearedChildren,
      };
    }

    return withWriteStore((store) => {
      store.saveAll({
        records: prePrepared.nextRecords,
        specials: preSnap.specials,
        versions: prePrepared.nextVersions,
        deletedKeys: {
          records: [prePrepared.targetId],
        },
        baseRevision: preSnap.revision,
      });
      return {
        ok: true,
        removed: prePrepared.target,
        clearedChildIds: prePrepared.clearedChildren,
      };
    });
  }

  return {
    listDemands,
    getDemand,
    addDemand,
    importDemands,
    editDemand,
    removeDemand,
    linkDemandParent,
  };
}

module.exports = {
  LEGACY_DEMAND_SYSTEMS,
  NON_DEMAND_CATEGORIES,
  createDemandService,
  localStamp,
  normalizeSystemCategory,
  isDemandSystem,
  isDemandRecord,
  resolveAllowedSystem,
  getDemandSystem,
  getDemandStatus,
  getDemandVersion,
  getDemandVersionFields,
  getDemandMilestone,
  getDemandPriority,
  getDemandParentId,
  isClosedStatus,
  isCanceledStatus,
  normalizedVersionKey,
  extractCandidateVersionKeys,
  demandMatchesVersionRecord,
  demandMatchesVersionFilter,
  validateIsoDateOrEmpty,
};
