"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const { classifyPage: classify } = require("./fetch_import_history.js");
const DIR = path.join(__dirname, "..", "데이터", "수입신고_월별");
const STATE = path.join(DIR, "_상태.json");
const rawKey = JSON.parse(fs.readFileSync(path.join(__dirname, "api_keys.json"), "utf8")).data_go_kr;
const KEY = /%/.test(rawKey) ? rawKey : encodeURIComponent(rawKey);
const URL0 = `http://apis.data.go.kr/1471000/IprtFoodPrdtKoreanLabelingText/getIprtFoodPrdtKoreanLabelingText?serviceKey=${KEY}&type=json`;
const PER = 500,   PAR = 8, DAY_LIMIT = 9000, ROT_CALLS = +(process.env.IMP_ROT || 1500), RECENT_MONTHS = 13;
const argv = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const DEADLINE = Date.now() + (+(argv("--max-min") || 60)) * 60 * 1000;
fs.mkdirSync(DIR, { recursive: true });

const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const st = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : {};
st.m = st.m || {};
if (st.day !== kstDay()) { st.day = kstDay(); st.calls = 0; }
if (argv("--used")) st.calls = Math.max(st.calls, +argv("--used"));
const save = () => { fs.writeFileSync(STATE + ".tmp", JSON.stringify(st, null, 1)); fs.renameSync(STATE + ".tmp", STATE); };
const t = s => String(s == null ? "" : s).trim().replace(/\s+/g, " ");

const row = r => {
  const rk = classify(r), d0 = t(r.DCL_PRDUCT_SE_CD_NM);
  return { dcl: d0, k: rk || (d0 === "건강기능식품" ? "건기식" : d0 === "식품첨가물" ? "첨가물" : /기구|용기|포장/.test(d0) ? "기구·용기" : "일반식품"), rw: rk ? 1 : 0,
    dt: t(r.PROCS_DTM), exp: t(r.EXPIRDE_DTM), itm: t(r.ITM_NM), ko: t(r.PRDUCT_KOREAN_NM), en: t(r.PRDUCT_NM), mc: t(r.MNF_NTNCD_NM), xc: t(r.XPORT_NTNCD_NM),
    mf: t(r.OVSMNFST_NM), im: t(r.BSN_OFC_NAME), raw: rk ? t(r.IRDNT_NM).slice(0, 300) : "" };
};
async function call(q) {
  for (let i = 0; i < 5; i++) {
    if (st.calls >= DAY_LIMIT) return null;
    st.calls++;
    try { const j = await (await fetch(URL0 + q, { signal: AbortSignal.timeout(60000) })).json(); if (j && j.body && j.body.totalCount != null) return j.body; } catch (_) {}
    await new Promise(r => setTimeout(r, 2000 * (i + 1)));
  }
  return null;
}
const lastDay = ym => String(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(4), 0)).getUTCDate()).padStart(2, "0");
const rng = (a, b) => `&procsDtmStart=${a}&procsDtmEnd=${b}`;
const count = async (a, b) => { const x = await call(`&numOfRows=1&pageNo=1${rng(a, b)}`); return x ? x.totalCount : null; };
const mfile = ym => path.join(DIR, `m_${ym}.jsonl.gz`);
const readM = ym => fs.existsSync(mfile(ym)) ? zlib.gunzipSync(fs.readFileSync(mfile(ym))).toString("utf8").split("\n").filter(Boolean) : [];
const tally = lines => { const d = {}; for (const l of lines) { const i = l.indexOf('"dt":"'); const k = l.slice(i + 6, i + 14).slice(6, 8); d[k] = (d[k] || 0) + 1; } return d; };
const writeM = (ym, lines) => { fs.writeFileSync(mfile(ym) + ".tmp", zlib.gzipSync(lines.join("\n") + (lines.length ? "\n" : ""))); fs.renameSync(mfile(ym) + ".tmp", mfile(ym)); };

async function getRange(a, b, n) {
  let out, next = 1, bad = 0, pages;
  if (n == null) { const x = await call(`&numOfRows=${PER}&pageNo=1${rng(a, b)}`); if (!x) return { ok: false, why: "첫 페이지 실패" }; n = x.totalCount; pages = Math.ceil(n / PER); out = new Array(pages); if (pages) out[0] = (x.items || []).map(w => JSON.stringify(row(w.item || w))); next = 2; }
  else { pages = Math.ceil(n / PER); out = new Array(pages); }
  await Promise.all(Array.from({ length: PAR }, async () => {
    while (next <= pages) { const p = next++; const x = await call(`&numOfRows=${PER}&pageNo=${p}${rng(a, b)}`); if (!x) { bad++; continue; } out[p - 1] = (x.items || []).map(w => JSON.stringify(row(w.item || w))); }
  }));
  if (bad) return { ok: false, why: `페이지 ${bad}개 실패` };
  const rows = out.flat(), after = await count(a, b);
  if (after !== n || rows.length !== n) return { ok: false, why: `받는 동안 바뀜(${n}→${after}, 받은 ${rows.length})`, n: after };
  return { ok: true, rows };
}
const getRange2 = async (a, b, n) => { let r = await getRange(a, b, n); if (!r.ok && r.n != null) r = await getRange(a, b, r.n); return r; };

(async () => {
  const first = await call("&numOfRows=1&pageNo=1");
  if (!first) throw new Error("첫 호출 실패(또는 오늘 호출 한도 다 씀)");
  const total = first.totalCount;
  const now = kstDay().replace(/-/g, ""), curYM = now.slice(0, 6), curY = +now.slice(0, 4);
  const yest = new Date(Date.now() + 9 * 3600e3 - 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  const months = []; for (let y = 2000; y <= curY; y++) for (let m = 1; m <= 12; m++) { const ym = `${y}${String(m).padStart(2, "0")}`; if (ym <= curYM) months.push(ym); }
  const recent = new Set(months.slice(-RECENT_MONTHS));
  const have = ym => st.m[ym] && fs.existsSync(mfile(ym));

  for (const ym of months) if (have(ym) && !st.m[ym].d) st.m[ym].d = tally(readM(ym));

  const plan = new Map(); let checked = 0, broke = false;
  const dayCheck = async ym => {
    const ch = []; const last = ym === curYM ? now.slice(6) : lastDay(ym);
    for (let d = 1; d <= +last; d++) { const dd = String(d).padStart(2, "0"); const c = await count(ym + dd, ym + dd); if (c == null) { broke = true; return null; } checked++;
      if (c !== ((st.m[ym].d || {})[dd] || 0)) ch.push(dd); }
    return ch;
  };
  for (let y = 2000; y <= curY && !broke; y++) {
    const ms = months.filter(x => +x.slice(0, 4) === y);
    const old = ms.filter(x => !recent.has(x));
    if (old.length) {
      const yc = old.length === 12 ? await count(`${y}0101`, `${y}1231`) : null; if (old.length === 12) checked++;
      const mine = old.reduce((s, x) => s + (st.m[x] ? st.m[x].n : 0), 0);
      if (!(old.length === 12 && yc === mine && old.every(have))) {
        for (const x of old) {
          if (!have(x)) { plan.set(x, { whole: true, n: null, why: "처음" }); continue; }
          const c = await count(x + "01", x + lastDay(x)); if (c == null) { broke = true; break; } checked++;
          if (c === st.m[x].n) continue;
          const ch = await dayCheck(x); if (ch == null) break; if (ch.length) plan.set(x, { days: ch, why: `건수 바뀜 ${st.m[x].n}→${c}` });
        }
      }
    }
    for (const x of ms.filter(z => recent.has(z))) {
      if (broke) break;
      if (!have(x)) { plan.set(x, { whole: true, n: null, why: "처음" }); continue; }
      const ch = await dayCheck(x); if (ch == null) break;
      for (const dd of [now, yest]) if (dd.slice(0, 6) === x && !ch.includes(dd.slice(6))) ch.push(dd.slice(6));
      if (ch.length) plan.set(x, { days: ch.sort(), why: ch.length > 2 || !ch.every(d => d === now.slice(6) || d === yest.slice(6)) ? "바뀐 날" : "최근 날" });
    }
  }
  if (broke) console.log("  ※ 건수 확인 중 호출 실패 — 확인한 데까지만 반영");

  let rotBudget = ROT_CALLS;
  for (const ym of months.filter(x => have(x) && !plan.has(x)).sort((a, b) => (st.m[a].at || "").localeCompare(st.m[b].at || ""))) {
    const need = Math.ceil(st.m[ym].n / PER) + 1; if (need > rotBudget) break; rotBudget -= need; plan.set(ym, { whole: true, n: null, why: "돌려 확인" });
  }
  console.log(`수입신고(처리일별) 전체 ${total.toLocaleString()}건 · 건수 확인 ${checked}번 · 다시 받을 달 ${plan.size}개 · 오늘 호출 ${st.calls}`);

  const order = [...plan.keys()].sort((a, b) => { const r = k => /처음|바뀜|바뀐/.test(plan.get(k).why) ? 0 : 1; return r(a) - r(b) || b.localeCompare(a); });
  let got = 0, stop = "", fail = 0;
  for (const ym of order) {
    const p = plan.get(ym);
    if (Date.now() > DEADLINE) { stop = "시간"; break; }
    if (p.whole) {
      const n = p.n != null ? p.n : (st.m[ym] ? st.m[ym].n : 80000);
      if (st.calls + Math.ceil(n / PER) + 3 > DAY_LIMIT) { stop = "오늘 호출 한도"; break; }
      const r = await getRange2(ym + "01", ym + lastDay(ym), p.n);
      if (!r.ok) { fail++; console.log(`  ${ym} 실패(${r.why}) — 다음에 다시`); save(); continue; }
      const prev = have(ym) ? readM(ym) : null;
      if (prev && p.why === "돌려 확인") { const a = prev.slice().sort().join("\n"), b = r.rows.slice().sort().join("\n"); if (a !== b) console.log(`  ${ym} 돌려 확인: 건수 같은데 내용이 달라 고침 (${prev.length}→${r.rows.length}건)`); }
      writeM(ym, r.rows); st.m[ym] = { n: r.rows.length, at: new Date().toISOString(), d: tally(r.rows) };
      if (p.why !== "돌려 확인") console.log(`  ${ym} ${r.rows.length.toLocaleString()}건 받음 (${p.why})`);
    } else {

      let lines = readM(ym), okAll = true, changed = 0;
      for (const dd of p.days) {
        const day = ym + dd; const n = await count(day, day); if (n == null) { okAll = false; break; }
        if (st.calls + Math.ceil(n / PER) + 2 > DAY_LIMIT) { stop = "오늘 호출 한도"; okAll = false; break; }
        const r = n ? await getRange2(day, day, n) : { ok: true, rows: [] };
        if (!r.ok) { okAll = false; console.log(`  ${day} 실패(${r.why}) — 다음에 다시`); continue; }
        const before = lines.filter(l => l.includes(`"dt":"${day}"`));
        if (before.slice().sort().join("\n") !== r.rows.slice().sort().join("\n")) changed++;
        lines = lines.filter(l => !l.includes(`"dt":"${day}"`)).concat(r.rows);
      }
      writeM(ym, lines); const d = tally(lines); st.m[ym] = { n: lines.length, at: st.m[ym].at, d };
      if (changed || p.why !== "최근 날") console.log(`  ${ym} ${p.days.length}일 다시 받음, 내용 바뀐 날 ${changed}일 (${p.why})`);
      if (!okAll) fail++;
    }
    got++; save();
    if (stop) break;
  }
  const haveN = months.filter(have).length, sumHave = months.filter(have).reduce((s, x) => s + st.m[x].n, 0);
  st.total = total; st.months = months.length; st.have = haveN; st.sum = sumHave;
  st.complete = haveN === months.length && sumHave === total && !fail;
  st.at = new Date().toISOString(); save();
  console.log(`수입신고(처리일별): ${got}개월 처리${fail ? `, 실패 ${fail}건` : ""} · 보유 ${haveN}/${months.length}개월 ${sumHave.toLocaleString()}건 / 사이트 ${total.toLocaleString()}건${st.complete ? " — 사이트와 같음" : ""}${stop ? ` · 멈춘 이유: ${stop}` : ""} · 오늘 호출 ${st.calls}`);
  if (haveN === months.length && sumHave !== total) console.log(`  ※ 날짜별 합과 전체 건수가 다름(처리일이 비어 있는 건 등) — 확인 필요`);
})().catch(e => { save(); console.error("수입신고(처리일별) 받기 실패:", e.message); process.exitCode = 1; });
