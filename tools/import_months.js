// 수입신고: 달별로 새로 받은 자료 + 아직 못 받은 달은 예전 묶음 자료로 채워 한 벌로 만든다
//   node import_months.js seed <엔진 폴더>              : 없는 달을 예전 묶음에서 채움 (다음 받기 때 식약처 건수와 맞춰 다른 날만 다시 받음)
//   node import_months.js use  <엔진 폴더>              : 모든 달이 있으면 화면 자료가 달별 자료를 쓰게 함
//   node import_months.js run  <엔진 폴더> <분> <light|full> [받기 인자…] : 시간 제한을 두고 받기. 정부 서버가 느린 날 전체 갱신이 막히지 않게
const fs = require("fs"), path = require("path"), zlib = require("zlib"), { spawn } = require("child_process");
const [, , mode, E, lim, kind, ...rest] = process.argv;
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
  if (kind === "light" && !read().same) { console.log("수입신고: 아직 식약처 건수와 다 맞추지 못해 새벽 회차에 이어서 함"); process.exit(0); }
  const t0 = Date.now(), p = spawn(process.execPath, [path.join(E, "엔진", "fetch_import_month.js"), ...rest], { stdio: "inherit" }); let cut = false;
  const tm = setTimeout(() => { cut = true; p.kill(); }, +lim * 60e3);
  p.on("exit", code => { clearTimeout(tm); const st = read();
    if (cut) { st.calls = Math.min(9000, (st.calls || 0) + Math.round((Date.now() - t0) / 1000)); save(st); console.log(`::warning::수입신고: 정부 서버가 느려 ${lim}분에서 멈춤, 받은 데까지 쓰고 다음에 이어 받음`); process.exit(0); }
    if (!code) { st.same = !!st.complete; save(st); }
    process.exit(code || 0); });
} else { console.error("사용법 확인"); process.exit(1); }
