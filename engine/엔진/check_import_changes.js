const fs = require("fs");
const path = require("path");
const DATA_DIR = path.join(__dirname, "..", "데이터");
const SNAPSHOT_PATH = path.join(DATA_DIR, "수입허용현황_스냅샷.json");
const LOG_PATH = path.join(DATA_DIR, "수입허용현황_변경이력.log");

const KEY = (k => /%[0-9A-F]{2}/i.test(k) ? k : encodeURIComponent(k))(JSON.parse(fs.readFileSync(path.join(__dirname, "api_keys.json"), "utf8")).data_go_kr);
const ROWS = 100;
const BASE = "http://apis.data.go.kr/1471000/NatnIprtFoodPrdlstInfoService/getNatnIprtFoodPrdlstInfoInq";

async function fetchPage(pageNo) {
  const url = `${BASE}?serviceKey=${KEY}&pageNo=${pageNo}&numOfRows=${ROWS}&type=json`;
  let res; for (let t = 1; ; t++) { try { res = await fetch(url); break; } catch (e) { if (t >= 5) throw e; await new Promise(r => setTimeout(r, 3000 * t)); } }
  const text = await res.text();
  try { return JSON.parse(text); } catch (e) { console.error(`page ${pageNo} parse fail`); return null; }
}

function keyOf(r) {
  return `${r.NATN_CD_NM}|||${r.PRDLST_CD_NM}|||${r.NATN_IPRT_PRDLST_MNG_CD_NM}`;
}

async function fetchAll() {
  const first = await fetchPage(1);
  if (!first || !first.body) throw new Error("초기 호출 실패: " + JSON.stringify(first));
  const total = first.body.totalCount;
  const totalPages = Math.ceil(total / ROWS);
  const all = [...(first.body.items || [])];
  for (let p = 2; p <= totalPages; p++) {
    const data = await fetchPage(p);
    if (data && data.body && data.body.items) all.push(...data.body.items);
    else { await new Promise(r => setTimeout(r, 500)); const retry = await fetchPage(p); if (retry?.body?.items) all.push(...retry.body.items); }
  }
  if (all.length < total) throw new Error(`${total}건 중 ${all.length}건만 받음`);
  return all;
}

async function main() {
  console.log("최신 데이터 받는 중...");
  const current = await fetchAll();
  console.log("받음:", current.length, "건");

  let previous = [];
  if (fs.existsSync(SNAPSHOT_PATH)) {
    previous = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8"));
  } else {
    console.log("이전 스냅샷 없음 — 이번이 최초 저장입니다. 변경사항 비교는 다음 실행부터 가능합니다.");
  }

  const prevKeys = new Set(previous.map(keyOf));
  const currKeys = new Set(current.map(keyOf));

  const added = current.filter(r => !prevKeys.has(keyOf(r)));
  const removed = previous.filter(r => !currKeys.has(keyOf(r)));

  const timestamp = new Date().toISOString();
  const lines = [];
  lines.push(`\n===== ${timestamp} 확인 (이전 ${previous.length}건 → 현재 ${current.length}건) =====`);

  if (previous.length === 0) {
    lines.push("(최초 실행 — 비교 대상 없음)");
  } else if (added.length === 0 && removed.length === 0) {
    lines.push("변경사항 없음.");
  } else {
    if (added.length) {
      lines.push(`[신규 추가 ${added.length}건]`);
      added.forEach(r => lines.push(`  + ${r.NATN_CD_NM} | ${r.PRDLST_CD_NM} | ${r.NATN_IPRT_PRDLST_MNG_CD_NM}`));
    }
    if (removed.length) {
      lines.push(`[삭제/변경 ${removed.length}건]`);
      removed.forEach(r => lines.push(`  - ${r.NATN_CD_NM} | ${r.PRDLST_CD_NM} | ${r.NATN_IPRT_PRDLST_MNG_CD_NM}`));
    }
  }

  const output = lines.join("\n");
  console.log(output);
  fs.appendFileSync(LOG_PATH, output + "\n");
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(current));
  console.log("\n스냅샷 갱신 완료. 변경이력은 수입허용현황_변경이력.log 에 누적 저장됩니다.");
}

main().catch(e => { console.error("오류:", e.message); process.exit(1); });
