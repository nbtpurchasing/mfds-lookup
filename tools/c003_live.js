// 건기식 품목제조신고(C003)를 실시간 API에서 전부 다시 받아, 밤 12시에 만든 전체 파일 대신 씀
//  - 오늘 새로 신고된 제품과 없어진 제품까지 식약처와 같아짐 / 숫자가 맞지 않으면 원래 파일을 그대로 둠
// 사용: node c003_live.js <엔진 폴더> [--out 파일]
const fs = require("fs"), path = require("path");
const E = process.argv[2], OUTF = path.join(E, "데이터", "공전API", "품목제조신고.jsonl"), oi = process.argv.indexOf("--out"), OUT = oi > 0 ? process.argv[oi + 1] : OUTF;
const KEY = JSON.parse(fs.readFileSync(path.join(E, "엔진", "api_keys.json"), "utf8")).foodsafetykorea;
const S = ms => new Promise(r => setTimeout(r, ms));
async function page(a, b) {
  for (let t = 1; ; t++) {
    try { const r = await fetch(`http://openapi.foodsafetykorea.go.kr/api/${KEY}/C003/json/${a}/${b}`, { signal: AbortSignal.timeout(60000) }); const j = JSON.parse(await r.text()).C003; if (j && j.row) return j; throw new Error((j && j.RESULT && j.RESULT.MSG) || "빈 응답"); }
    catch (e) { if (t >= 6) throw e; await S(3000 * t); }
  }
}
(async () => {
  const first = await page(1, 1000), total = +first.total_count, todo = [], rows = [...first.row];
  for (let a = 1001; a <= total; a += 1000) todo.push(a);
  for (const a of todo) rows.push(...(await page(a, Math.min(a + 999, total))).row); // 같은 키로 동시에 부르면 막혀서 한 번에 하나씩
  const m = new Map(rows.map(r => [r.PRDLST_REPORT_NO, r])), old = fs.existsSync(OUTF) ? fs.readFileSync(OUTF, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l)) : [], ids = new Set(old.map(r => r.PRDLST_REPORT_NO));
  if (m.size !== total) throw new Error(`받은 ${m.size}건이 식약처 ${total}건과 다름`);
  if (old.length && total < old.length * 0.98) throw new Error(`갑자기 많이 줄어듦 (${old.length} → ${total})`);
  const add = [...m.keys()].filter(k => !ids.has(k)), del = [...ids].filter(k => !m.has(k)), pos = new Map(old.map((r, i) => [r.PRDLST_REPORT_NO, i]));
  const L = [...m.values()].sort((a, b) => (pos.get(a.PRDLST_REPORT_NO) ?? 1e9) - (pos.get(b.PRDLST_REPORT_NO) ?? 1e9));
  fs.writeFileSync(OUT, L.map(r => JSON.stringify(r)).join("\n"));
  console.log(`건기식 실시간 ${total}건 = 식약처와 같음 (새로 ${add.length}, 없어짐 ${del.length})`, add.length ? "새 제품: " + add.slice(0, 5).map(k => m.get(k).PRDLST_NM).join(", ") : "");
})().catch(e => { console.error("건기식 실시간 받기 실패, 전체 파일을 그대로 씀: " + String(e.message).split(KEY).join("***")); process.exit(1); });
