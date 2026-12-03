"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function findEndOfCentralDirectory(buffer) {
  const min = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= min; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) return i;
  }
  throw new Error("Invalid zip file");
}

function readZip(buffer) {
  const eocd = findEndOfCentralDirectory(buffer);
  const entryCount = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = [];
  for (let i = 0; i < entryCount; i += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error("Invalid central directory");
    const entry = {
      versionMade: buffer.readUInt16LE(offset + 4),
      versionNeeded: buffer.readUInt16LE(offset + 6),
      flags: buffer.readUInt16LE(offset + 8),
      method: buffer.readUInt16LE(offset + 10),
      modTime: buffer.readUInt16LE(offset + 12),
      modDate: buffer.readUInt16LE(offset + 14),
      crc: buffer.readUInt32LE(offset + 16),
      compressedSize: buffer.readUInt32LE(offset + 20),
      uncompressedSize: buffer.readUInt32LE(offset + 24),
      diskStart: buffer.readUInt16LE(offset + 34),
      internalAttr: buffer.readUInt16LE(offset + 36),
      externalAttr: buffer.readUInt32LE(offset + 38),
      localOffset: buffer.readUInt32LE(offset + 42)
    };
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const nameStart = offset + 46;
    entry.nameBuffer = buffer.slice(nameStart, nameStart + nameLength);
    entry.name = entry.nameBuffer.toString("utf8");
    entry.centralExtra = buffer.slice(nameStart + nameLength, nameStart + nameLength + extraLength);
    entry.comment = buffer.slice(nameStart + nameLength + extraLength, nameStart + nameLength + extraLength + commentLength);

    const local = entry.localOffset;
    if (buffer.readUInt32LE(local) !== 0x04034b50) throw new Error("Invalid local header");
    const localNameLength = buffer.readUInt16LE(local + 26);
    const localExtraLength = buffer.readUInt16LE(local + 28);
    const dataStart = local + 30 + localNameLength + localExtraLength;
    entry.localExtra = buffer.slice(local + 30 + localNameLength, dataStart);
    entry.compressedData = buffer.slice(dataStart, dataStart + entry.compressedSize);
    entries.push(entry);
    offset = nameStart + nameLength + extraLength + commentLength;
  }
  return entries;
}

function writeZip(entries, replacements) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  entries.forEach((entry) => {
    const replacement = replacements[entry.name];
    let method = entry.method;
    let compressedData = entry.compressedData;
    let crc = entry.crc;
    let uncompressedSize = entry.uncompressedSize;

    if (replacement !== undefined) {
      const raw = Buffer.isBuffer(replacement) ? replacement : Buffer.from(String(replacement), "utf8");
      method = 8;
      compressedData = zlib.deflateRawSync(raw, { level: 6 });
      crc = crc32(raw);
      uncompressedSize = raw.length;
    }

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(entry.versionNeeded, 4);
    localHeader.writeUInt16LE(entry.flags, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(entry.modTime, 10);
    localHeader.writeUInt16LE(entry.modDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressedData.length, 18);
    localHeader.writeUInt32LE(uncompressedSize, 22);
    localHeader.writeUInt16LE(entry.nameBuffer.length, 26);
    localHeader.writeUInt16LE(entry.localExtra.length, 28);

    const localOffset = offset;
    const localPart = Buffer.concat([localHeader, entry.nameBuffer, entry.localExtra, compressedData]);
    localParts.push(localPart);
    offset += localPart.length;

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(entry.versionMade, 4);
    centralHeader.writeUInt16LE(entry.versionNeeded, 6);
    centralHeader.writeUInt16LE(entry.flags, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(entry.modTime, 12);
    centralHeader.writeUInt16LE(entry.modDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressedData.length, 20);
    centralHeader.writeUInt32LE(uncompressedSize, 24);
    centralHeader.writeUInt16LE(entry.nameBuffer.length, 28);
    centralHeader.writeUInt16LE(entry.centralExtra.length, 30);
    centralHeader.writeUInt16LE(entry.comment.length, 32);
    centralHeader.writeUInt16LE(entry.diskStart, 34);
    centralHeader.writeUInt16LE(entry.internalAttr, 36);
    centralHeader.writeUInt32LE(entry.externalAttr, 38);
    centralHeader.writeUInt32LE(localOffset, 42);
    centralParts.push(Buffer.concat([centralHeader, entry.nameBuffer, entry.centralExtra, entry.comment]));
  });

  const centralOffset = offset;
  const central = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(centralOffset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat(localParts.concat([central, eocd]));
}

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getParagraphText(paragraph) {
  return Array.from(paragraph.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)).map((match) => match[1]).join("");
}

function setParagraphText(paragraph, text) {
  let used = false;
  return paragraph.replace(/<w:t([^>]*)>[\s\S]*?<\/w:t>/g, (match, attrs) => {
    if (used) return `<w:t${attrs}></w:t>`;
    used = true;
    return `<w:t${attrs}>${escapeXml(text)}</w:t>`;
  });
}

function removeBold(paragraph) {
  return String(paragraph || '').replace(/<w:b\b[^>]*\/>/g, '').replace(/<w:b\b[^>]*>[\s\S]*?<\/w:b>/g, '');
}

function replaceDocxParagraphs(xml, updateFn) {
  const matches = Array.from(xml.matchAll(/<w:p[\s\S]*?<\/w:p>/g));
  if (!matches.length) return xml;
  const paragraphs = matches.map((match) => match[0]);
  const nextParagraphs = updateFn(paragraphs);
  return xml.slice(0, matches[0].index) + nextParagraphs.join("") + xml.slice(matches[matches.length - 1].index + matches[matches.length - 1][0].length);
}

function updateDocx(templatePath, documentXml) {
  const source = fs.readFileSync(templatePath);
  const entries = readZip(source);
  return writeZip(entries, { "word/document.xml": documentXml });
}

function buildAnnouncementDocx(templatePath, data) {
  const entries = readZip(fs.readFileSync(templatePath));
  const docEntry = entries.find((entry) => entry.name === "word/document.xml");
  const sourceXml = zlib.inflateRawSync(docEntry.compressedData).toString("utf8");
  const nextXml = replaceDocxParagraphs(sourceXml, (paragraphs) => {
    let next = paragraphs.slice();
    const textAt = (idx) => getParagraphText(next[idx] || "");
    const setByPrefix = (prefix, text) => {
      const idx = next.findIndex((p) => getParagraphText(p).startsWith(prefix));
      if (idx >= 0) next[idx] = removeBold(setParagraphText(next[idx], text));
    };
    setByPrefix("\u540d\u79f0\uff1a", `\u540d\u79f0\uff1a${data.releaseName}`);
    setByPrefix("\u65e5\u671f\uff1a", `\u65e5\u671f\uff1a${data.releaseDateText}`);
    setByPrefix("\u65f6\u95f4\uff1a", "\u65f6\u95f4\uff1a20:00 - 21:00");
    setByPrefix("\u5f71\u54cd\u5bf9\u8c61\uff1a", "\u5f71\u54cd\u5bf9\u8c61\uff1a\u65e0\u3002");
    setByPrefix("\u63cf\u8ff0\uff1a", `\u63cf\u8ff0\uff1a${data.announcementDescription}`);
    const headerIdx = next.findIndex((p) => getParagraphText(p).includes("\u66f4\u65b0\u5185\u5bb9\u5982\u4e0b"));
    if (headerIdx >= 0) {
      let end = headerIdx + 1;
      while (end < next.length && /^\d+[、.]/.test(textAt(end))) end += 1;
      const template = next[headerIdx + 1] || next[headerIdx];
      const itemParagraphs = data.updateItems.map((item, idx) => setParagraphText(template, `${idx + 1}\u3001${item}`));
      next = next.slice(0, headerIdx + 1).concat(itemParagraphs, next.slice(end));
    }
    return next;
  });
  return writeZip(entries, { "word/document.xml": nextXml });
}

function buildDemandListDocx(templatePath, data) {
  const entries = readZip(fs.readFileSync(templatePath));
  const docEntry = entries.find((entry) => entry.name === "word/document.xml");
  const sourceXml = zlib.inflateRawSync(docEntry.compressedData).toString("utf8");
  const nextXml = replaceDocxParagraphs(sourceXml, (paragraphs) => {
    const headerIdx = paragraphs.findIndex((p) => getParagraphText(p).includes("\u91cd\u8981\u66f4\u65b0"));
    if (headerIdx < 0) return paragraphs;
    let end = headerIdx + 1;
    while (end < paragraphs.length && getParagraphText(paragraphs[end]).trim()) end += 1;
    const template = paragraphs[headerIdx + 1] || paragraphs[headerIdx];
    return paragraphs.slice(0, headerIdx + 1).concat(data.updateItems.map((item) => setParagraphText(template, item)), paragraphs.slice(end));
  });
  return writeZip(entries, { "word/document.xml": nextXml });
}

function cellStyle(xml, ref) {
  const match = xml.match(new RegExp(`<c r="${ref}"([^>]*)>`));
  if (!match) return "";
  const style = match[1].match(/\ss="([^"]+)"/);
  return style ? ` s="${style[1]}"` : "";
}

function stringCell(ref, value, style) {
  return `<c r="${ref}"${style || ""} t="inlineStr"><is><t>${escapeXml(value)}</t></is></c>`;
}

function numberCell(ref, value, style) {
  return `<c r="${ref}"${style || ""}><v>${Number(value) || 0}</v></c>`;
}

function buildAcceptanceXlsx(templatePath, data) {
  const entries = readZip(fs.readFileSync(templatePath));
  const sheetEntry = entries.find((entry) => entry.name === "xl/worksheets/sheet1.xml");
  const sourceXml = zlib.inflateRawSync(sheetEntry.compressedData).toString("utf8");
  const row1 = (sourceXml.match(/<row r="1"[\s\S]*?<\/row>/) || [""])[0];
  const styles = {
    A: cellStyle(sourceXml, "A2"),
    B: cellStyle(sourceXml, "B2"),
    C: cellStyle(sourceXml, "C2"),
    D: cellStyle(sourceXml, "D2"),
    E: cellStyle(sourceXml, "E2"),
    F: cellStyle(sourceXml, "F2")
  };
  const rows = [row1];
  data.updateItems.forEach((item, idx) => {
    const rowNo = idx + 2;
    const cells = [
      numberCell(`A${rowNo}`, idx + 1, styles.A),
      idx === 0 ? stringCell(`B${rowNo}`, data.releaseSystemName, styles.B) : "",
      stringCell(`C${rowNo}`, data.moduleName || "", styles.C),
      stringCell(`D${rowNo}`, `${idx + 1}\u3001${item}`, styles.D),
      idx === 0 ? stringCell(`E${rowNo}`, "\u989c\u8f89\u96c4", styles.E) : "",
      idx === 0 ? stringCell(`F${rowNo}`, "\u901a\u8fc7", styles.F) : ""
    ].join("");
    rows.push(`<row r="${rowNo}" spans="1:6">${cells}</row>`);
  });
  const lastRow = Math.max(2, data.updateItems.length + 1);
  let nextXml = sourceXml.replace(/<dimension ref="[^"]*"\/>/, `<dimension ref="A1:F${lastRow}"/>`);
  nextXml = nextXml.replace(/<sheetData>[\s\S]*?<\/sheetData>/, `<sheetData>${rows.join("")}</sheetData>`);
  if (data.updateItems.length > 1) {
    const merges = `<mergeCells count="3"><mergeCell ref="B2:B${lastRow}"/><mergeCell ref="E2:E${lastRow}"/><mergeCell ref="F2:F${lastRow}"/></mergeCells>`;
    if (/<mergeCells[\s\S]*?<\/mergeCells>/.test(nextXml)) nextXml = nextXml.replace(/<mergeCells[\s\S]*?<\/mergeCells>/, merges);
    else nextXml = nextXml.replace("</worksheet>", `${merges}</worksheet>`);
  } else {
    nextXml = nextXml.replace(/<mergeCells[\s\S]*?<\/mergeCells>/, "");
  }
  return writeZip(entries, { "xl/worksheets/sheet1.xml": nextXml });
}

function resolveTemplateDir(appRoot) {
  const candidates = [
    path.join(appRoot, "templates", "release"),
    path.join(__dirname, "..", "templates", "release"),
    path.join(__dirname, "../../templates/release"),
    "/Users/yanfuzi/Documents/产品经理agent/Requirements_Control/需求工具项目/Korin Desk Mac/app/templates/release",
    "/Users/yanfuzi/Documents/产品经理agent/Requirements_Control/需求工具项目/Korin Desk.app/Contents/Resources/templates/release"
  ];
  for (const cand of candidates) {
    if (fs.existsSync(path.join(cand, "release_announcement.docx"))) {
      return cand;
    }
  }
  return path.join(appRoot, "templates", "release");
}

function createZipArchive(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const now = new Date();
  const modDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const modTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (Math.floor(now.getSeconds() / 2));

  files.forEach((file) => {
    const raw = Buffer.isBuffer(file.buffer) ? file.buffer : Buffer.from(file.buffer || "");
    const nameBuffer = Buffer.from(file.name, "utf8");
    const compressedData = zlib.deflateRawSync(raw, { level: 6 });
    const crc = crc32(raw);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(modTime, 10);
    localHeader.writeUInt16LE(modDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressedData.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuffer.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const localPart = Buffer.concat([localHeader, nameBuffer, compressedData]);
    localParts.push(localPart);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(modTime, 12);
    centralHeader.writeUInt16LE(modDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressedData.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuffer.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(Buffer.concat([centralHeader, nameBuffer]));
    offset += localPart.length;
  });

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function createReleaseService(appRoot) {
  const templateDir = resolveTemplateDir(appRoot);
  const normalize = (payload) => {
    const releaseSystemName = payload.releaseSystemName || payload.system || "\u7cfb\u7edf";
    let releaseVersionNo = String(payload.releaseVersionNo || payload.versionNo || "\u672a\u547d\u540d\u7248\u672c").replace(releaseSystemName, '').replace(/\s*\u7248\u672c\s*$/g, '').trim();
    if (!releaseVersionNo) releaseVersionNo = String(payload.releaseVersionNo || payload.versionNo || "\u672a\u547d\u540d\u7248\u672c");
    const releaseName = `${releaseSystemName}${releaseVersionNo}`.replace(/\s+/g, '');
    const updateItems = Array.isArray(payload.updateItems) && payload.updateItems.length ? payload.updateItems.map((item) => String(item || "").trim()).filter(Boolean) : ["\u5f85\u8865\u5145\u672c\u6b21\u7248\u672c\u66f4\u65b0\u5185\u5bb9"];
    const releaseDateText = payload.releaseDateText || "";
    const releaseWeekdayText = payload.releaseWeekdayText || "";
    const announcementDescription = payload.announcementDescription || `\u7cfb\u7edf\u5c06\u5728${releaseDateText}\uff08${releaseWeekdayText}\uff0920:00 - 21:00\uff0c\u8fdb\u884c\u7cfb\u7edf\u5347\u7ea7\uff0c\u5347\u7ea7\u671f\u95f4\uff0c\u7cfb\u7edf\u529f\u80fd\u670d\u52a1\u5c06\u4f1a\u53d7\u5230\u5f71\u54cd\uff0c\u5f71\u54cd\u65f6\u957f\u9884\u8ba11\u5c0f\u65f6\uff0c\u5bf9\u4e8e\u7531\u6b64\u7ed9\u60a8\u9020\u6210\u7684\u4e0d\u4fbf\uff0c\u656c\u8bf7\u8c05\u89e3\uff01`;
    return { releaseSystemName, releaseVersionNo, releaseName, updateItems, releaseDateText, releaseWeekdayText, announcementDescription };
  };
  return {
    createDocuments(payload) {
      const data = normalize(payload || {});
      const files = [
        {
          name: `${data.releaseName} \u53d1\u7248\u516c\u544a.docx`,
          mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          buffer: buildAnnouncementDocx(path.join(templateDir, "release_announcement.docx"), data)
        },
        {
          name: `${data.releaseName} \u9700\u6c42\u6e05\u5355.docx`,
          mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          buffer: buildDemandListDocx(path.join(templateDir, "release_demand_list.docx"), data)
        },
        {
          name: `${data.releaseName} \u7528\u6237\u9a8c\u6536\u62a5\u544a.xlsx`,
          mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          buffer: buildAcceptanceXlsx(path.join(templateDir, "release_acceptance.xlsx"), data)
        }
      ];
      const zipBuffer = createZipArchive(files);
      const zipFile = {
        name: `${data.releaseName} \u53d1\u7248\u8d44\u6599\u5305.zip`,
        mime: "application/zip",
        base64: zipBuffer.toString("base64")
      };
      return {
        files: files.map((file) => ({ name: file.name, mime: file.mime, base64: file.buffer.toString("base64") })),
        zipFile: zipFile
      };
    }
  };
}

module.exports = { createReleaseService };

