const http = require("http"), zlib = require("zlib");

function csvStream(onRow) {
  let field = "", row = [], q = false, prevQ = false, first = true;
  return {
    push(s) {
      if (first) { s = s.replace(/^﻿/, ""); first = false; }
      for (let i = 0; i < s.length; i++) { const c = s[i];
        if (q) { if (c === '"') { if (s[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; continue; }
        if (c === '"') { q = true; continue; }
        if (c === ",") { row.push(field); field = ""; continue; }
        if (c === "\n") { row.push(field.replace(/\r$/, "")); field = ""; onRow(row); row = []; continue; }
        field += c; } },
    end() { if (field || row.length) { row.push(field); onRow(row); } } };
}

function get(url) { return new Promise((res, rej) => { const rq = http.get(url, { timeout: 120000 }, r => { if (r.statusCode !== 200) { r.resume(); return rej(new Error("HTTP " + r.statusCode)); } res(r); }); rq.on("timeout", () => rq.destroy(new Error("시간 초과"))); rq.on("error", rej); }); }

async function fetchFileRows(key, svc, onRow) {
  const r = await get(`http://openapi.foodsafetykorea.go.kr/api/${key}/${svc}/file`), ct = r.headers["content-type"] || "", lm = r.headers["last-modified"] || "";
  if (!/gzip|octet/.test(ct)) { r.resume(); throw new Error("파일이 아닌 응답(" + ct + ")"); }
  let head = null, n = 0; const rows = onRow ? null : [];
  const p = csvStream(cols => { if (!head) { head = cols; return; } if (cols.length < head.length - 1) return; const o = {}; head.forEach((h, i) => o[h] = cols[i] === undefined ? "" : cols[i]); n++; if (onRow) onRow(o); else rows.push(o); });
  await new Promise((res, rej) => { const g = zlib.createGunzip(); g.setEncoding("utf8"); g.on("data", s => p.push(s)); g.on("end", () => { p.end(); res(); }); g.on("error", rej); r.on("error", rej); r.pipe(g); });
  return { rows, n, lastModified: lm };
}
module.exports = { csvStream, get, fetchFileRows };
