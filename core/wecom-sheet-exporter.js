"use strict";

const zlib = require("zlib");

// ============================================================
// Pure Node.js Zero-Dependency WeCom Smart Sheet (.xlsx) Exporter
// Matches the exact 19-column header of 「迭代计划」 in WeCom Smart Sheet
// ============================================================

const HEADERS = [
  "需求名称",
  "需求详情",
  "迭代状态",
  "优先级",
  "迭代进度",
  "产品版本",
  "所属产品组",
  "里程碑",
  "里程时间",
  "季度",
  "产品模块",
  "建设路线",
  "设计下发",
  "完成开发",
  "完成测试",
  "完成验收",
  "发布UAT",
  "发布生产",
  "备注",
];

const COL_WIDTHS = [34, 48, 12, 10, 10, 18, 14, 24, 15, 11, 24, 18, 13, 13, 13, 13, 13, 13, 28];

function escapeXml(val) {
  return String(val === null || val === undefined ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
}

function colLetter(idx) {
  let n = idx + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function formatSlashDate(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (!m) return "";
  return `${m[1]}/${Number(m[2])}/${Number(m[3])}`;
}

function formatCnDate(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (!m) return s;
  return `${m[1]}年${Number(m[2])}月${Number(m[3])}日`;
}

function mapExportStatus(status) {
  const s = String(status || "规划中").trim();
  if (s === "已上线") return "已发生产";
  return s || "规划中";
}

function mapExportProgress(status) {
  const s = String(status || "").trim();
  if (s === "已上线" || s === "已发生产") return "100%";
  if (s === "验收中") return "85%";
  if (s === "测试中") return "70%";
  if (s === "研发中") return "40%";
  return "0%";
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  entries.forEach(({ name, content }) => {
    const nameBuf = Buffer.from(name, "utf8");
    const rawBuf = Buffer.isBuffer(content) ? content : Buffer.from(String(content), "utf8");
    const compressed = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  });

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function buildWorksheetXml(rows) {
  const colsXml = COL_WIDTHS.map(
    (w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`
  ).join("");

  const rowXmls = rows.map((cells, rIdx) => {
    const rowNum = rIdx + 1;
    const styleId = rIdx === 0 ? 1 : 2;
    const cellsXml = cells
      .map((val, cIdx) => {
        const ref = `${colLetter(cIdx)}${rowNum}`;
        const text = escapeXml(val);
        return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${text}</t></is></c>`;
      })
      .join("");
    return `<row r="${rowNum}"${rIdx === 0 ? ' ht="24" customHeight="1"' : ""}>${cellsXml}</row>`;
  });

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    `<cols>${colsXml}</cols>`,
    `<sheetData>${rowXmls.join("")}</sheetData>`,
    "</worksheet>",
  ].join("");
}

function buildWecomDemandsXlsx(payload = {}) {
  const demands = Array.isArray(payload.demands) ? payload.demands : [];
  const metaDict = payload.metaDict || {};
  const milestoneDateMap = new Map();
  (Array.isArray(metaDict.milestones) ? metaDict.milestones : []).forEach((m) => {
    if (m && typeof m === "object" && m.name && m.targetDate) {
      milestoneDateMap.set(String(m.name).trim(), formatCnDate(m.targetDate));
    }
  });

  const rows = [HEADERS];
  demands.forEach((item) => {
    if (!item) return;
    const f = item.demand_fields || {};
    const status = String(item.status || f.status || "规划中").trim();
    const detail = String(f.detail_spec || f.detail || item.current_log || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const milestone = String(item.special || f.milestone || "").trim();
    const msDate = milestoneDateMap.get(milestone) || formatCnDate(f.milestone_date || "");
    const modules = String(f.system_module || f.module || "").trim();
    const versionNo = String(f.iteration_version || f.version_no || f.version || "").trim();
    const remark = String(f.remark || f.wecom_remark || "").trim();
    const accDate = formatSlashDate(f.acceptance_date || "");
    const launchDate = formatSlashDate(f.planned_launch_date || f.expected_launch_date || "");

    rows.push([
      String(item.title || "").trim(),
      detail,
      mapExportStatus(status),
      String(f.priority || "P1").trim(),
      mapExportProgress(status),
      versionNo,
      String(item.tags || f.system || "").trim(),
      milestone,
      msDate,
      String(f.wecom_quarter || f.quarter || "").trim(),
      modules,
      String(f.roadmap_track || "").trim(),
      formatSlashDate(f.design_date || ""),
      formatSlashDate(f.dev_done_date || ""),
      formatSlashDate(f.test_done_date || ""),
      accDate,
      formatSlashDate(f.uat_date || ""),
      launchDate,
      remark,
    ]);
  });

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    "</Types>";

  const relsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    "</Relationships>";

  const wbXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<sheets><sheet name="迭代计划" sheetId="1" r:id="rId1"/></sheets>' +
    "</workbook>";

  const wbRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    "</Relationships>";

  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2">' +
    '<font><sz val="11"/><name val="PingFang SC"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF0F172A"/><name val="PingFang SC"/></font>' +
    "</fonts>" +
    '<fills count="3">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFEEF3FE"/></patternFill></fill>' +
    "</fills>" +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="3">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
    "</cellXfs>" +
    "</styleSheet>";

  const buffer = createZipBuffer([
    { name: "[Content_Types].xml", content: contentTypesXml },
    { name: "_rels/.rels", content: relsXml },
    { name: "xl/workbook.xml", content: wbXml },
    { name: "xl/_rels/workbook.xml.rels", content: wbRelsXml },
    { name: "xl/styles.xml", content: stylesXml },
    { name: "xl/worksheets/sheet1.xml", content: buildWorksheetXml(rows) },
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const sysPrefix = payload.systemLabel ? `${payload.systemLabel}-` : "";
  const fileName = `企微迭代计划-${sysPrefix}${today}.xlsx`;

  return {
    ok: true,
    fileName,
    count: demands.length,
    base64: buffer.toString("base64"),
  };
}

module.exports = {
  buildWecomDemandsXlsx,
  HEADERS,
};
