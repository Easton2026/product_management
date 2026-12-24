"use strict";

const crypto = require("node:crypto");
const { openCoreStudioDatabase } = require("./database.js");
const { getDemandVersion } = require("./demand-service.js");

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

function extractPureVersion(text) {
  const s = clean(text);
  const m = s.match(/V\s*\d+(?:\.\d+){1,3}/i);
  return m ? m[0].replace(/\s+/g, "").toUpperCase() : s.toUpperCase();
}

function findLinkedDemands(versionRecord, allRecords) {
  const linkedIds = new Set(
    Array.isArray(versionRecord?.linked_demand_ids) ? versionRecord.linked_demand_ids.map(String) : []
  );
  const verNo = clean(versionRecord?.version_no || versionRecord?.fields?.version_no);
  const verUpper = verNo.toUpperCase();
  const verPure = extractPureVersion(verNo);
  const verSys = clean(versionRecord?.system);

  return (Array.isArray(allRecords) ? allRecords : []).filter((r) => {
    if (!r || !r.id) return false;
    if (linkedIds.has(String(r.id))) return true;
    const itemVer = getDemandVersion(r);
    if (!itemVer || !verUpper) return false;
    const itemSys = clean(r?.demand_fields?.system || r?.tags);
    if (verSys && itemSys && verSys !== itemSys) return false;
    const itemUpper = itemVer.toUpperCase();
    return itemUpper === verUpper || (verPure && extractPureVersion(itemVer) === verPure);
  });
}

function computeVersionDates(versionRecord, linkedDemands) {
  const f = versionRecord?.fields || {};
  const rawUat = clean(f.acceptance_date || f.dev_test_time || f.acceptance_time);
  const rawLaunch = clean(
    f.planned_launch_time ||
      versionRecord?.planned_launch_time ||
      f.actual_launch_time ||
      versionRecord?.actual_launch_time ||
      f.target_date
  );
  const uatManual = Boolean(f.uat_manual);
  const launchManual = Boolean(f.launch_manual);

  const demandUatDates = linkedDemands
    .map((d) => clean(d?.demand_fields?.acceptance_date).slice(0, 10))
    .filter(Boolean)
    .sort();
  const demandLaunchDates = linkedDemands
    .map((d) => clean(d?.demand_fields?.planned_launch_date || d?.demand_fields?.expected_launch_date).slice(0, 10))
    .filter(Boolean)
    .sort();

  const effectiveUatDate = uatManual
    ? rawUat
    : demandUatDates[demandUatDates.length - 1] || rawUat;
  const effectiveLaunchDate = launchManual
    ? rawLaunch
    : demandLaunchDates[demandLaunchDates.length - 1] || rawLaunch;

  return {
    uatDate: effectiveUatDate,
    launchDate: effectiveLaunchDate,
    uatManual,
    launchManual,
  };
}

function enrichVersion(versionRecord, allRecords) {
  const linkedDemands = findLinkedDemands(versionRecord, allRecords);
  const dates = computeVersionDates(versionRecord, linkedDemands);
  return {
    ...versionRecord,
    version_no: clean(versionRecord?.version_no || versionRecord?.fields?.version_no),
    linkedDemandCount: linkedDemands.length,
    effectiveUatDate: dates.uatDate,
    effectiveLaunchDate: dates.launchDate,
    uatManual: dates.uatManual,
    launchManual: dates.launchManual,
  };
}

function resolveVersionByIdOrPrefix(versions, idOrPrefix) {
  const query = clean(idOrPrefix);
  if (!query) {
    throw makeError("缺少版本 ID 或版本号", { status: 400, exitCode: 2, code: "MISSING_ID" });
  }
  const exactId = versions.find((v) => String(v?.id) === query);
  if (exactId) return exactId;

  const exactNo = versions.filter(
    (v) => clean(v?.version_no || v?.fields?.version_no).toLowerCase() === query.toLowerCase()
  );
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

function createVersionService(dataDirOrOptions) {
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

  function listVersions(filters = {}) {
    return withStore((store) => {
      const snapshot = store.loadAll();
      const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
      let versions = (Array.isArray(snapshot.versions) ? snapshot.versions : []).map((v) =>
        enrichVersion(v, allRecords)
      );

      const system = clean(filters.system);
      const status = clean(filters.status);
      const search = clean(filters.search).toLowerCase();

      if (system) {
        versions = versions.filter((v) => clean(v.system) === system);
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
    });
  }

  function getVersion(idOrPrefix) {
    return withStore((store) => {
      const snapshot = store.loadAll();
      const allRecords = Array.isArray(snapshot.records) ? snapshot.records : [];
      const versions = Array.isArray(snapshot.versions) ? snapshot.versions : [];
      const target = resolveVersionByIdOrPrefix(versions, idOrPrefix);
      const linkedDemands = findLinkedDemands(target, allRecords);
      const enriched = enrichVersion(target, allRecords);
      return {
        ok: true,
        data: enriched,
        linkedDemands: linkedDemands.map((d) => ({
          id: String(d.id),
          title: clean(d.title),
          system: clean(d.demand_fields?.system || d.tags),
          status: clean(d.demand_fields?.status || d.status),
          priority: clean(d.demand_fields?.priority),
          acceptance_date: clean(d.demand_fields?.acceptance_date),
          planned_launch_date: clean(d.demand_fields?.planned_launch_date || d.demand_fields?.expected_launch_date),
        })),
      };
    });
  }

  function addVersion(payload = {}, options = {}) {
    const versionNo = clean(payload.version_no || payload.versionNo);
    if (!versionNo) {
      throw makeError("缺少版本号（--version-no）", { status: 400, exitCode: 2, code: "MISSING_VERSION_NO" });
    }
    return withStore((store) => {
      const snapshot = store.loadAll();
      const versions = Array.isArray(snapshot.versions) ? snapshot.versions : [];
      const existingIds = new Set(versions.map((v) => String(v?.id || "")));
      const today = todayIso();
      const system = clean(payload.system) || "智链平台";
      const status = clean(payload.status) || "规划中";
      const dispatchDate = clean(payload.dispatchDate || payload.dispatch_date || payload.reviewDate);
      const devDate = clean(payload.devDate || payload.dev_date);
      const sitDate = clean(payload.sitDate || payload.sit_date);
      const uatDate = clean(payload.uatDate || payload.acceptanceDate || payload.acceptance_date);
      const launchDate = clean(payload.launchDate || payload.planned_launch_time || payload.launch_date);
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

      if (options.dryRun) {
        return { ok: true, dryRun: true, data: enrichVersion(record, snapshot.records) };
      }

      store.saveAll({
        records: snapshot.records,
        specials: snapshot.specials,
        versions: [record, ...versions],
      });
      return { ok: true, data: enrichVersion(record, snapshot.records) };
    });
  }

  function editVersion(idOrPrefix, patch = {}, options = {}) {
    return withStore((store) => {
      const snapshot = store.loadAll();
      const versions = Array.isArray(snapshot.versions) ? snapshot.versions : [];
      const target = resolveVersionByIdOrPrefix(versions, idOrPrefix);
      const targetId = String(target.id);
      const today = todayIso();

      const nextFields = { ...(target.fields || {}) };
      const next = { ...target, fields: nextFields, updated_at: today };

      if (patch.version_no !== undefined || patch.versionNo !== undefined) {
        const vNo = clean(patch.version_no !== undefined ? patch.version_no : patch.versionNo);
        if (!vNo) throw makeError("版本号不能为空", { status: 400, exitCode: 2, code: "EMPTY_VERSION_NO" });
        next.version_no = vNo;
        nextFields.version_no = vNo;
      }
      if (patch.system !== undefined) {
        next.system = clean(patch.system);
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
      if (patch.linkedDemandIds !== undefined || patch.linked_demand_ids !== undefined) {
        const rawIds = patch.linkedDemandIds !== undefined ? patch.linkedDemandIds : patch.linked_demand_ids;
        next.linked_demand_ids = Array.isArray(rawIds)
          ? Array.from(new Set(rawIds.map((x) => clean(x)).filter(Boolean)))
          : [];
      }

      if (options.dryRun) {
        return { ok: true, dryRun: true, data: enrichVersion(next, snapshot.records) };
      }

      const nextVersions = versions.map((v) => (String(v.id) === targetId ? next : v));
      store.saveAll({
        records: snapshot.records,
        specials: snapshot.specials,
        versions: nextVersions,
      });
      return { ok: true, data: enrichVersion(next, snapshot.records) };
    });
  }

  function removeVersion(idOrPrefix, options = {}) {
    return withStore((store) => {
      const snapshot = store.loadAll();
      const versions = Array.isArray(snapshot.versions) ? snapshot.versions : [];
      const target = resolveVersionByIdOrPrefix(versions, idOrPrefix);
      const targetId = String(target.id);

      if (options.dryRun) {
        return { ok: true, dryRun: true, removed: target };
      }

      const nextVersions = versions.filter((v) => String(v.id) !== targetId);
      store.saveAll({
        records: snapshot.records,
        specials: snapshot.specials,
        versions: nextVersions,
        deletedKeys: {
          versions: [targetId],
        },
      });
      return { ok: true, removed: target };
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
};
