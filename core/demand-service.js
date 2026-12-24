"use strict";

const crypto = require("node:crypto");
const { openCoreStudioDatabase } = require("./database.js");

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

function getDemandSystem(record) {
  return clean(record?.demand_fields?.system || record?.tags);
}

function getDemandStatus(record) {
  return clean(record?.demand_fields?.status || record?.status);
}

function getDemandVersion(record) {
  const f = record?.demand_fields || {};
  return clean(f.iteration_version || f.version_no || f.version);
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
  return ["已上线", "已完成", "已取消"].includes(clean(status));
}

function resolveRecordByIdOrPrefix(records, idOrPrefix, label = "需求") {
  const query = clean(idOrPrefix);
  if (!query) {
    throw makeError(`缺少${label} ID`, { status: 400, exitCode: 2, code: "MISSING_ID" });
  }
  const exact = records.find((r) => String(r?.id) === query);
  if (exact) return exact;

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

function createDemandService(dataDirOrOptions) {
  const isObj = dataDirOrOptions && typeof dataDirOrOptions === "object";
  const dataDir = isObj ? dataDirOrOptions.dataDir : dataDirOrOptions;
  const externalStore = isObj ? dataDirOrOptions.store : null;

  function withStore(fn) {
    if (externalStore) return fn(externalStore);
    const store = openCoreStudioDatabase(dataDir);
    try {
      return fn(store);
    } finally {
      store.close();
    }
  }

  function listDemands(filters = {}) {
    return withStore((store) => {
      const snapshot = store.loadAll();
      let records = Array.isArray(snapshot.records) ? snapshot.records : [];

      const system = clean(filters.system);
      const status = clean(filters.status);
      const version = clean(filters.version);
      const milestone = clean(filters.milestone);
      const priority = clean(filters.priority).toUpperCase();
      const parent = clean(filters.parent);
      const search = clean(filters.search).toLowerCase();
      const subview = clean(filters.subview || "all").toLowerCase();

      if (system) {
        records = records.filter((r) => getDemandSystem(r) === system);
      }
      if (status) {
        records = records.filter((r) => getDemandStatus(r) === status);
      }
      if (version) {
        const vLower = version.toLowerCase();
        records = records.filter((r) => getDemandVersion(r).toLowerCase().includes(vLower));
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
          const parentRec = resolveRecordByIdOrPrefix(snapshot.records, parent, "父需求");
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
    });
  }

  function getDemand(idOrPrefix) {
    return withStore((store) => {
      const snapshot = store.loadAll();
      const records = Array.isArray(snapshot.records) ? snapshot.records : [];
      const demand = resolveRecordByIdOrPrefix(records, idOrPrefix, "需求");
      const demandId = String(demand.id);
      const parentId = getDemandParentId(demand);
      const parentRecord = parentId ? records.find((r) => String(r.id) === parentId) : null;
      const parent = parentRecord
        ? {
            id: String(parentRecord.id),
            title: clean(parentRecord.title),
            system: getDemandSystem(parentRecord),
            status: getDemandStatus(parentRecord),
            priority: getDemandPriority(parentRecord),
          }
        : null;
      const children = records.filter((r) => getDemandParentId(r) === demandId);
      return { ok: true, data: demand, parent, children };
    });
  }

  function validateParentLink(records, targetId, parentIdOrPrefix) {
    const rawParent = clean(parentIdOrPrefix);
    if (!rawParent) return "";
    const parentRec = resolveRecordByIdOrPrefix(records, rawParent, "父需求");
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
    if (targetId && records.some((r) => getDemandParentId(r) === String(targetId))) {
      throw makeError(`需求 ${targetId} 已包含子需求，不能再挂载为其他需求的子需求（仅支持 1 层父子）`, {
        status: 400,
        exitCode: 2,
        code: "HAS_CHILDREN",
      });
    }
    return resolvedPid;
  }

  function addDemand(payload = {}, options = {}) {
    const title = clean(payload.title);
    if (!title) {
      throw makeError("缺少需求标题（--title）", { status: 400, exitCode: 2, code: "MISSING_TITLE" });
    }
    return withStore((store) => {
      const snapshot = store.loadAll();
      const records = Array.isArray(snapshot.records) ? snapshot.records : [];
      const existingIds = new Set(records.map((r) => String(r?.id || "")));
      const stamp = localStamp();
      const sys = clean(payload.system) || "业务中台";
      const status = clean(payload.status) || "规划中";
      const priority = clean(payload.priority) || "P1";
      const version = clean(payload.version || payload.iteration_version || payload.version_no);
      const milestone = clean(payload.milestone || payload.special);
      const quarter = clean(payload.quarter || payload.wecom_quarter);
      const modules = splitList(payload.modules ?? payload.module ?? payload.system_module);
      const modStr = modules.join(" / ");
      const requester = clean(payload.requester);
      const businessSide = splitList(payload.business_side ?? payload.businessSide).join("、");
      const acceptanceDate = clean(payload.acceptance_date || payload.acceptanceDate);
      const plannedLaunchDate = clean(payload.planned_launch_date || payload.plannedLaunchDate || payload.launchDate);
      const remark = clean(payload.remark || payload.wecom_remark);
      const detail = clean(payload.detail || payload.detail_spec);
      const rawParent = clean(payload.parent_id ?? payload.parentId ?? payload.parent);
      const parentId = rawParent ? validateParentLink(records, null, rawParent) : "";

      const firstLine = (detail.split(/\r?\n/)[0] || "").trim();
      const record = {
        id: generateDemandId(existingIds),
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

      if (options.dryRun) {
        return { ok: true, dryRun: true, data: record };
      }

      store.saveAll({
        records: [record, ...records],
        specials: snapshot.specials,
        versions: snapshot.versions,
      });
      return { ok: true, data: record };
    });
  }

  function editDemand(idOrPrefix, patch = {}, options = {}) {
    return withStore((store) => {
      const snapshot = store.loadAll();
      const records = Array.isArray(snapshot.records) ? snapshot.records : [];
      const target = resolveRecordByIdOrPrefix(records, idOrPrefix, "需求");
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
        const s = clean(patch.system);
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
        nextFields.acceptance_date = clean(
          patch.acceptance_date !== undefined ? patch.acceptance_date : patch.acceptanceDate
        );
      }
      if (
        patch.planned_launch_date !== undefined ||
        patch.plannedLaunchDate !== undefined ||
        patch.launchDate !== undefined
      ) {
        const ld = clean(
          patch.planned_launch_date !== undefined
            ? patch.planned_launch_date
            : patch.plannedLaunchDate !== undefined
              ? patch.plannedLaunchDate
              : patch.launchDate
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
        nextFields.parent_id = validateParentLink(records, targetId, rawParent);
      }

      if (options.dryRun) {
        return { ok: true, dryRun: true, data: next };
      }

      const nextRecords = records.map((r) => (String(r.id) === targetId ? next : r));
      store.saveAll({
        records: nextRecords,
        specials: snapshot.specials,
        versions: snapshot.versions,
      });
      return { ok: true, data: next };
    });
  }

  function linkDemandParent(idOrPrefix, parentIdOrEmpty, options = {}) {
    return editDemand(idOrPrefix, { parent_id: clean(parentIdOrEmpty) }, options);
  }

  function removeDemand(idOrPrefix, options = {}) {
    return withStore((store) => {
      const snapshot = store.loadAll();
      const records = Array.isArray(snapshot.records) ? snapshot.records : [];
      const target = resolveRecordByIdOrPrefix(records, idOrPrefix, "需求");
      const targetId = String(target.id);
      const today = localStamp().created_at;

      const clearedChildren = [];
      const nextRecords = records
        .filter((r) => String(r.id) !== targetId)
        .map((r) => {
          if (getDemandParentId(r) !== targetId) return r;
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

      if (options.dryRun) {
        return {
          ok: true,
          dryRun: true,
          removed: target,
          clearedChildIds: clearedChildren,
        };
      }

      store.saveAll({
        records: nextRecords,
        specials: snapshot.specials,
        versions: snapshot.versions,
        deletedKeys: {
          records: [targetId],
        },
      });
      return {
        ok: true,
        removed: target,
        clearedChildIds: clearedChildren,
      };
    });
  }

  return {
    listDemands,
    getDemand,
    addDemand,
    editDemand,
    removeDemand,
    linkDemandParent,
  };
}

module.exports = {
  createDemandService,
  localStamp,
  getDemandSystem,
  getDemandStatus,
  getDemandVersion,
  getDemandMilestone,
  getDemandPriority,
  getDemandParentId,
};
