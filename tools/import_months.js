// 수입신고: 달별로 새로 받은 자료 + 아직 못 받은 달은 예전 묶음 자료로 채워 한 벌로 만든다
//   node import_months.js seed <엔진 폴더>              : 없는 달을 예전 묶음에서 채움 (다음 받기 때 식약처 건수와 맞춰 다른 날만 다시 받음)
//   node import_months.js use  <엔진 폴더>              : 모든 달이 있으면 화면 자료가 달별 자료를 쓰게 함
//   node import_months.js run  <엔진 폴더> <분> [받기 인자…] : 새벽용. 옛 자료까지 식약처와 맞춤. 시간 제한을 둬 정부 서버가 느린 날 전체 갱신이 막히지 않게
//   node import_months.js recent <엔진 폴더> <분> [날수]  : 낮용. 최근 며칠(기본 7일)만 다시 받음
const fs = require("fs"), path = require("path"), zlib = require("zlib"), { spawn } = require("child_process");
const [, , mode, E, lim, ...rest] = process.argv;
const D = path.join(E, "데이터", "수입신고_월별"), B = path.join(E, "데이터", "수입신고"), SF = path.join(D, "_상태.json");
const read = () => fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, "utf8")) : {};
const save = s => { fs.writeFileSync(SF + ".tmp", JSON.stringify(s, null, 1)); fs.renameSync(SF + ".tmp", SF); };
const mf = ym => path.join(D, `m_${ym}.jsonl.gz`);
const months = () => { const now = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7).replace("-", ""), o = []; for (let y = 2000; y <= +now.slice(0, 4); y++) for (let m = 1; m <= 12; m++) { const k = `${y}${String(m).padStart(2, "0")}`; if (k <= now) o.push(k); } return o; };
if (mode === "seed") {
  fs.mkdirSync(D, { recursive: true }); const st = read(); st.m = st.m || {};
  const miss = new Set(months().filter(k => !st.m[k] || !fs.existsSync(mf(k)))); if (!miss.size) { console.log("수입신고: 모든 달이 있음"); process.exit(0); }
  const files = fs.existsSync(B) ? fs.readdirSync(B).filter(f => /^b_\d+\.jsonl(\.gz)?$/.test(f)) : []; if (files.length < 100) { console.log("수입신고: 예전 묶음이 모자라 채우지 않음"); process.exit(0); }
  const M = new Map([...miss].map(k => [k, []]));
  for (const f of files) { const b = fs.readFileSync(path.join(B, f)); for (const l of (/gz$/.test(f) ? zlib.gunzipSync(b) : b).toString("utf8").split("\n")) { const i = l.indexOf('"dt":"'); if (i < 0) continue; const a = M.get(l.slice(i + 6, i + 12)); if (a) a.push(l); } }
  let n = 0; for (const [k, L] of M) { const d = {}; for (const l of L) { const i = l.indexOf('"dt":"'), x = l.slice(i + 12, i + 14); d[x] = (d[x] || 0) + 1; } fs.writeFileSync(mf(k), zlib.gzipSync(L.join("\n") + (L.length ? "\n" : ""))); st.m[k] = { n: L.length, at: "", d }; n += L.length; }
  st.same = false; save(st); console.log(`수입신고: ${M.size}개월 ${n.toLocaleString()}건을 예전 묶음에서 채움`);
} else if (mode === "use") {
  const st = read(), all = months(), have = all.filter(k => st.m && st.m[k] && fs.existsSync(mf(k)));
  if (have.length < all.length - 1) { console.log(`수입신고: ${have.length}/${all.length}개월뿐이라 예전 묶음 사용`); process.exit(0); }
  const sum = have.reduce((s, k) => s + st.m[k].n, 0); if (sum < (st.total || 0) * 0.98) { console.log(`수입신고: ${sum}/${st.total}건으로 모자라 예전 묶음 사용`); process.exit(0); }
  st.complete = true; save(st); console.log(`수입신고: 달별 자료 ${sum.toLocaleString()}건 사용 · 식약처 전체 ${(st.total || 0).toLocaleString()}건`);
} else if (mode === "run") {
  const t0 = Date.now(), p = spawn(process.execPath, [path.join(E, "엔진", "fetch_import_month.js"), ...rest], { stdio: "inherit" }); let cut = false;
  const tm = setTimeout(() => { cut = true; p.kill(); }, +lim * 60e3);
  p.on("exit", code => { clearTimeout(tm); const st = read();
    if (cut) { st.calls = Math.min(9000, (st.calls || 0) + Math.round((Date.now() - t0) / 1000)); save(st); console.log(`::warning::수입신고: 정부 서버가 느려 ${lim}분에서 멈춤, 받은 데까지 쓰고 다음에 이어 받음`); process.exit(0); }
    if (!code) { st.same = !!st.complete; save(st); }
    process.exit(code || 0); });
} else if (mode === "recent") {
  const { classifyPage: classify } = require(path.resolve(E, "엔진", "fetch_import_history.js"));
  const k0 = JSON.parse(fs.readFileSync(path.join(E, "엔진", "api_keys.json"), "utf8")).data_go_kr, KEY = /%/.test(k0) ? k0 : encodeURIComponent(k0);
  const U = `http://apis.data.go.kr/1471000/IprtFoodPrdtKoreanLabelingText/getIprtFoodPrdtKoreanLabelingText?serviceKey=${KEY}&type=json`, PER = 500, END = Date.now() + +lim * 60e3, N = +rest[0] || 7;
  const kst = ms => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10), t = s => String(s == null ? "" : s).trim().replace(/\s+/g, " "), st = read(); st.m = st.m || {};
  if (st.day !== kst(Date.now())) { st.day = kst(Date.now()); st.calls = 0; } st.calls = Math.max(st.calls || 0, 3000); // 같은 키를 PC도 써서 3,000번은 남겨 둠
  // fetch_import_month.js 의 row 와 같은 모양이어야 함
  const row = r => { const rk = classify(r), d0 = t(r.DCL_PRDUCT_SE_CD_NM); return { dcl: d0, k: rk || (d0 === "건강기능식품" ? "건기식" : d0 === "식품첨가물" ? "첨가물" : /기구|용기|포장/.test(d0) ? "기구·용기" : "일반식품"), rw: rk ? 1 : 0, dt: t(r.PROCS_DTM), exp: t(r.EXPIRDE_DTM), itm: t(r.ITM_NM), ko: t(r.PRDUCT_KOREAN_NM), en: t(r.PRDUCT_NM), mc: t(r.MNF_NTNCD_NM), xc: t(r.XPORT_NTNCD_NM), mf: t(r.OVSMNFST_NM), im: t(r.BSN_OFC_NAME), raw: rk ? t(r.IRDNT_NM).slice(0, 300) : "" }; };
  const call = async q => { for (let i = 0; i < 3 && Date.now() < END && st.calls < 9000; i++) { st.calls++; try { const j = await (await fetch(U + q, { signal: AbortSignal.timeout(60000) })).json(); if (j && j.body && j.body.totalCount != null) return j.body; } catch (_) {} await new Promise(r => setTimeout(r, 2000 * (i + 1))); } return null; };
  (async () => {
    let ok = 0, add = 0; const bad = [];
    for (let i = 0; i < N; i++) {
      const day = kst(Date.now() - i * 864e5).replace(/-/g, ""), ym = day.slice(0, 6), dd = day.slice(6), rng = `&procsDtmStart=${day}&procsDtmEnd=${day}`;
      if (!st.m[ym] || !fs.existsSync(mf(ym))) { bad.push(day); continue; }
      const first = await call(`&numOfRows=${PER}&pageNo=1${rng}`); if (!first) { bad.push(day); continue; }
      const n = first.totalCount, pages = [first.items || []]; let next = 2; const last = Math.ceil(n / PER);
      await Promise.all([0, 1, 2, 3].map(async () => { while (next <= last) { const p = next++, x = await call(`&numOfRows=${PER}&pageNo=${p}${rng}`); pages[p - 1] = x ? x.items || [] : null; } }));
      const L = pages.includes(null) ? [] : pages.flat().map(w => JSON.stringify(row(w.item || w))); // 하나라도 못 받은 날은 전에 받은 것을 그대로 둠
      if (pages.includes(null) || L.length !== n || !L.every(l => l.includes(`"dt":"${day}"`))) { bad.push(day); continue; }
      const old = zlib.gunzipSync(fs.readFileSync(mf(ym))).toString("utf8").split("\n").filter(Boolean), keep = old.filter(l => !l.includes(`"dt":"${day}"`)), all = keep.concat(L);
      fs.writeFileSync(mf(ym) + ".tmp", zlib.gzipSync(all.join("\n") + (all.length ? "\n" : ""))); fs.renameSync(mf(ym) + ".tmp", mf(ym));
      const m = st.m[ym]; m.d = m.d || {}; if (L.length) m.d[dd] = L.length; else delete m.d[dd]; m.n = all.length; add += all.length - old.length; ok++; save(st);
    }
    if (ok) st.at = new Date().toISOString(); save(st);
    console.log(`수입신고: 최근 ${N}일 중 ${ok}일 받음 · ${add >= 0 ? "+" : ""}${add}건 · 오늘 호출 ${st.calls}(3,000번 쓴 것으로 시작)`);
    if (bad.length) console.log(`::warning::수입신고: ${bad.join(", ")} 못 받음, 전에 받은 것 유지`);
  })();
} else { console.error("사용법 확인"); process.exit(1); }
