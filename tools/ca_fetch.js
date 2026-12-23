// 캐나다 허가 제품(LNHPD)의 원료 이름을 정부 공개 API에서 모음: 약 84만 줄이라 매달 한 번(canada.yml)
//   node ca_fetch.js <ca.json>   (못 받은 쪽이 많거나 전보다 크게 줄면 바꾸지 않음)
const fs = require("fs"), F = process.argv[2], S = ms => new Promise(r => setTimeout(r, ms)), M = new Map(), bad = []; let tot = 0, n = 0;
async function pg(p) {
  for (let t = 0; t < 5; t++) try {
    const r = await fetch(`https://health-products.canada.ca/api/natural-licences/medicinalingredient/?lang=en&type=json&page=${p}`, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(r.status);
    const j = await r.json(); tot = j.metadata.pagination.total; for (const x of j.data) { const k = (x.ingredient_name || "").trim(); if (!k) continue; if (!M.has(k)) M.set(k, new Set()); M.get(k).add(x.lnhpd_id); } n += j.data.length; return;
  } catch (e) { await S(3000 * (t + 1)); }
  bad.push(p); if (bad.length > 200) throw new Error("캐나다 자료를 200쪽 넘게 못 받아 멈춤");
}
(async () => {
  await pg(1); if (!tot) throw new Error("캐나다 자료 첫 쪽을 못 받음"); const N = Math.ceil(tot / 100); let q = 2; await Promise.all([1, 2, 3, 4, 5].map(async () => { while (q <= N) await pg(q++); })); for (const p of bad.splice(0)) await pg(p);
  const old = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, "utf8")) : { ing: [] }, ing = [...M].map(([k, s]) => [k, s.size]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  if (bad.length || n < tot * 0.995 || ing.length < old.ing.length * 0.95) throw new Error(`캐나다 자료가 모자라 바꾸지 않음: ${n}/${tot}, 원료 ${ing.length}(전 ${old.ing.length})`);
  fs.writeFileSync(F, JSON.stringify({ at: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), tot, n, bad: 0, ing })); console.log(`캐나다: ${n}/${tot}줄, 원료 이름 ${ing.length}개`);
})().catch(e => { console.error("실패: " + e.message); process.exit(1); });
