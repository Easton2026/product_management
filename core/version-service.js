"use strict";

const crypto = require("node:crypto");
const { openCoreStudioDatabase, readCoreStudioSnapshot } = require("./database.js");
const { createMetaDictStore } = require("./meta-dict.js");
const { normalizeVersionBody, cleanDemandDetail } = require("./release-summary.js");
const {
  normalizeSystemCategory,
  isDemandRecord,
  resolveAllowedSystem,
  getDemandSystem,
  getDemandStatus,
  isCanceledStatus,
  normalizedVersionKey,
  demandMatchesVersionRecord,
  validateIsoDateOrEmpty,
} = require("./demand-service.js");

function clean(value) {
  return String(value ?? "").trim();
}

function todayIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function makeError(message, { status = 400, exitCode = 2, code = "INVALID_ARGUMENT", details } = {}) {
  const err = new Error(message);
  err.status = status;
  err.exitCode = exitCode;
  err.code = code;
  if (details !== undefined) err.details = details;
  return err;
}

function extractIsoDate(raw) {
  const s = clean(raw).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return "";
  const dt = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== s) return "";
  return s;
}

function findLinkedDemands(versionRecord, allRecords, metaDict) {
  return (Array.isArray(allRecords) ? allRecords : []).filter(
    (r) => r && r.id && demandMatchesVersionRecord(r, versionRecord, metaDict)
  );
}

function computeVersionDates(versionRecord, linkedDemands) {
  const f = versionRecord?.fields || {};
  const rawDispatch = extractIsoDate(f.dispatch_date || f.review_time);
  const rawDev = extractIsoDate(f.dev_date || f.dev_start_time);
  const rawSit = extractIsoDate(f.sit_date || f.sit_test_time);
  const rawUat = extractIsoDate(f.acceptance_date || f.dev_test_time || f.acceptance_time);
  const rawLaunch = extractIsoDate(
    f.planned_launch_time ||
      versionRecord?.planned_launch_time ||
      f.actual_launch_time ||
      versionRecord?.actual_launch_time ||
      f.target_date
  );

  const dispatchManual = Boolean(f.dispatch_manual);
  const devManual = Boolean(f.dev_manual);
  const sitManual = Boolean(f.sit_manual);
  const uatManual = Boolean(f.uat_manual);
  const launchManual = Boolean(f.launch_manual);

  // Canceled/voided demands remain visible in linkedDemands, but are excluded from auto date derivation.
  const activeDemands = (Array.isArray(linkedDemands) ? linkedDemands : []).filter(
    (d) => !isCanceledStatus(getDemandStatus(d))
  );

  const maxDate = (extractor) => {
    const dates = activeDemands.map(extractor).filter(Boolean).sort();
    return dates.length ? dates[dates.length - 1] : "";
  };

  const derivedDispatch = maxDate((d) => extractIsoDate(d?.demand_fields?.dispatch_date));
  const derivedDev = maxDate((d) => extractIsoDate(d?.demand_fields?.dev_date));
  const derivedSit = maxDate((d) => extractIsoDate(d?.demand_fields?.sit_date));
  const derivedUat = maxDate((d) => extractIsoDate(d?.demand_fields?.acceptance_date));
  const derivedLaunch = maxDate((d) =>
    extractIsoDate(d?.demand_fields?.planned_launch_date || d?.demand_fields?.expected_launch_date)
  );

  return {
    dispatchDate: dispatchManual ? rawDispatch : derivedDispatch || rawDispatch,
    devDate: devManual ? rawDev : derivedDev || rawDev,
    sitDate: sitManual ? rawSit : derivedSit || rawSit,
    uatDate: uatManual ? rawUat : derivedUat || rawUat,
    launchDate: launchManual ? rawLaunch : derivedLaunch || rawLaunch,
    dispatchManual,
    devManual,
    sitManual,
    uatManual,
    launchManual,
  };
}

function enrichVersion(versionRecord, allRecords, metaDict) {
  const linkedDemands = findLinkedDemands(versionRecord, allRecords, metaDict);
  const dates = computeVersionDates(versionRecord, linkedDemands);
  return {
    ...versionRecord,
    version_no: clean(versionRecord?.version_no || versionRecord?.fields?.version_no),
    linkedDemandCount: linkedDemands.length,
    effectiveDispatchDate: dates.dispatchDate,
    effectiveDevDate: dates.devDate,
    effectiveSitDate: dates.sitDate,
    effectiveUatDate: dates.uatDate,
    effectiveLaunchDate: dates.launchDate,
    dispatchManual: dates.dispatchManual,
    devManual: dates.devManual,
    sitManual: dates.sitManual,
    uatManual: dates.uatManual,
    launchManual: dates.launchManual,
  };
}

function resolveVersionByIdOrPrefix(versions, idOrPrefix, metaDict) {
  const query = clean(idOrPrefix);
  if (!query) {
    throw makeError("缺少版本 ID 或版本号", { status: 400, exitCode: 2, code: "MISSING_ID" });
  }
  const exactId = versions.find((v) => String(v?.id) === query);
  if (exactId) return exactId;

  const queryLower = query.toLowerCase();
  const queryNorm = normalizeVersionBody(query, "").toUpperCase();

  const exactNo = versions.filter((v) => {
    const rawNo = clean(v?.version_no || v?.fields?.version_no);
    if (!rawNo) return false;
    if (rawNo.toLowerCase() === queryLower) return true;
    const vSys = normalizeSystemCategory(v?.system, metaDict);
    const vNorm = normalizeVersionBody(rawNo, vSys).toUpperCase();
    return Boolean(queryNorm && vNorm === queryNorm);
  });
  if (exactNo.length === 1) return exactNo[0];
  if (exactNo.length > 1) {
    throw makeError(
      `版本号 "${query}" 匹配到 ${exactNo.length} 条记录，请改用版本 ID：${exactNo.map((v) => v.id).join(", ")}`,
      {
        status: 409,
        exitCode: 3,
        code: "AMBIGUOUS_PREFIX",
        details: exactNo.map((v) => ({ id: v.id, version_no: v.version_no, system: v.system })),
      }
    );
  }

  const prefixMatches = versions.filter((v) => String(v?.id || "").startsWith(query));
  if (prefixMatches.length === 1) return prefixMatches[0];
  if (prefixMatches.length > 1) {
    throw makeError(
      `版本 ID 前缀 "${query}" 匹配到 ${prefixMatches.length} 条记录，请提供更长的前缀：${prefixMatches
        .slice(0, 5)
        .map((v) => v.id)
        .join(", ")}`,
      {
        status: 409,
        exitCode: 3,
        code: "AMBIGUOUS_PREFIX",
        details: prefixMatches.map((v) => ({ id: v.id, version_no: v.version_no })),
      }
    );
  }

  throw makeError(`未找到版本：${query}`, { status: 404, exitCode: 3, code: "NOT_FOUND" });
}

function generateVersionId(existingIds) {
  let id = `ver-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`;
  while (existingIds.has(id)) {
    id = `ver-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
  }
  return id;
}

const DEMAND_VERSION_FIELD_KEYS = ["iteration_version", "version_no", "version", "planned_version"];

function replaceOrClearDemandVersionFields(record, matchKeys, replacementValue, metaDict) {
  const f = record?.demand_fields;
  if (!f || typeof f !== "object") return record;
  const sys = getDemandSystem(record, metaDict);
  const nextFields = { ...f };
  let changed = false;

  for (const key of DEMAND_VERSION_FIELD_KEYS) {
    const raw = clean(nextFields[key]);
    if (!raw) continue;
    const directKey = normalizedVersionKey(raw, sys, metaDict);
    if (directKey && matchKeys.has(directKey)) {
      nextFields[key] = replacementValue;
      changed = true;
      continue;
    }
    // Support composite values like "V2.1 / V2.10": replace/remove only matching tokens.
    if (/[/,，、;；]/.test(raw)) {
      const parts = raw.split(/[/,，、;；]+/).map((p) => p.trim()).filter(Boolean);
      let partMatched = false;
      const nextParts = [];
      for (const part of parts) {
        const partKey = normalizedVersionKey(part, sys, metaDict);
        if (partKey && matchKeys.has(partKey)) {
          partMatched = true;
          if (replacementValue) nextParts.push(replacementValue);
        } else {
          nextParts.push(part);
        }
      }
      if (partMatched) {
        nextFields[key] = Array.from(new Set(nextParts)).join(" / ");
        changed = true;
      }
    }
  }
  if (!changed) return record;
  return {
    ...record,
    updated_at: todayIso(),
    demand_fields: nextFields,
  };
}

function collectOtherVersionKeysForDemand(record, otherVersions, metaDict) {
  const keys = new Set();
  const rId = String(record?.id || "");
  const rSys = getDemandSystem(record, metaDict);
  for (const v of Array.isArray(otherVersions) ? otherVersions : []) {
    if (!v) continue;
    const vLinked = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(String) : [];
    const explicitlyLinked = vLinked.includes(rId);
    const vSys = normalizeSystemCategory(v.system, metaDict);
    const matched = explicitlyLinked || ((!vSys || rSys === vSys) && demandMatchesVersionRecord(record, v, metaDict));
    if (!matched) continue;
    const vNo = clean(v.version_no || v.fields?.version_no);
    const k = normalizedVersionKey(vNo, vSys || rSys, metaDict);
    if (k) keys.add(k);
  }
  return keys;
}

function assignDemandToVersion(record, versionNo, oldMatchKeys, metaDict, { alreadyInTarget = false, targetKey = "" } = {}) {
  const f = { ...(record?.demand_fields || {}) };
  const sys = getDemandSystem(record, metaDict);
  const replaceKeys = new Set(Array.from(oldMatchKeys || []).filter(Boolean));
  const resolvedTargetKey = targetKey || normalizedVersionKey(versionNo, sys, metaDict);
  let changed = false;

  // 1) Replace ONLY tokens that match replaced/old version keys across all 4 version fields (never touch unrelated values like V8.0 / V9.0).
  if (replaceKeys.size > 0) {
    const replacedRec = replaceOrClearDemandVersionFields(record, replaceKeys, versionNo, metaDict);
    if (replacedRec !== record) {
      Object.assign(f, replacedRec.demand_fields);
      changed = true;
    }
  }

  // 2) For primary fields (iteration_version / version_no):
  //    - If empty, populate with versionNo (unless alreadyInTarget and another primary field already holds targetKey? No, keeping empty primary filled only when moving/attaching or when no field holds targetKey).
  //    - If newly attaching (!alreadyInTarget), update iteration_version / version_no when empty or when no field yet points to targetKey.
  const hasTargetToken =
    resolvedTargetKey &&
    DEMAND_VERSION_FIELD_KEYS.some((k) => {
      const raw = clean(f[k]);
      if (!raw) return false;
      if (normalizedVersionKey(raw, sys, metaDict) === resolvedTargetKey) return true;
      return raw
        .split(/[/,，、;；]+/)
        .some((part) => normalizedVersionKey(part, sys, metaDict) === resolvedTargetKey);
    });

  if (!alreadyInTarget) {
    if (!clean(f.iteration_version)) {
      f.iteration_version = versionNo;
      changed = true;
    } else if (!hasTargetToken && !replaceKeys.size) {
      f.iteration_version = versionNo;
      changed = true;
    }
    if (!clean(f.version_no)) {
      f.version_no = versionNo;
      changed = true;
    } else if (!hasTargetToken && !replaceKeys.size) {
      f.version_no = versionNo;
      changed = true;
    }
  } else if (!hasTargetToken) {
    if (!clean(f.iteration_version)) {
      f.iteration_version = versionNo;
      changed = true;
    }
    if (!clean(f.version_no)) {
      f.version_no = versionNo;
      changed = true;
    }
  }

  if (!changed) return record;
  return {
    ...record,
    updated_at: todayIso(),
    demand_fields: f,
  };
}

function validateLinkedDemandIds(allRecords, ids, metaDict) {
  const demandIds = new Set(
    (Array.isArray(allRecords) ? allRecords : [])
      .filter((r) => isDemandRecord(r, metaDict))
      .map((r) => String(r.id))
  );
  const missing = ids.filter((id) => !demandIds.has(String(id)));
  if (missing.length) {
    throw makeError(`未找到要关联的需求 ID：${missing.join(", ")}`, {
      status: 404,
      exitCode: 3,
      code: "NOT_FOUND",
      details: missing,
    });
  }
}

function createVersionService(dataDirOrOptions) {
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

  function listVersions(filters = {}) {
    const metaDict = loadMetaDict();
    const snapshot = readSnapshot();
    const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
    let versions = (Array.isArray(snapshot.versions) ? snapshot.versions : []).map((v) =>
      enrichVersion(v, allRecords, metaDict)
    );

    const systemRaw = clean(filters.system);
    const status = clean(filters.status);
    const search = clean(filters.search).toLowerCase();

    if (systemRaw) {
      const targetSys = normalizeSystemCategory(systemRaw, metaDict);
      versions = versions.filter((v) => normalizeSystemCategory(v.system, metaDict) === targetSys);
    }
    if (status) {
      versions = versions.filter((v) => clean(v.status || v.fields?.status) === status);
    }
    if (search) {
      versions = versions.filter((v) => {
        const hay = [v.id, v.version_no, v.system, v.status, v.fields?.summary]
          .map((x) => String(x || ""))
          .join(" ")
          .toLowerCase();
        return hay.includes(search);
      });
    }

    return { ok: true, data: versions, total: versions.length };
  }

  function getVersion(idOrPrefix) {
    const metaDict = loadMetaDict();
    const snapshot = readSnapshot();
    const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
    const versions = Array.isArray(snapshot.versions) ? snapshot.versions : [];
    const target = resolveVersionByIdOrPrefix(versions, idOrPrefix, metaDict);
    const linkedDemands = findLinkedDemands(target, allRecords, metaDict);
    const enriched = enrichVersion(target, allRecords, metaDict);
    return {
      ok: true,
      data: enriched,
      linkedDemands: linkedDemands.map((d) => {
        const f = d.demand_fields || {};
        return {
          id: String(d.id),
          title: clean(d.title),
          detail: cleanDemandDetail(f.detail_spec || f.detail || f.description || d.current_log || ""),
          system: getDemandSystem(d, metaDict),
          status: getDemandStatus(d),
          priority: clean(f.priority),
          acceptance_date: clean(f.acceptance_date),
          planned_launch_date: clean(f.planned_launch_date || f.expected_launch_date),
        };
      }),
    };
  }

  function addVersion(payload = {}, options = {}) {
    const metaDict = loadMetaDict();
    const versionNo = clean(payload.version_no || payload.versionNo);
    if (!versionNo) {
      throw makeError("缺少版本号（--version-no）", { status: 400, exitCode: 2, code: "MISSING_VERSION_NO" });
    }
    const system = resolveAllowedSystem(payload.system, metaDict, "智链平台");
    const status = clean(payload.status) || "规划中";
    const dispatchDate = validateIsoDateOrEmpty(payload.dispatchDate || payload.dispatch_date || payload.reviewDate, "派单/评审时间");
    const devDate = validateIsoDateOrEmpty(payload.devDate || payload.dev_date, "开发开始时间");
    const sitDate = validateIsoDateOrEmpty(payload.sitDate || payload.sit_date, "SIT 测试时间");
    const uatDate = validateIsoDateOrEmpty(payload.uatDate || payload.acceptanceDate || payload.acceptance_date, "UAT 验收时间");
    const launchDate = validateIsoDateOrEmpty(payload.launchDate || payload.planned_launch_time || payload.launch_date, "计划发版时间");
    const summary = clean(payload.summary || payload.note);
    const linkedDemandIds = Array.isArray(payload.linkedDemandIds || payload.linked_demand_ids)
      ? Array.from(new Set((payload.linkedDemandIds || payload.linked_demand_ids).map((x) => clean(x)).filter(Boolean)))
      : [];

    const uatManual =
      payload.uatManual !== undefined
        ? Boolean(payload.uatManual)
        : payload.uat_manual !== undefined
          ? Boolean(payload.uat_manual)
          : Boolean(uatDate);
    const launchManual =
      payload.launchManual !== undefined
        ? Boolean(payload.launchManual)
        : payload.launch_manual !== undefined
          ? Boolean(payload.launch_manual)
          : Boolean(launchDate);

    const prepare = (snapshot) => {
      const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
      const versions = Array.isArray(snapshot.versions) ? snapshot.versions : [];
      if (linkedDemandIds.length) {
        validateLinkedDemandIds(allRecords, linkedDemandIds, metaDict);
      }
      const existingIds = new Set(versions.map((v) => String(v?.id || "")));
      const today = todayIso();

      const record = {
        id: generateVersionId(existingIds),
        version_no: versionNo,
        system,
        status,
        planned_launch_time: launchDate,
        actual_launch_time: launchDate,
        linked_demand_ids: linkedDemandIds,
        created_at: today,
        updated_at: today,
        attachments: [],
        fields: {
          version_no: versionNo,
          status,
          planned_launch_time: launchDate,
          actual_launch_time: launchDate,
          acceptance_date: uatDate,
          dev_test_time: uatDate,
          dispatch_date: dispatchDate,
          review_time: dispatchDate,
          dev_date: devDate,
          dev_start_time: devDate,
          sit_date: sitDate,
          sit_test_time: sitDate,
          dispatch_manual: Boolean(payload.dispatchManual ?? payload.dispatch_manual ?? Boolean(dispatchDate)),
          dev_manual: Boolean(payload.devManual ?? payload.dev_manual ?? Boolean(devDate)),
          sit_manual: Boolean(payload.sitManual ?? payload.sit_manual ?? Boolean(sitDate)),
          uat_manual: uatManual,
          launch_manual: launchManual,
          summary,
        },
      };

      const linkedSet = new Set(linkedDemandIds);
      const newVerKey = normalizedVersionKey(versionNo, system, metaDict);
      const nextRecords = linkedDemandIds.length
        ? allRecords.map((r) => {
            if (!linkedSet.has(String(r.id))) return r;
            const prevKeys = collectOtherVersionKeysForDemand(r, versions, metaDict);
            return assignDemandToVersion(r, versionNo, prevKeys, metaDict, {
              alreadyInTarget: false,
              targetKey: newVerKey,
            });
          })
        : allRecords;
      const cleanedOldVersions = linkedDemandIds.length
        ? versions.map((v) => {
            const vLinked = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(String) : [];
            const filtered = vLinked.filter((id) => !linkedSet.has(id));
            return filtered.length === vLinked.length ? v : { ...v, linked_demand_ids: filtered };
          })
        : versions;

      return { record, nextRecords, nextVersions: [record, ...cleanedOldVersions] };
    };

    const preSnap = readSnapshot();
    const prePrepared = prepare(preSnap);
    if (options.dryRun) {
      return { ok: true, dryRun: true, data: enrichVersion(prePrepared.record, prePrepared.nextRecords, metaDict) };
    }

    return withWriteStore((store) => {
      store.saveAll({
        records: prePrepared.nextRecords,
        specials: preSnap.specials,
        versions: prePrepared.nextVersions,
        baseRevision: preSnap.revision,
      });
      return { ok: true, data: enrichVersion(prePrepared.record, prePrepared.nextRecords, metaDict) };
    });
  }

  function editVersion(idOrPrefix, patch = {}, options = {}) {
    const metaDict = loadMetaDict();
    // Validate dates & system upfront before dry-run / write
    if (patch.version_no !== undefined || patch.versionNo !== undefined) {
      const vNo = clean(patch.version_no !== undefined ? patch.version_no : patch.versionNo);
      if (!vNo) throw makeError("版本号不能为空", { status: 400, exitCode: 2, code: "EMPTY_VERSION_NO" });
    }
    if (patch.system !== undefined) {
      resolveAllowedSystem(patch.system, metaDict);
    }
    if (patch.dispatchDate !== undefined || patch.dispatch_date !== undefined) {
      validateIsoDateOrEmpty(patch.dispatchDate !== undefined ? patch.dispatchDate : patch.dispatch_date, "派单/评审时间");
    }
    if (patch.devDate !== undefined || patch.dev_date !== undefined) {
      validateIsoDateOrEmpty(patch.devDate !== undefined ? patch.devDate : patch.dev_date, "开发开始时间");
    }
    if (patch.sitDate !== undefined || patch.sit_date !== undefined) {
      validateIsoDateOrEmpty(patch.sitDate !== undefined ? patch.sitDate : patch.sit_date, "SIT 测试时间");
    }
    if (patch.uatDate !== undefined || patch.acceptanceDate !== undefined || patch.acceptance_date !== undefined) {
      validateIsoDateOrEmpty(
        patch.uatDate !== undefined ? patch.uatDate : patch.acceptanceDate !== undefined ? patch.acceptanceDate : patch.acceptance_date,
        "UAT 验收时间"
      );
    }
    if (patch.launchDate !== undefined || patch.planned_launch_time !== undefined || patch.launch_date !== undefined) {
      validateIsoDateOrEmpty(
        patch.launchDate !== undefined ? patch.launchDate : patch.planned_launch_time !== undefined ? patch.planned_launch_time : patch.launch_date,
        "计划发版时间"
      );
    }

    const prepare = (snapshot) => {
      const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
      const versions = Array.isArray(snapshot.versions) ? snapshot.versions : [];
      const target = resolveVersionByIdOrPrefix(versions, idOrPrefix, metaDict);
      const targetId = String(target.id);
      const today = todayIso();

      const oldVersionNo = clean(target.version_no || target.fields?.version_no);
      const oldSystem = normalizeSystemCategory(target.system, metaDict);
      const oldKey = normalizedVersionKey(oldVersionNo, oldSystem, metaDict);
      const prevLinkedDemands = findLinkedDemands(target, allRecords, metaDict);
      const prevExplicitIds = new Set(
        Array.isArray(target.linked_demand_ids) ? target.linked_demand_ids.map(String) : []
      );
      const prevMatchedIds = new Set(prevLinkedDemands.map((d) => String(d.id)));

      const nextFields = { ...(target.fields || {}) };
      const next = { ...target, fields: nextFields, updated_at: today };

      if (patch.version_no !== undefined || patch.versionNo !== undefined) {
        const vNo = clean(patch.version_no !== undefined ? patch.version_no : patch.versionNo);
        next.version_no = vNo;
        nextFields.version_no = vNo;
      }
      if (patch.system !== undefined) {
        next.system = resolveAllowedSystem(patch.system, metaDict);
      }
      if (patch.status !== undefined) {
        const st = clean(patch.status);
        next.status = st;
        nextFields.status = st;
      }
      if (patch.dispatchDate !== undefined || patch.dispatch_date !== undefined) {
        const d = clean(patch.dispatchDate !== undefined ? patch.dispatchDate : patch.dispatch_date);
        nextFields.dispatch_date = d;
        nextFields.review_time = d;
        if (patch.dispatchManual === undefined && patch.dispatch_manual === undefined) {
          nextFields.dispatch_manual = Boolean(d);
        }
      }
      if (patch.devDate !== undefined || patch.dev_date !== undefined) {
        const d = clean(patch.devDate !== undefined ? patch.devDate : patch.dev_date);
        nextFields.dev_date = d;
        nextFields.dev_start_time = d;
        if (patch.devManual === undefined && patch.dev_manual === undefined) {
          nextFields.dev_manual = Boolean(d);
        }
      }
      if (patch.sitDate !== undefined || patch.sit_date !== undefined) {
        const d = clean(patch.sitDate !== undefined ? patch.sitDate : patch.sit_date);
        nextFields.sit_date = d;
        nextFields.sit_test_time = d;
        if (patch.sitManual === undefined && patch.sit_manual === undefined) {
          nextFields.sit_manual = Boolean(d);
        }
      }
      if (patch.uatDate !== undefined || patch.acceptanceDate !== undefined || patch.acceptance_date !== undefined) {
        const d = clean(
          patch.uatDate !== undefined
            ? patch.uatDate
            : patch.acceptanceDate !== undefined
              ? patch.acceptanceDate
              : patch.acceptance_date
        );
        nextFields.acceptance_date = d;
        nextFields.dev_test_time = d;
        if (patch.uatManual === undefined && patch.uat_manual === undefined) {
          nextFields.uat_manual = Boolean(d);
        }
      }
      if (patch.launchDate !== undefined || patch.planned_launch_time !== undefined || patch.launch_date !== undefined) {
        const d = clean(
          patch.launchDate !== undefined
            ? patch.launchDate
            : patch.planned_launch_time !== undefined
              ? patch.planned_launch_time
              : patch.launch_date
        );
        next.planned_launch_time = d;
        next.actual_launch_time = d;
        nextFields.planned_launch_time = d;
        nextFields.actual_launch_time = d;
        if (patch.launchManual === undefined && patch.launch_manual === undefined) {
          nextFields.launch_manual = Boolean(d);
        }
      }
      if (patch.uatManual !== undefined || patch.uat_manual !== undefined) {
        nextFields.uat_manual = Boolean(patch.uatManual !== undefined ? patch.uatManual : patch.uat_manual);
      }
      if (patch.launchManual !== undefined || patch.launch_manual !== undefined) {
        nextFields.launch_manual = Boolean(patch.launchManual !== undefined ? patch.launchManual : patch.launch_manual);
      }
      if (patch.summary !== undefined || patch.note !== undefined) {
        nextFields.summary = clean(patch.summary !== undefined ? patch.summary : patch.note);
      }

      const explicitDemandsPatched = patch.linkedDemandIds !== undefined || patch.linked_demand_ids !== undefined;
      if (explicitDemandsPatched) {
        const rawIds = patch.linkedDemandIds !== undefined ? patch.linkedDemandIds : patch.linked_demand_ids;
        const cleanedIds = Array.isArray(rawIds)
          ? Array.from(new Set(rawIds.map((x) => clean(x)).filter(Boolean)))
          : [];
        validateLinkedDemandIds(allRecords, cleanedIds, metaDict);
        next.linked_demand_ids = cleanedIds;
      }

      const newVersionNo = clean(next.version_no || next.fields?.version_no);
      const newSystem = normalizeSystemCategory(next.system, metaDict);
      const newKey = normalizedVersionKey(newVersionNo, newSystem, metaDict);
      const versionNoChanged = oldKey !== newKey && Boolean(oldKey);
      const nextExplicitIds = new Set(Array.isArray(next.linked_demand_ids) ? next.linked_demand_ids.map(String) : []);

      // Bidirectional sync of demands in the same snapshot
      let nextRecords = allRecords;
      if (versionNoChanged || explicitDemandsPatched) {
        const matchKeysForClear = new Set([oldKey, newKey].filter(Boolean));
        const oldKeysOnly = new Set([oldKey].filter(Boolean));
        const otherVersions = versions.filter((v) => String(v.id) !== targetId);
        nextRecords = allRecords.map((r) => {
          if (!isDemandRecord(r, metaDict)) return r;
          const rId = String(r.id);
          const rSys = getDemandSystem(r, metaDict);

          // Handle explicit unlinking (was linked explicitly or implicitly before, and explicit list now excludes it)
          if (explicitDemandsPatched && !nextExplicitIds.has(rId) && (prevExplicitIds.has(rId) || prevMatchedIds.has(rId))) {
            if (!oldSystem || rSys === oldSystem) {
              return replaceOrClearDemandVersionFields(r, matchKeysForClear, "", metaDict);
            }
            return r;
          }

          // Handle explicit linking: preserve unrelated version fields (e.g. version=V8.0, planned_version=V9.0);
          // only replace tokens that belonged to this version's old name or another version being detached from.
          if (explicitDemandsPatched && nextExplicitIds.has(rId)) {
            const alreadyInTarget = prevExplicitIds.has(rId) || prevMatchedIds.has(rId);
            const replaceKeys = new Set();
            if (versionNoChanged && oldKey) replaceKeys.add(oldKey);
            if (!alreadyInTarget) {
              for (const k of collectOtherVersionKeysForDemand(r, otherVersions, metaDict)) {
                replaceKeys.add(k);
              }
            }
            return assignDemandToVersion(r, newVersionNo, replaceKeys, metaDict, {
              alreadyInTarget,
              targetKey: newKey,
            });
          }

          // Handle version rename for demands matched to this version (same system only)
          if (versionNoChanged && prevMatchedIds.has(rId) && (!oldSystem || rSys === oldSystem)) {
            return replaceOrClearDemandVersionFields(r, oldKeysOnly, newVersionNo, metaDict);
          }

          return r;
        });
      }

      const nextVersions = versions.map((v) => {
        if (String(v.id) === targetId) return next;
        if (explicitDemandsPatched && nextExplicitIds.size) {
          const vLinked = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(String) : [];
          const filtered = vLinked.filter((id) => !nextExplicitIds.has(id));
          if (filtered.length !== vLinked.length) return { ...v, linked_demand_ids: filtered };
        }
        return v;
      });
      return { next, nextRecords, nextVersions };
    };

    const preSnap = readSnapshot();
    const prePrepared = prepare(preSnap);
    if (options.dryRun) {
      return { ok: true, dryRun: true, data: enrichVersion(prePrepared.next, prePrepared.nextRecords, metaDict) };
    }

    return withWriteStore((store) => {
      store.saveAll({
        records: prePrepared.nextRecords,
        specials: preSnap.specials,
        versions: prePrepared.nextVersions,
        baseRevision: preSnap.revision,
      });
      return { ok: true, data: enrichVersion(prePrepared.next, prePrepared.nextRecords, metaDict) };
    });
  }

  function removeVersion(idOrPrefix, options = {}) {
    const metaDict = loadMetaDict();
    const prepare = (snapshot) => {
      const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
      const versions = Array.isArray(snapshot.versions) ? snapshot.versions : [];
      const target = resolveVersionByIdOrPrefix(versions, idOrPrefix, metaDict);
      const targetId = String(target.id);
      const targetSys = normalizeSystemCategory(target.system, metaDict);
      const targetNo = clean(target.version_no || target.fields?.version_no);
      const targetKey = normalizedVersionKey(targetNo, targetSys, metaDict);
      const matchedIds = new Set(findLinkedDemands(target, allRecords, metaDict).map((d) => String(d.id)));
      const clearedDemandIds = [];

      const matchKeys = new Set([targetKey].filter(Boolean));
      const nextRecords = allRecords.map((r) => {
        if (!isDemandRecord(r, metaDict)) return r;
        const rId = String(r.id);
        if (!matchedIds.has(rId)) return r;
        const rSys = getDemandSystem(r, metaDict);
        if (targetSys && rSys && rSys !== targetSys) return r;
        const updated = replaceOrClearDemandVersionFields(r, matchKeys, "", metaDict);
        if (updated !== r) clearedDemandIds.push(rId);
        return updated;
      });

      const nextVersions = versions.filter((v) => String(v.id) !== targetId);
      return { target, targetId, clearedDemandIds, nextRecords, nextVersions };
    };

    const preSnap = readSnapshot();
    const prePrepared = prepare(preSnap);
    if (options.dryRun) {
      return { ok: true, dryRun: true, removed: prePrepared.target, clearedDemandIds: prePrepared.clearedDemandIds };
    }

    return withWriteStore((store) => {
      store.saveAll({
        records: prePrepared.nextRecords,
        specials: preSnap.specials,
        versions: prePrepared.nextVersions,
        deletedKeys: {
          versions: [prePrepared.targetId],
        },
        baseRevision: preSnap.revision,
      });
      return { ok: true, removed: prePrepared.target, clearedDemandIds: prePrepared.clearedDemandIds };
    });
  }

  return {
    listVersions,
    getVersion,
    addVersion,
    editVersion,
    removeVersion,
  };
}

module.exports = {
  createVersionService,
  findLinkedDemands,
  computeVersionDates,
  enrichVersion,
  resolveVersionByIdOrPrefix,
};
