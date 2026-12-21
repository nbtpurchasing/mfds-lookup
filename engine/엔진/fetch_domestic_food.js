const fs = require("fs"), path = require("path");
const KEY = JSON.parse(fs.readFileSync(path.join(__dirname, "api_keys.json"), "utf8")).foodsafetykorea;
const D = path.join(__dirname, "..", "데이터");
const OUT = path.join(D, "국내식품.jsonl"), TMP = OUT + ".받는중", PROG = path.join(D, "국내식품_진행.json");
const ROWS = 1000, SVC = "I1250";
const pick = r => ({ no: r.PRDLST_REPORT_NO || "", dt: r.PRMS_DT || "", up: r.LAST_UPDT_DTM || "", n: (r.PRDLST_NM || "").trim(), co: (r.BSSH_NM || "").trim(), lic: r.LCNS_NO || "", t: r.PRDLST_DCNM || "", ind: r.INDUTY_CD_NM || "", end: r.PRODUCTION || "", exp: r.ETQTY_XPORT_PRDLST_YN || "", kid: r.CHILD_CRTFC_YN || "", life: r.POG_DAYCNT || "", use: String(r.PRPOS || "").replace(/\s+/g, " ").slice(0, 60) });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const BI = process.argv.indexOf("--batch"), BATCH = BI > 0 ? +process.argv[BI + 1] || 90 : 0; let calls = 0;
class Limit extends Error {}
async function call(a, b, extra = "") {
  for (let t = 1; ; t++) {
    if (BATCH && ++calls > BATCH) throw new Limit("이번 회차 호출 수를 다 씀");
    if (BATCH && calls > 1) await sleep(4000);

    try {
      const res = await fetch(`http://openapi.foodsafetykorea.go.kr/api/${KEY}/${SVC}/json/${a}/${b}${extra}`), txt = await res.text();
      if (/서비스 이용이 제한|<html/i.test(txt) && !/^\s*\{/.test(txt)) throw new Limit("식품안전나라가 IP를 일시 차단함 — 이번 회차 멈춤");
      const j = JSON.parse(txt);
      const body = j[SVC];
      if (body && body.row) return body;
      const msg = (body && body.RESULT && body.RESULT.MSG) || JSON.stringify(j).slice(0, 200);
      if (/해당하는 데이터가 없/.test(msg)) return { total_count: 0, row: [] };
      if (/시간당|호출할 수 있|초과/.test(msg) && BATCH) throw new Limit(msg);
      if (/시간당|호출할 수 있|초과/.test(msg)) { console.log(`  호출 제한: ${msg} — 30분 쉬고 이어 받음`); await sleep(30 * 60000); continue; }
      throw new Error(msg);
    } catch (e) { if (e instanceof Limit || t >= 5) throw e; await sleep(3000 * t); }
  }
}
(async () => {
  if (process.argv.includes("--daily")) {
    if (!require("./gz").exists(OUT)) { console.log("국내식품 전체 자료가 아직 없어 증분은 건너뜀(전체 받기를 먼저)"); return; }
    const d = new Date(Date.now() + 9 * 3600e3 - 6 * 86400e3), since = d.toISOString().slice(0, 10).replace(/-/g, "");
    const first = await call(1, ROWS, `/CHNG_DT=${since}`), total = Number(first.total_count) || 0, got = [...first.row];
    for (let a = ROWS + 1; a <= total; a += ROWS) got.push(...(await call(a, Math.min(a + ROWS - 1, total), `/CHNG_DT=${since}`)).row);
    const m = new Map(); for (const l of require("./gz").read(OUT).split("\n")) { if (l) { const r = JSON.parse(l); m.set(r.no, r); } }
    let add = 0; for (const r of got.map(pick)) { if (!m.has(r.no)) add++; m.set(r.no, r); }
    require("./gz").write(OUT, [...m.values()].map(r => JSON.stringify(r)).join("\n") + "\n");
    console.log(`국내식품 증분(${since}~): ${got.length}건 받음, 새 품목 ${add}건, 전체 ${m.size}건`);
    return;
  }
  let p = fs.existsSync(PROG) ? JSON.parse(fs.readFileSync(PROG, "utf8")) : { next: 1, total: 0 };
  if (p.next === 1 && fs.existsSync(TMP)) fs.unlinkSync(TMP);
  const first = await call(1, 1); p.total = Number(first.total_count);
  console.log(`국내식품 전체 ${p.total}건, ${p.next}번째부터 받음`);
  while (p.next <= p.total) {
    const b = Math.min(p.next + ROWS - 1, p.total), body = await call(p.next, b);
    fs.appendFileSync(TMP, body.row.map(r => JSON.stringify(pick(r))).join("\n") + "\n");
    p.next = b + 1; fs.writeFileSync(PROG, JSON.stringify(p));
    if ((p.next - 1) % 50000 < ROWS) console.log(`  ${p.next - 1}/${p.total}`);
  }

  const m = new Map(); for (const l of fs.readFileSync(TMP, "utf8").split("\n")) { if (l) { const r = JSON.parse(l); m.set(r.no, r); } }
  require("./gz").write(OUT, [...m.values()].map(r => JSON.stringify(r)).join("\n") + "\n");
  fs.unlinkSync(TMP); fs.unlinkSync(PROG);
  console.log(`국내식품 ${m.size}건 저장 완료 → ${OUT}`);
})().catch(e => { if (e instanceof Limit) { let p = {}; try { p = JSON.parse(fs.readFileSync(PROG, "utf8")); } catch (x) {} console.log(`이번 회차 끝 (${p.next || "?"}/${p.total || "?"}) — 다음 회차에 이어 받음`); return; } console.error("국내식품 받기 실패(진행 위치 저장됨, 다시 실행하면 이어 받음):", e.message); process.exitCode = 1; });
