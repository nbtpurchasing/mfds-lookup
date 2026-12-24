// 캐나다 허가 건강제품(LNHPD)의 원료: 정부 공개 API
//   node ca_fetch.js full  <ca_base.json.gz>              모든 제품을 하나씩(한 달에 한 번, 놓친 것 맞추기)
//   node ca_fetch.js daily <해외기준 폴더> [기준 gz]      제품 목록 전체(15초)를 받아 새로 허가·수정된 제품만 원료를 다시 받고 ca.json 을 만듦
// ca.json 의 수: 지금 허가가 살아 있고 동종요법이 아닌 제품만 셈. 취소된 제품과 동종요법은 따로 셈
const fs = require("fs"), path = require("path"), zlib = require("zlib"), B = "https://health-products.canada.ca/api/natural-licences/", S = ms => new Promise(r => setTimeout(r, ms)), today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const load = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString("utf8")), save = (f, o) => fs.writeFileSync(f, zlib.gzipSync(JSON.stringify(o), { level: 9 }));
async function get(u, ms = 60000) { for (let t = 0; ; t++) try { const r = await fetch(B + u, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error("응답 " + r.status); return await r.json(); } catch (e) { if (t >= 4) throw new Error(u.slice(0, 60) + " " + e.message); await S(3000 * (t + 1)); } }
async function list() { const L = await get("productlicence/?lang=en&type=json", 170000), M = {}; for (const x of L) M[x.lnhpd_id] = [x.licence_date || "", x.revised_date || "", x.flag_product_status, /homeopathic/i.test(x.sub_submission_type_desc || "") || /HM/i.test(x.licence_number || "") ? 1 : 0]; if (Object.keys(M).length < 100000) throw new Error("캐나다 제품 목록이 너무 짧음"); return M; }
const stamp = r => r[0] + "|" + r[1];
async function full(f) {
  // 쪽 번호로 받으면 서버가 순서를 바꿔 줘서 제품 8개 중 1개꼴로 원료가 빠졌음(12-24 확인) → 제품마다 하나씩 받음. 1분마다 .part 에 저장해 끊겨도 이어받음(사흘 지난 것은 버림)
  const part = f + ".part", old = fs.existsSync(part) && Date.now() - fs.statSync(part).mtimeMs < 3 * 864e5 ? load(part) : null, by = old && old.by === "id" ? old : null;
  const P = await list(), names = by ? by.names : [], ix = new Map(names.map((k, i) => [k, i])), ing = by ? by.ing : {}, st = by ? by.st : {}, full = by ? by.full : today(), all = Object.keys(P), todo = all.filter(id => st[id] !== stamp(P[id])); let q = 0, last = Date.now(); if (by) console.log("이어받음: 남은 제품 " + todo.length);
  await Promise.all(Array.from({ length: 8 }, async () => { while (q < todo.length) { const id = todo[q++], j = await get("medicinalingredient/?lang=en&type=json&id=" + id); ing[id] = [...new Set((j.data || j).filter(x => String(x.lnhpd_id) === id).map(x => (x.ingredient_name || "").trim()).filter(Boolean).map(k => { if (!ix.has(k)) { ix.set(k, names.length); names.push(k); } return ix.get(k); }))]; st[id] = stamp(P[id]); if (Date.now() - last > 60000) { last = Date.now(); console.log((all.length - todo.length + q) + "/" + all.length); save(part, { by: "id", full, names, ing, st }); } } }));
  const none = all.filter(id => !ing[id].length).length; if (none > all.length * 0.2) throw new Error("원료 없는 제품이 너무 많음 " + none);
  save(f, { full, names, ing, st }); console.log(`캐나다 전체: 제품 ${all.length}개(원료 없음 ${none}), 원료 이름 ${names.length}`); if (fs.existsSync(part)) fs.unlinkSync(part);
}
async function daily(dir, seed) {
  fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, "ca_base.json.gz"), a = fs.existsSync(f) ? load(f) : null, b = seed && fs.existsSync(seed) ? load(seed) : null, X = !a || b && b.full > a.full ? b : a; if (!X) throw new Error("캐나다 기준 자료가 없음");
  const P = await list(), ix = new Map(X.names.map((k, i) => [k, i])), todo = Object.keys(P).filter(id => X.st[id] !== stamp(P[id])).sort((x, y) => stamp(P[y]) < stamp(P[x]) ? -1 : 1), run = todo.slice(0, 3000); let q = 0, miss = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (q < run.length) { const id = run[q++], j = await get("medicinalingredient/?lang=en&type=json&id=" + id), d = (j.data || j).filter(x => String(x.lnhpd_id) === id); if (!d.length) miss++; X.ing[id] = [...new Set(d.map(x => (x.ingredient_name || "").trim()).filter(Boolean).map(k => { if (!ix.has(k)) { ix.set(k, X.names.length); X.names.push(k); } return ix.get(k); }))]; X.st[id] = stamp(P[id]); } }));
  const low = new Map(), G = X.names.map((k, i) => { const w = k.toLowerCase().replace(/\s+/g, " "); if (!low.has(w)) low.set(w, i); return low.get(w); }), C = X.names.map(() => [0, 0, 0]); for (const id in P) for (const i of new Set((X.ing[id] || []).map(j => G[j]))) C[i][P[id][3] ? 2 : P[id][2] === 1 ? 0 : 1]++;
  const ing = X.names.map((k, i) => [k, ...C[i]]).filter(r => r[1] + r[2] + r[3]).sort((x, y) => y[1] - x[1] || y[2] - x[2] || (x[0] < y[0] ? -1 : 1)), g = path.join(dir, "ca.json"), old = fs.existsSync(g) ? JSON.parse(fs.readFileSync(g, "utf8")).ing.length : 0;
  if (ing.length < 5000 || ing.length < old * 0.95) throw new Error(`원료 이름이 갑자기 줄어 바꾸지 않음 (${old} → ${ing.length})`);
  save(f, X); const news = Object.values(P).map(r => r[0]).sort().pop(); fs.writeFileSync(g, JSON.stringify({ at: today(), v: 2, last: news, ing })); console.log(`캐나다: 제품 ${Object.keys(P).length}개, 새로·바뀐 제품 ${todo.length}개 중 ${run.length}개 받음(원료 없음 ${miss}), 원료 이름 ${ing.length}개, 가장 새 허가일 ${news}`);
}
const [, , m, x, y] = process.argv; (m === "full" ? full(x) : m === "daily" ? daily(x, y) : Promise.reject(new Error("사용법 확인"))).catch(e => { console.error("실패: " + e.message); process.exit(1); });
