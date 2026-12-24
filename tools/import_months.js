// 수입신고: 달별로 새로 받은 자료 + 아직 못 받은 달은 예전 묶음 자료로 채워 한 벌로 만든다
//   node import_months.js seed <엔진 폴더>              : 없는 달을 예전 묶음에서 채움 (다음 받기 때 식약처 건수와 맞춰 다른 날만 다시 받음)
//   node import_months.js use  <엔진 폴더>              : 모든 달이 있으면 화면 자료가 달별 자료를 쓰게 함
//   node import_months.js pcday <엔진 폴더> <분> <날수> <넘길 폴더> : PC용. 최근 며칠을 날짜별 파일로 받아 둠(GitHub에서 식약처 접속이 자주 끊겨서). seed가 더 새것이면 넣음
//   node import_months.js sync <엔진 폴더> <분> <날수> [all] : 최근 며칠과 전에 못 받은 날을 먼저 받음. all(새벽)이면 옛 달까지 견줘 식약처와 다른 날을 다시 받음
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const [, , mode, E, lim, ...rest] = process.argv;
const D = path.join(E, "데이터", "수입신고_월별"), B = path.join(E, "데이터", "수입신고"), SF = path.join(D, "_상태.json");
const read = () => fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, "utf8")) : {};
const save = s => { fs.writeFileSync(SF + ".tmp", JSON.stringify(s, null, 1)); fs.renameSync(SF + ".tmp", SF); };
const mf = ym => path.join(D, `m_${ym}.jsonl.gz`);
const months = () => { const now = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7).replace("-", ""), o = []; for (let y = 2000; y <= +now.slice(0, 4); y++) for (let m = 1; m <= 12; m++) { const k = `${y}${String(m).padStart(2, "0")}`; if (k <= now) o.push(k); } return o; };
const dtOf = l => { const i = l.indexOf('"dt":"'); return l.slice(i + 6, i + 14); };
// 하루치(day~to)를 새로 받은 L로 바꿈
const put = (st, day, to, L, at) => {
  const ym = day.slice(0, 6), inn = l => { const x = dtOf(l); return x >= day && x <= to; }, old = zlib.gunzipSync(fs.readFileSync(mf(ym))).toString("utf8").split("\n").filter(Boolean), all = old.filter(l => !inn(l)).concat(L);
  fs.writeFileSync(mf(ym) + ".tmp", zlib.gzipSync(all.join("\n") + (all.length ? "\n" : ""))); fs.renameSync(mf(ym) + ".tmp", mf(ym));
  const m = st.m[ym]; m.d = {}; for (const l of all) { const x = dtOf(l).slice(6); m.d[x] = (m.d[x] || 0) + 1; } m.n = all.length; m.at = at; if (day === to) (st.f = st.f || {})[day] = at; save(st);
  return day === to ? all.length - old.length : +(old.slice().sort().join() !== all.slice().sort().join());
};
if (mode === "seed") {
  const P = path.join(D, "_pc"); if (fs.existsSync(P) && fs.existsSync(SF)) { // PC가 받아 넘긴 날짜별 자료가 우리 것보다 새것이면 넣음
    const st = read(); let k = 0, add = 0; for (const f of fs.readdirSync(P).filter(x => /^\d{8}\.json\.gz$/.test(x))) { const day = f.slice(0, 8), v = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(P, f))).toString("utf8")); if (!st.m || !st.m[day.slice(0, 6)] || !fs.existsSync(mf(day.slice(0, 6))) || v.at <= ((st.f || {})[day] || "") || v.n !== v.rows.length || !v.rows.every(l => dtOf(l) === day)) continue; add += put(st, day, day, v.rows, v.at); st.todo = (st.todo || []).filter(x => x !== day); k++; }
    if (k) { if (!st.todo.length) st.at = new Date().toISOString(); save(st); console.log(`수입신고: PC가 받은 ${k}일 자료 넣음(${add >= 0 ? "+" : ""}${add}건)`); }
  }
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
} else if (mode === "sync" || mode === "pcday") {
  const { classifyPage: classify } = require(path.resolve(E, "엔진", "fetch_import_history.js"));
  const k0 = JSON.parse(fs.readFileSync(path.join(E, "엔진", "api_keys.json"), "utf8")).data_go_kr, KEY = /%/.test(k0) ? k0 : encodeURIComponent(k0);
  const U = `http://apis.data.go.kr/1471000/IprtFoodPrdtKoreanLabelingText/getIprtFoodPrdtKoreanLabelingText?serviceKey=${KEY}&type=json`, N = +rest[0] || 7, ALL = rest[1] === "all", T0 = Date.now(), END = T0 + +lim * 60e3, PAR = 4;
  const kst = ms => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10), t = s => String(s == null ? "" : s).trim().replace(/\s+/g, " "), st = read(); st.m = st.m || {};
  if (st.day !== kst(Date.now())) { st.day = kst(Date.now()); st.calls = 0; } st.calls = Math.max(st.calls || 0, 3000); // 같은 키를 PC도 써서 3,000번은 남겨 둠
  if (mode === "pcday") { st.m = {}; st.calls = 8000; } // PC는 한 번에 1,000번까지만
  const why = {}, note = w => { why[w] = (why[w] || 0) + 1; };
  // fetch_import_month.js 의 row 와 같은 모양이어야 함
  const row = r => { const rk = classify(r), d0 = t(r.DCL_PRDUCT_SE_CD_NM); return { dcl: d0, k: rk || (d0 === "건강기능식품" ? "건기식" : d0 === "식품첨가물" ? "첨가물" : /기구|용기|포장/.test(d0) ? "기구·용기" : "일반식품"), rw: rk ? 1 : 0, dt: t(r.PROCS_DTM), exp: t(r.EXPIRDE_DTM), itm: t(r.ITM_NM), ko: t(r.PRDUCT_KOREAN_NM), en: t(r.PRDUCT_NM), mc: t(r.MNF_NTNCD_NM), xc: t(r.XPORT_NTNCD_NM), mf: t(r.OVSMNFST_NM), im: t(r.BSN_OFC_NAME), raw: rk ? t(r.IRDNT_NM).slice(0, 300) : "" }; };
  const call = async (q, tries = 4) => { for (let i = 0; i < tries && Date.now() < END; i++) { if (st.calls >= 9000) { note("오늘 호출 한도"); return null; } st.calls++; try { const r = await fetch(U + q, { signal: AbortSignal.timeout(60000) }), x = await r.text(); let j = null; try { j = JSON.parse(x); } catch (_) {} if (j && j.body && j.body.totalCount != null) return j.body; note("서버 답 이상 " + r.status); } catch (e) { note(e.name === "TimeoutError" ? "60초 안에 답 없음" : "연결 실패 " + ((e.cause && e.cause.code) || e.name)); } await new Promise(r => setTimeout(r, 3000 * (i + 1))); } return null; };
  const each = (L, par, f) => { let i = 0; return Promise.all(Array.from({ length: par }, async () => { while (i < L.length && Date.now() < END) await f(L[i++]); })); };
  const rng = (a, b) => `&procsDtmStart=${a}&procsDtmEnd=${b}`, last = ym => String(new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(4), 0)).getUTCDate()).padStart(2, "0");
  const count = async (a, b) => { const x = await call(`&numOfRows=1&pageNo=1${rng(a, b)}`); return x ? x.totalCount : null; };
  // 하루치(또는 한 달치)를 통째로 받음. 건수가 딱 맞을 때만 돌려줌. 못 받은 쪽은 null
  const pull = async (day, PER, par, to = day) => {
    const first = await call(`&numOfRows=${PER}&pageNo=1${rng(day, to)}`); if (!first) return null;
    const n = first.totalCount, P = [first.items || []], pg = Array.from({ length: Math.max(0, Math.ceil(n / PER) - 1) }, (_, i) => i + 2);
    await each(pg, par, async p => { const x = await call(`&numOfRows=${PER}&pageNo=${p}${rng(day, to)}`); P[p - 1] = x ? x.items || [] : null; });
    if (P.length < Math.ceil(n / PER) || Array.from(P).some(x => !x)) return null;
    const L = P.flat().map(w => JSON.stringify(row(w.item || w))), inn = l => { const x = dtOf(l); return x >= day && x <= to; }; if (L.length !== n || !L.every(inn) || (n > PER && (await count(day, to)) !== n)) { note("받는 동안 건수가 바뀜"); return null; }
    return L;
  };
  // 받아서 바꿔 넣음. 다 못 받으면 전에 받은 것을 그대로 둠
  const day1 = async (day, PER, par, to = day) => {
    const L = await pull(day, PER, par, to); if (!L) return null; const ym = day.slice(0, 6), n = L.length, inn = l => { const x = dtOf(l); return x >= day && x <= to; };
    const was = zlib.gunzipSync(fs.readFileSync(mf(ym))).toString("utf8").split("\n").filter(l => l && inn(l)).length;
    // 갑자기 30% 넘게 줄거나 0건이 되면 서버가 잘못 답한 것일 수 있어, 시간을 두고 두 번 더 세어 같을 때만 바꿈
    if ((was >= 100 && n < was * 0.7) || (was && !n)) for (let i = 0; i < 2; i++) { await new Promise(r => setTimeout(r, 15000)); if ((await count(day, to)) !== n) { note("건수가 갑자기 줄어 확인 필요"); return null; } }
    return put(st, day, to, L, new Date().toISOString());
  };
  const getDays = async L => { let left = L, add = 0; const done = new Set(); for (const [per, par, days] of [[500, 2, 3], [500, 2, 1], [200, 2, 1]]) { const bad = []; const go = left; await each(go, days, async d => { if (!st.m[d.slice(0, 6)] || !fs.existsSync(mf(d.slice(0, 6)))) { bad.push(d); return; } const r = await day1(d, per, par); if (r == null) bad.push(d); else { add += r; done.add(d); } }); left = go.filter(d => bad.includes(d) || !done.has(d)); if (!left.length) break; } return { left, add }; };
  if (mode === "pcday") (async () => {
    const O = rest[1]; fs.mkdirSync(O, { recursive: true }); const days = Array.from({ length: N }, (_, i) => kst(T0 - i * 864e5).replace(/-/g, "")), F = d => path.join(O, d + ".json.gz"); let got = 0; const bad = [];
    for (const f of fs.readdirSync(O)) if (/^\d{8}\.json\.gz$/.test(f) && !days.includes(f.slice(0, 8))) fs.unlinkSync(path.join(O, f)); // 이 도구가 만든 지난 날짜 파일만 지움
    await each(days, 2, async d => {
      const v = fs.existsSync(F(d)) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(F(d))).toString("utf8")) : null, c = await count(d, d); if (c == null) { bad.push(d); return; }
      if (v && v.n === c && Date.now() - Date.parse(v.at) < 20 * 3600e3) return; if (v && v.n > 0 && c < v.n * 0.7) { await new Promise(r => setTimeout(r, 15000)); if ((await count(d, d)) !== c) { bad.push(d); return; } }
      const at = new Date().toISOString(), L = (await pull(d, 500, 2)) || (await pull(d, 500, 2)); if (!L || (v && v.n > 0 && !L.length && c)) { bad.push(d); return; }
      fs.writeFileSync(F(d) + ".tmp", zlib.gzipSync(JSON.stringify({ at, n: L.length, rows: L }))); fs.renameSync(F(d) + ".tmp", F(d)); got++;
    });
    console.log(`수입신고: 최근 ${N}일 중 새로 받은 날 ${got}일 · 못 받은 날 ${bad.length}일 · 호출 ${st.calls - 8000}번` + (got ? "" : " · 바뀐 것 없음")); if (bad.length > N / 2) process.exitCode = 1;
  })().catch(e => { console.error("수입신고 받기 실패:", e.message); process.exitCode = 1; });
  else (async () => {
    // 전체 건수부터 이상하면(서버가 잘못 답하는 때) 아무것도 바꾸지 않음
    const g0 = await call("&numOfRows=1&pageNo=1"), sum0 = Object.values(st.m).reduce((s, m) => s + m.n, 0);
    if (!g0 || g0.totalCount < sum0 * 0.9) { save(st); console.log(`::warning::수입신고: 식약처 서버 답이 이상해(${g0 ? g0.totalCount + "건" : JSON.stringify(why)}) 전에 받은 것 유지`); return; }
    // 1) 최근 며칠 + 전에 못 받은 날을 맨 먼저 받음. 못 받은 날은 적어 두고 받을 때까지 다음에 또 시도
    const near = Array.from({ length: N }, (_, i) => kst(T0 - i * 864e5).replace(/-/g, "")), want = [...new Set([...near, ...(st.todo || [])])];
    st.todo = want.slice(); save(st); const fresh = new Set(); await each(want.filter(d => Date.now() - Date.parse((st.f || {})[d] || 0) < 20 * 3600e3), 2, async d => { const c = await count(d, d); if (c != null && c === ((st.m[d.slice(0, 6)] || {}).d || {})[d.slice(6)]) fresh.add(d); else if (c === 0 && !((st.m[d.slice(0, 6)] || {}).d || {})[d.slice(6)]) fresh.add(d); }); // 건수가 같고 20시간 안에 받은 날은 건너뜀
    const r = await getDays(want.filter(d => !fresh.has(d))); st.todo = r.left; save(st);
    console.log(`수입신고: ${want.length}일 중 ${want.length - r.left.length}일 받음 · ${r.add >= 0 ? "+" : ""}${r.add}건 · ${Math.round((Date.now() - T0) / 1000)}초`);
    // 2) 새벽에는 옛 달까지 건수를 견줌. 최근 석 달은 날마다, 그 앞은 달마다. 건수가 다르면(식약처가 목록에서 내린 것 포함) 그날을 다시 받아 식약처와 똑같게 함
    if (ALL) {
      const ms = months().filter(k => st.m[k] && fs.existsSync(mf(k))).reverse(), today = kst(T0).replace(/-/g, ""), late = new Set(); let seen = 0, fixed = 0, up = 0, down = 0, fin = 0;
      const have = d => (st.m[d.slice(0, 6)].d || {})[d.slice(6)] || 0, dayList = k => Array.from({ length: +last(k) }, (_, i) => k + String(i + 1).padStart(2, "0")).filter(d => d <= today && !near.includes(d));
      // 세다가 시간이 끝나 하나도 못 고치는 일이 없게, 한 달씩 세고 다른 날을 바로 고침. 끝까지 맞춘 달만 chk를 적어 다음에는 못 한 달부터 함
      const month1 = async (k, byDay) => {
        if (!byDay) { const c = await count(k + "01", k + last(k)); if (c == null) return; seen++; if (c === st.m[k].n) { st.m[k].chk = new Date().toISOString(); fin++; return; } }
        const diff = []; let miss = 0; const L = dayList(k); let asked = 0; await each(L, 2, async d => { asked++; const c = await count(d, d); if (c == null) { miss++; return; } seen++; if (c !== have(d)) diff.push([d, c > have(d)]); });
        const lack = diff.filter(x => x[1]).map(x => x[0]); st.todo = [...new Set([...st.todo, ...lack])];
        const g = await getDays(diff.map(x => x[0])); st.todo = st.todo.filter(d => !lack.includes(d) || g.left.includes(d)); g.left.forEach(d => late.add(d)); fixed += diff.length - g.left.length; if (g.add > 0) up += g.add; else down += g.add;
        if (!g.left.length && !miss && asked === L.length) { st.m[k].chk = new Date().toISOString(); fin++; } save(st);
      };
      await each(ms.slice(0, 3), 3, k => month1(k, true));
      await each(ms.slice(3).sort((a, b) => (st.m[a].chk || "").localeCompare(st.m[b].chk || "") || b.localeCompare(a)), 3, k => month1(k, false)); save(st);
      console.log(`수입신고: 옛 자료 ${fin}/${ms.length}개월 맞춤 · 건수 ${seen}번 확인 · 다른 ${fixed}일 다시 받음(+${up} / ${down}건) · ${Math.round((Date.now() - T0) / 1000)}초`);
      // 3) 건수는 같은데 내용만 고쳐진 것도 잡으려고, 오래 안 받은 달부터 하루 600번만큼 통째로 다시 받아 견줌
      let room = 600, turn = 0, chg = 0; for (const k of ms.slice().sort((a, b) => (st.m[a].full || "").localeCompare(st.m[b].full || "") || b.localeCompare(a))) { const need = Math.ceil(st.m[k].n / 500) + 2; if (need > room || Date.now() > END - 5 * 60e3) break; room -= need; const r1 = await day1(k + "01", 500, PAR, k + last(k)); if (r1 != null) { turn++; chg += r1; st.m[k].full = new Date().toISOString(); save(st); } }
      console.log(`수입신고: 옛 달 ${turn}개를 통째로 다시 받아 견줌 · 내용이 달라 고친 달 ${chg}개 · ${Math.round((Date.now() - T0) / 1000)}초`);
      if (fin < ms.length) console.log(`::warning::수입신고: 옛 자료 ${ms.length}개월 중 ${ms.length - fin}개월은 다 못 맞춤(최근 자료는 먼저 받음), 다음에 이어서 함`);
    }
    const x = await call("&numOfRows=1&pageNo=1"); if (x) st.total = x.totalCount;
    st.sum = Object.values(st.m).reduce((s, m) => s + m.n, 0); if (!st.todo.length) st.at = new Date().toISOString(); save(st);
    console.log(`수입신고: 보유 ${st.sum.toLocaleString()}건 / 식약처 ${(st.total || 0).toLocaleString()}건 · 오늘 호출 ${st.calls}(3,000번 쓴 것으로 시작)` + (Object.keys(why).length ? ` · 다시 시도한 이유 ${JSON.stringify(why)}` : ""));
    if (st.todo.length) console.log(`::warning::수입신고: ${st.todo.slice().sort().reverse().slice(0, 15).join(", ")} 못 받음(${st.todo.length}일), 다음에 다시 받음 · 이유 ${JSON.stringify(why)}`);
  })().catch(e => { console.error("수입신고 받기 실패:", e.message); process.exitCode = 1; });
} else { console.error("사용법 확인"); process.exit(1); }
