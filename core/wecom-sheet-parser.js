"use strict";

const zlib = require("zlib");

// ============================================================
// Pure Node.js Zero-Dependency WeCom Smart Sheet Parser
// Supports: .xlsx (multi-sheet), .csv (RFC 4180), .tsv / pasted text
// Automatically separates concatenated sub-tables:
//   1. demands (迭代计划)
//   2. cliTools (CLI / TOOL)
//   3. todos (待办任务)
//   4. milestones (里程碑)
// ============================================================

function decodeXmlEntities(text) {
  return String(text || "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&");
}

function readZipEntries(buffer) {
  const min = Math.max(0, buffer.length - 65557);
  let eocd = -1;
  for (let i = buffer.length - 22; i >= min; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("无效的 XLSX/ZIP 文件");

  const entryCount = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const map = new Map();

  for (let i = 0; i < entryCount; i += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error("无效的 XLSX 中央目录");
    }
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.slice(offset + 46, offset + 46 + nameLen).toString("utf8");
    offset += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith("/")) continue;
    const localNameLen = buffer.readUInt16LE(localOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const slice = buffer.slice(dataStart, dataStart + compressedSize);
    const raw = method === 0 ? slice : method === 8 ? zlib.inflateRawSync(slice) : slice;
    map.set(name, raw);
  }
  return map;
}

function colRefToIndex(colLetters) {
  let idx = 0;
  for (let i = 0; i < colLetters.length; i += 1) {
    idx = idx * 26 + (colLetters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const strings = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let match;
  while ((match = siRegex.exec(xml)) !== null) {
    const inner = match[1];
    const parts = [];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tMatch;
    while ((tMatch = tRegex.exec(inner)) !== null) {
      parts.push(decodeXmlEntities(tMatch[1]));
    }
    strings.push(parts.join(""));
  }
  return strings;
}

function parseWorksheetRows(xml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(xml)) !== null) {
    const rowInner = rowMatch[1];
    const cells = [];
    const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    let cellMatch;
    let nextAutoIndex = 0;

    while ((cellMatch = cellRegex.exec(rowInner)) !== null) {
      const attrs = cellMatch[1] || "";
      const body = cellMatch[2] || "";
      const refMatch = attrs.match(/\br="([A-Z]+)\d+"/i);
      const colIdx = refMatch ? colRefToIndex(refMatch[1].toUpperCase()) : nextAutoIndex;
      nextAutoIndex = colIdx + 1;

      const typeMatch = attrs.match(/\bt="([^"]+)"/);
      const cellType = typeMatch ? typeMatch[1] : "";
      let value = "";

      if (cellType === "inlineStr") {
        const parts = [];
        const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let tm;
        while ((tm = tRegex.exec(body)) !== null) parts.push(decodeXmlEntities(tm[1]));
        value = parts.join("");
      } else {
        const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        if (vMatch) {
          const rawVal = decodeXmlEntities(vMatch[1]);
          if (cellType === "s") {
            value = sharedStrings[Number(rawVal)] ?? "";
          } else {
            value = rawVal;
          }
        }
      }

      while (cells.length < colIdx) cells.push("");
      cells[colIdx] = String(value ?? "");
    }

    if (cells.some((c) => String(c || "").trim() !== "")) {
      rows.push(cells);
    }
  }
  return rows;
}

function parseXlsxBuffer(buffer) {
  const entries = readZipEntries(buffer);
  const sharedStringsXml = entries.get("xl/sharedStrings.xml")?.toString("utf8") || "";
  const sharedStrings = parseSharedStrings(sharedStringsXml);

  const relsXml = entries.get("xl/_rels/workbook.xml.rels")?.toString("utf8") || "";
  const relMap = new Map();
  const relRegex = /<Relationship\b([^>]+)\/>/g;
  let relMatch;
  while ((relMatch = relRegex.exec(relsXml)) !== null) {
    const attrs = relMatch[1];
    const id = (attrs.match(/\bId="([^"]+)"/) || [])[1];
    const target = (attrs.match(/\bTarget="([^"]+)"/) || [])[1];
    if (id && target) {
      const normalized = target.startsWith("/") ? target.slice(1) : target.startsWith("xl/") ? target : `xl/${target}`;
      relMap.set(id, normalized);
    }
  }

  const workbookXml = entries.get("xl/workbook.xml")?.toString("utf8") || "";
  const sheetTargets = [];
  const sheetRegex = /<sheet\b([^>]+)\/>/g;
  let sMatch;
  while ((sMatch = sheetRegex.exec(workbookXml)) !== null) {
    const attrs = sMatch[1];
    const name = decodeXmlEntities((attrs.match(/\bname="([^"]+)"/) || [])[1] || "Sheet");
    const rId = (attrs.match(/\br:id="([^"]+)"/) || [])[1];
    const target = rId ? relMap.get(rId) : null;
    if (target && entries.has(target)) {
      sheetTargets.push({ name, target });
    }
  }

  if (!sheetTargets.length) {
    const fallbackKeys = Array.from(entries.keys())
      .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
      .sort();
    fallbackKeys.forEach((key, idx) => sheetTargets.push({ name: `Sheet${idx + 1}`, target: key }));
  }

  return sheetTargets.map((sheet) => ({
    name: sheet.name,
    rows: parseWorksheetRows(entries.get(sheet.target).toString("utf8"), sharedStrings),
  }));
}

function detectDelimiter(text) {
  const firstLine = String(text || "").split(/\r?\n/).find((line) => line.trim()) || "";
  const tabs = (firstLine.match(/\t/g) || []).length;
  const commas = (firstLine.match(/,/g) || []).length;
  return tabs >= 2 && tabs >= commas ? "\t" : ",";
}

function parseDelimitedText(rawText) {
  const text = String(rawText || "").replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") i += 1;
      row.push(field);
      if (row.some((cell) => String(cell || "").trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      if (row.some((cell) => String(cell || "").trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => String(cell || "").trim() !== "")) rows.push(row);
  }
  return rows;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function deriveQuarterFromDate(dateStr) {
  const m = String(dateStr || "").trim().match(/^(\d{4})-(\d{2})/);
  if (!m) return "";
  const q = Math.ceil(Number(m[2]) / 3);
  return `${m[1]}-Q${q}`;
}

function normalizeQuarterFormat(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const m = s.match(/^(\d{4})\s*[-_/]?\s*Q\s*([1-4])$/i);
  return m ? `${m[1]}-Q${m[2]}` : s;
}

function normalizeDate(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  // Excel serial number (e.g. 46328 -> 2026-11-02)
  if (/^\d{5}(?:\.\d+)?$/.test(raw)) {
    const serial = Number(raw);
    if (serial > 30000 && serial < 70000) {
      const utcMs = Math.round((serial - 25569) * 86400 * 1000);
      const d = new Date(utcMs);
      if (!Number.isNaN(d.getTime())) {
        return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
      }
    }
  }

  const cnMatch = raw.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
  if (cnMatch) {
    return `${cnMatch[1]}-${pad2(cnMatch[2])}-${pad2(cnMatch[3])}`;
  }

  const sepMatch = raw.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (sepMatch) {
    return `${sepMatch[1]}-${pad2(sepMatch[2])}-${pad2(sepMatch[3])}`;
  }

  return raw;
}

function formatChineseDateAndWeekday(isoDate) {
  const matched = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!matched) return { dateText: "", weekdayText: "" };
  const year = Number(matched[1]);
  const month = Number(matched[2]);
  const day = Number(matched[3]);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  return {
    dateText: `${year}年${month}月${day}日`,
    weekdayText: weekdays[d.getUTCDay()] || "",
  };
}

function normalizeProgress(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  if (raw.endsWith("%")) {
    const n = parseFloat(raw.slice(0, -1));
    return Number.isFinite(n) ? Math.round(n) : 0;
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  if (n > 0 && n <= 1) return Math.round(n * 100);
  return Math.round(n);
}

function normalizeSystem(groupText, moduleText) {
  const combined = `${groupText || ""} ${moduleText || ""}`.trim();
  if (combined.includes("智链") || combined.includes("智驱")) return "智链平台";
  if (combined.includes("技术中台")) return "技术中台";
  if (combined.includes("业务中台") || combined.includes("中台")) return "业务中台";
  return "业务中台";
}

function mapDemandStatus(iterStatus) {
  const s = String(iterStatus || "").trim();
  if (!s || s === "未开始") return "规划中";
  if (s.includes("生产") || s.includes("上线") || s.includes("完成")) return "已上线";
  if (s.includes("验收")) return "验收中";
  if (s.includes("UAT") || s.includes("SIT") || s.includes("测试")) return "测试中";
  if (s.includes("研发") || s.includes("开发") || s.includes("进行")) return "研发中";
  return s;
}

function classifyHeaderRow(cells) {
  const cleaned = cells.map((c) => String(c || "").trim());
  const set = new Set(cleaned.filter(Boolean));
  if (set.has("需求名称") && (set.has("需求详情") || set.has("迭代状态") || set.has("产品版本") || set.has("优先级"))) {
    return "demands";
  }
  if (set.has("里程碑名称") && (set.has("里程碑时间") || set.has("所属季度") || set.has("验收标准"))) {
    return "milestones";
  }
  if (set.has("CLI / TOOL 名称") || (set.has("形态/类型") && set.has("能力说明"))) {
    return "cliTools";
  }
  if (set.has("待办任务") && (set.has("创建日期") || set.has("截止日期") || set.has("处理进度"))) {
    return "todos";
  }
  return null;
}

function rowToObject(headers, cells) {
  const obj = {};
  for (let i = 0; i < headers.length; i += 1) {
    const key = String(headers[i] || "").trim();
    if (!key) continue;
    obj[key] = String(cells[i] ?? "").trim();
  }
  return obj;
}

function splitModuleTags(text) {
  return String(text || "")
    .split(/[,，、;；]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function mergeModuleTags(listA, listB) {
  const merged = [];
  const seen = new Set();
  [...listA, ...listB].forEach((tag) => {
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      merged.push(tag);
    }
  });
  return merged;
}

function extractSectionsFromRows(rows, sheetName) {
  const sections = {
    demands: [],
    milestones: [],
    cliTools: [],
    todos: [],
  };

  let currentType = null;
  let currentHeaders = [];

  for (let r = 0; r < rows.length; r += 1) {
    const cells = rows[r];
    if (!cells || !cells.some((c) => String(c || "").trim() !== "")) continue;

    const detected = classifyHeaderRow(cells);
    if (detected) {
      currentType = detected;
      currentHeaders = cells.map((c) => String(c || "").trim());
      continue;
    }

    if (!currentType) {
      // Fallback: if pasted snippet has no header row but looks like tab-separated demand rows
      continue;
    }

    const record = rowToObject(currentHeaders, cells);
    record.__rowNumber = r + 1;
    record.__sheetName = sheetName || "Sheet1";
    sections[currentType].push(record);
  }

  return sections;
}

function parseWecomSheet(input = {}) {
  let rawSheets = [];
  let sourceFormat = "csv";

  if (input.base64) {
    const buf = Buffer.from(String(input.base64), "base64");
    const isZip = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
    if (isZip || /\.xlsx$/i.test(String(input.fileName || ""))) {
      sourceFormat = "xlsx";
      rawSheets = parseXlsxBuffer(buf);
    } else {
      sourceFormat = /\.tsv$/i.test(String(input.fileName || "")) ? "tsv" : "csv";
      rawSheets = [{ name: input.fileName || "CSV", rows: parseDelimitedText(buf.toString("utf8")) }];
    }
  } else if (input.text) {
    const text = String(input.text);
    sourceFormat = detectDelimiter(text) === "\t" ? "tsv" : "csv";
    rawSheets = [{ name: input.fileName || "粘贴内容", rows: parseDelimitedText(text) }];
  } else {
    throw new Error("请提供企微表格文件内容或粘贴文本");
  }

  const combined = {
    demands: [],
    milestones: [],
    cliTools: [],
    todos: [],
  };

  rawSheets.forEach((sheet) => {
    const part = extractSectionsFromRows(sheet.rows, sheet.name);
    combined.demands.push(...part.demands);
    combined.milestones.push(...part.milestones);
    combined.cliTools.push(...part.cliTools);
    combined.todos.push(...part.todos);
  });

  if (!combined.demands.length && !combined.milestones.length) {
    throw new Error("未识别到有效的企微智能表格表头（需包含「需求名称」列）");
  }

  // Normalize demands
  const demands = combined.demands
    .filter((row) => row["需求名称"])
    .map((row, idx) => {
      const title = row["需求名称"].trim();
      const detail = (row["需求详情"] || "").trim();
      const rawStatus = (row["迭代状态"] || "未开始").trim();
      const priority = (row["优先级"] || "P1").trim().toUpperCase();
      const progress = normalizeProgress(row["迭代进度"]);
      const versionNo = (row["产品版本"] || "").trim();
      const productGroup = (row["所属产品组"] || "").trim();
      const milestone = (row["里程碑"] || "").trim();
      const milestoneDate = normalizeDate(row["里程时间"]);
      const rawQuarter = normalizeQuarterFormat(row["季度"] || "");
      const modules = splitModuleTags(row["产品模块"]);
      const roadmapTrack = (row["建设路线"] || "").trim();
      const designDate = normalizeDate(row["设计下发"]);
      const devDoneDate = normalizeDate(row["完成开发"]);
      const testDoneDate = normalizeDate(row["完成测试"]);
      const acceptanceDate = normalizeDate(row["完成验收"]);
      const uatDate = normalizeDate(row["发布UAT"]);
      const releaseDate = normalizeDate(row["发布生产"]);
      const quarter = (acceptanceDate ? deriveQuarterFromDate(acceptanceDate) : "") || rawQuarter;
      const remark = (row["备注"] || "").trim();
      const system = normalizeSystem(productGroup, modules.join(", "));
      const mappedStatus = mapDemandStatus(rawStatus);
      const isReleased = rawStatus.includes("生产") || mappedStatus === "已上线";

      return {
        index: idx + 1,
        rowNumber: row.__rowNumber,
        sheetName: row.__sheetName,
        title,
        detail,
        rawStatus,
        status: mappedStatus,
        isReleased,
        priority,
        progress,
        versionNo,
        productGroup,
        system,
        milestone,
        milestoneDate,
        quarter,
        modules,
        moduleText: modules.join(", "),
        roadmapTrack,
        designDate,
        devDoneDate,
        testDoneDate,
        acceptanceDate,
        uatDate,
        releaseDate,
        remark,
        hasBlocker: Boolean(remark),
      };
    });

  // Duplicate detection & deduped list
  const titleMap = new Map();
  demands.forEach((item) => {
    const key = item.title.toLowerCase().replace(/\s+/g, " ");
    if (!titleMap.has(key)) titleMap.set(key, []);
    titleMap.get(key).push(item);
  });

  const duplicates = [];
  const dedupedDemands = [];
  const seenKeys = new Set();

  demands.forEach((item) => {
    const key = item.title.toLowerCase().replace(/\s+/g, " ");
    if (seenKeys.has(key)) return;
    seenKeys.add(key);

    const group = titleMap.get(key);
    if (group.length === 1) {
      dedupedDemands.push(item);
    } else {
      let mergedModules = [];
      const remarks = [];
      let best = group[0];
      group.forEach((g) => {
        mergedModules = mergeModuleTags(mergedModules, g.modules);
        if (g.remark && !remarks.includes(g.remark)) remarks.push(g.remark);
        if (g.progress > best.progress || (g.versionNo && !best.versionNo)) {
          best = g;
        }
      });
      const mergedItem = {
        ...best,
        modules: mergedModules,
        moduleText: mergedModules.join(", "),
        remark: remarks.join("；"),
        hasBlocker: remarks.length > 0,
        mergedFromRows: group.map((g) => g.rowNumber),
      };
      dedupedDemands.push(mergedItem);
      duplicates.push({
        title: best.title,
        count: group.length,
        rowNumbers: group.map((g) => g.rowNumber),
        modules: group.map((g) => g.moduleText || "无模块"),
        mergedModuleText: mergedModules.join(", "),
      });
    }
  });

  // Blockers
  const blockers = dedupedDemands
    .filter((d) => d.hasBlocker)
    .map((d) => ({
      title: d.title,
      versionNo: d.versionNo || "未排版本",
      rawStatus: d.rawStatus,
      remark: d.remark,
      rowNumber: d.rowNumber,
    }));

  // Milestones
  const milestoneMap = new Map();
  combined.milestones
    .filter((row) => row["里程碑名称"])
    .forEach((row) => {
      const name = row["里程碑名称"].trim();
      milestoneMap.set(name, {
        name,
        targetDate: normalizeDate(row["里程碑时间"]),
        quarter: (row["所属季度"] || "").trim(),
        productGroup: (row["所属产品组"] || "").trim(),
        acceptanceCriteria: (row["验收标准"] || "").trim(),
        demandCount: 0,
      });
    });

  dedupedDemands.forEach((d) => {
    if (!d.milestone) return;
    if (!milestoneMap.has(d.milestone)) {
      milestoneMap.set(d.milestone, {
        name: d.milestone,
        targetDate: d.milestoneDate || "",
        quarter: d.quarter || "",
        productGroup: d.productGroup || "",
        acceptanceCriteria: "",
        demandCount: 0,
      });
    }
    milestoneMap.get(d.milestone).demandCount += 1;
  });

  const milestones = Array.from(milestoneMap.values());

  // Version groups (from deduped demands with non-empty versionNo)
  const versionMap = new Map();
  dedupedDemands.forEach((d) => {
    if (!d.versionNo) return;
    const key = d.versionNo;
    if (!versionMap.has(key)) {
      versionMap.set(key, {
        versionNo: d.versionNo,
        system: d.system,
        productGroup: d.productGroup,
        demands: [],
      });
    }
    versionMap.get(key).demands.push(d);
  });

  const versionGroups = Array.from(versionMap.values()).map((group) => {
    const list = group.demands;
    const releasedCount = list.filter((d) => d.isReleased).length;
    const uatCount = list.filter((d) => d.rawStatus.includes("UAT") || d.status === "测试中" || d.status === "验收中").length;
    const blockerCount = list.filter((d) => d.hasBlocker).length;

    const acceptanceDates = list.map((d) => d.acceptanceDate).filter(Boolean).sort();
    const releaseDates = list.map((d) => d.releaseDate).filter(Boolean).sort();
    const uatDates = list.map((d) => d.uatDate).filter(Boolean).sort();

    const acceptanceDate = acceptanceDates.length ? acceptanceDates[acceptanceDates.length - 1] : "";
    const releaseDate = releaseDates.length ? releaseDates[releaseDates.length - 1] : "";
    const uatDate = uatDates.length ? uatDates[uatDates.length - 1] : "";

    let derivedStatus = "规划中";
    if (list.length > 0 && releasedCount === list.length) {
      derivedStatus = "已上线";
    } else if (uatCount > 0 || releasedCount > 0) {
      derivedStatus = "测试中";
    } else if (list.some((d) => d.status === "研发中" || d.progress > 0)) {
      derivedStatus = "研发中";
    }

    const effectiveReleaseDate = releaseDate || new Date().toISOString().slice(0, 10);
    const cnDate = formatChineseDateAndWeekday(effectiveReleaseDate);

    return {
      versionNo: group.versionNo,
      system: group.system,
      productGroup: group.productGroup,
      totalCount: list.length,
      releasedCount,
      uatCount,
      blockerCount,
      acceptanceDate,
      uatDate,
      releaseDate,
      releaseDateText: cnDate.dateText,
      releaseWeekdayText: cnDate.weekdayText,
      derivedStatus,
      demands: list,
    };
  });

  const unassignedCount = dedupedDemands.filter((d) => !d.versionNo).length;

  return {
    ok: true,
    sourceFormat,
    summary: {
      rawDemandCount: demands.length,
      dedupedDemandCount: dedupedDemands.length,
      duplicateGroupCount: duplicates.length,
      versionCount: versionGroups.length,
      unassignedCount,
      milestoneCount: milestones.length,
      blockerCount: blockers.length,
      cliToolCount: combined.cliTools.filter((r) => r["CLI / TOOL 名称"]).length,
      todoCount: combined.todos.filter((r) => r["待办任务"]).length,
    },
    demands,
    dedupedDemands,
    duplicates,
    blockers,
    versionGroups,
    milestones,
  };
}

module.exports = {
  parseWecomSheet,
  normalizeDate,
  formatChineseDateAndWeekday,
};
