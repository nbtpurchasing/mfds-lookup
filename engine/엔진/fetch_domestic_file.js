const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib");
const D = path.join(__dirname, "..", "데이터");
const KEY = (() => { const k = JSON.parse(fs.readFileSync(path.join(__dirname, "api_keys.json"), "utf8")); return k.foodsafetykorea || k.foodsafety; })();
const JOBS = {
  raw: { svc: "C002", out: "국내식품_원재료.jsonl", prog: "국내식품_원재료_진행.json",
    pick: r => ({ no: r.PRDLST_REPORT_NO || "", dt: r.PRMS_DT || "", n: String(r.PRDLST_NM || "").trim(), co: String(r.BSSH_NM || "").trim(), t: r.PRDLST_DCNM || "", raw: String(r.RAWMTRL_NM || "").replace(/\s+/g, " ").trim().slice(0, 300) }) },
  food: { svc: "I1250", out: "국내식품.jsonl", prog: "국내식품_진행.json",
    pick: r => ({ no: r.PRDLST_REPORT_NO || "", dt: r.PRMS_DT || "", up: r.LAST_UPDT_DTM || "", n: (r.PRDLST_NM || "").trim(), co: (r.BSSH_NM || "").trim(), lic: r.LCNS_NO || "", t: r.PRDLST_DCNM || "", ind: r.INDUTY_CD_NM || "", end: r.PRODUCTION || "", exp: r.ETQTY_XPORT_PRDLST_YN || "", kid: r.CHILD_CRTFC_YN || "", life: r.POG_DAYCNT || "", use: String(r.PRPOS || "").replace(/\s+/g, " ").trim().slice(0, 200) }) } };
const STAMP = path.join(D, "국내식품_파일받기.json");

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

async function one(name) {
  const J = JOBS[name], stamp = fs.existsSync(STAMP) ? JSON.parse(fs.readFileSync(STAMP, "utf8")) : {};
  const r = await get(`http://openapi.foodsafetykorea.go.kr/api/${KEY}/${J.svc}/file`);
  const lm = r.headers["last-modified"] || "", ct = r.headers["content-type"] || "";
  if (!/gzip|octet/.test(ct)) { r.resume(); throw new Error("파일이 아닌 응답(" + ct + ") — 차단·키 문제일 수 있음"); }
  if (lm && stamp[name] === lm && require("./gz").exists(path.join(D, J.out))) { r.destroy(); return `${J.svc} 변경 없음`; }
  const tmp = path.join(require("os").tmpdir(), J.out + ".파일받는중")  , w = fs.createWriteStream(tmp);
  let head = null, n = 0;
  const p = csvStream(cols => { if (!head) { head = cols; return; } if (cols.length < head.length - 1) return; const o = {}; head.forEach((h, i) => o[h] = cols[i] || ""); const x = J.pick(o); if (!x.no) return; w.write(JSON.stringify(x) + "\n"); n++; });
  await new Promise((res, rej) => { const g = zlib.createGunzip(); g.setEncoding("utf8"); g.on("data", s => p.push(s)); g.on("end", () => { p.end(); res(); }); g.on("error", rej); r.on("error", rej); r.pipe(g); });
  await new Promise(res => w.end(res));
  if (n < 100000) { fs.unlinkSync(tmp); throw new Error(`${J.svc} ${n}건만 들어와서 버림`); }
  require("./gz").write(path.join(D, J.out), fs.readFileSync(tmp)); fs.unlinkSync(tmp);

  for (const f of [J.out + ".받는중", J.prog]) { try { fs.unlinkSync(path.join(D, f)); } catch (e) {} }
  stamp[name] = lm; stamp[name + "_at"] = new Date().toISOString(); stamp[name + "_n"] = n; fs.writeFileSync(STAMP, JSON.stringify(stamp, null, 1));
  return `${J.svc} ${n.toLocaleString()}건 저장`;
}

(async () => {
  const want = process.argv.slice(2).filter(a => JOBS[a]); const list = want.length ? want : ["raw", "food"];
  const out = [];
  for (const k of list) { try { out.push(await one(k)); } catch (e) { out.push(`${JOBS[k].svc} 실패: ${e.message}`); } }
  if (require("./gz").exists(path.join(D, "국내식품.jsonl")) && require("./gz").exists(path.join(D, "국내식품_원재료.jsonl"))) fs.writeFileSync(path.join(D, "국내식품_초기완료.json"), JSON.stringify({ at: new Date().toISOString(), by: "파일받기" }));
  console.log(out.join(" · "));
})();
