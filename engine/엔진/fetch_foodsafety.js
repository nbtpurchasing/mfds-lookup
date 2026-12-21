const fs = require("fs");
const path = require("path");
const KEY = JSON.parse(fs.readFileSync(path.join(__dirname, "api_keys.json"), "utf8")).foodsafetykorea;
const OUT_DIR = path.join(__dirname, "..", "데이터", "공전API");
const ROWS = 1000;

const SERVICES = [
  { id: "I0960", file: "기준규격.jsonl", desc: "건강기능식품의 기준 및 규격(원료별 시험항목·기준값)" },
  { id: "I-0040", file: "기능성원료인정현황.jsonl", desc: "건강기능식품 기능성 원료 인정현황" },
  { id: "I-0050", file: "개별인정형정보.jsonl", desc: "건강기능식품 개별인정형 정보" },
  { id: "I2710", file: "원료정보.jsonl", desc: "건강기능식품 원료 정보(고시형 포함)" },
  { id: "I0760", file: "품목분류.jsonl", desc: "건강기능식품 품목 분류(고시형/개별인정형)" }
];

if (process.argv.includes("--only-c003")) SERVICES.length = 0;
if (process.argv.includes("--with-c003") || process.argv.includes("--only-c003")) {
  SERVICES.push({ id: "C003", file: "품목제조신고.jsonl", desc: "건강기능식품 품목제조 신고사항" });

  SERVICES.push({ id: "I0490", file: "회수판매중지.jsonl", desc: "회수·판매중지 정보" });
  SERVICES.push({ id: "I2620", file: "검사부적합.jsonl", desc: "검사 부적합 정보" });
  SERVICES.push({ id: "I1220", file: "식품제조가공업.jsonl", desc: "식품제조가공업 정보(업체 주소·업종)" });
  SERVICES.push({ id: "I-0020", file: "건기식제조업.jsonl", desc: "건강기능식품 전문·벤처제조업 인허가(업체 주소·업종)" });
  SERVICES.push({ id: "I2810", file: "해외위해식품.jsonl", desc: "해외 위해식품 회수정보" });

}

async function fetchRange(service, start, end) {
  const url = `http://openapi.foodsafetykorea.go.kr/api/${KEY}/${service}/json/${start}/${end}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url);
      const body = JSON.parse(await res.text())[service];
      if (body?.row) return body;
      throw new Error(JSON.stringify(body?.RESULT || body));
    } catch (e) {
      if (attempt === 3) throw new Error(`${service} ${start}-${end} 실패: ${e.message}`);
      await new Promise(r => setTimeout(r, 1000 * attempt));
    }
  }
}

async function fetchService(s) {
  try { const { rows, n } = await require("./foodsafety_file.js").fetchFileRows(KEY, s.id); if (n > 0) { fs.writeFileSync(path.join(OUT_DIR, s.file), rows.map(r => JSON.stringify(r)).join("\n")); return { total: n, saved: n, via: "파일" }; } } catch (e) { console.log(`(파일 받기 안 됨: ${e.message} — 나눠 받기)`); }
  return fetchService0(s);
}
async function fetchService0(s) {
  const first = await fetchRange(s.id, 1, ROWS);
  const total = Number(first.total_count);
  const rows = [...first.row];
  for (let start = ROWS + 1; start <= total; start += ROWS) {
    const page = await fetchRange(s.id, start, Math.min(start + ROWS - 1, total));
    rows.push(...page.row);
  }
  fs.writeFileSync(path.join(OUT_DIR, s.file), rows.map(r => JSON.stringify(r)).join("\n"));
  return { total, saved: rows.length };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const prevMeta = fs.existsSync(path.join(OUT_DIR, "_수집정보.json")) ? JSON.parse(fs.readFileSync(path.join(OUT_DIR, "_수집정보.json"), "utf8")) : { services: {} };

  const meta = { fetchedAt: new Date().toISOString(), services: { ...prevMeta.services } };
  let failed = 0;
  for (const s of SERVICES) {
    process.stdout.write(`${s.id} (${s.desc}) 받는 중... `);
    try {
      const r = await fetchService(s);
      console.log(`${r.saved}/${r.total}건${r.via ? " (" + r.via + ")" : ""}`);
      meta.services[s.id] = { file: s.file, desc: s.desc, count: r.saved, fetchedAt: meta.fetchedAt };
    } catch (e) {

      failed++;
      console.log(`실패 — 이전 데이터 유지 (${e.message})`);
      if (prevMeta.services[s.id]) meta.services[s.id] = prevMeta.services[s.id];
    }
  }
  fs.writeFileSync(path.join(OUT_DIR, "_수집정보.json"), JSON.stringify(meta, null, 2));
  console.log(failed ? `완료(일부 서비스는 이전 데이터 유지 ${failed}건): ${OUT_DIR}` : `완료: ${OUT_DIR}`);
}

main().catch(e => { console.error("오류:", e.message); process.exit(1); });
