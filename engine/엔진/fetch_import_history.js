const fs = require("fs");
const path = require("path");
const OUT = path.join(__dirname, "..", "데이터", "수입이력_원료.jsonl");
const rawKey = JSON.parse(fs.readFileSync(path.join(__dirname, "api_keys.json"), "utf8")).data_go_kr;
const KEY = /%/.test(rawKey) ? rawKey : encodeURIComponent(rawKey);
const URL0 = `http://apis.data.go.kr/1471000/IprtFoodPrdtKoreanLabelingItem/getIprtFoodPrdtKoreanLabelingItem?serviceKey=${KEY}&type=json`;
const ROWS = 100;

async function page(no) {
  for (let t = 0; t < 4; t++) {
    try { const j = await (await fetch(`${URL0}&pageNo=${no}&numOfRows=${ROWS}`)).json(); if (j && j.body) return j.body; } catch (_) {}
    await new Promise(r => setTimeout(r, 1000 * (t + 1)));
  }
  return null;
}
async function fetchAll() {
  const first = await page(1);
  if (!first) throw new Error("수입이력 API 첫 호출 실패");
  const pages = Math.ceil(first.totalCount / ROWS), all = [...(first.items || [])];
  let next = 2, failed = 0, done = 1;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next <= pages) {
      const b = await page(next++); done++;
      if (b && b.items) all.push(...b.items); else failed++;
      if (done % 200 === 0) console.log(`  ${done}/${pages} 페이지`);
    }
  }));
  return { items: all.map(i => i.item || i), total: first.totalCount, failed, pages };
}

const SAMPLE_RE = /샘플|SAMPLE|견본|외화획득|연구조사|연구용|시험용/i;
const COMBO_ITEMS = ["영양소,기능성복합제품", "복합영양소제품"];
const LIST_STYLE_ITEMS = ["기타가공품", "과.채가공품", "기타 농산가공품", "곡류가공품", "효모식품", "당류가공품", "두류가공품", "올리고당",
  "효소식품", "유함유가공품", "고형차", "기타 수산물가공품", "기타식물성유지", "땅콩 또는 견과류가공품", "덱스트린",
  "기타 식용유지가공품", "가공유지", "추출가공식품", "코코아분말", "유청단백분말", "전분가공품", "로열젤리", "당절임", "서류가공품"];
const RAW_FORM_RE = /추출|분말|파우더|농축|엑기스|엑스(?!트라)|퓨레|퓌레|펩타이드|펩티드|콜라겐|단백|효소|효모|발효|유산균|식이섬유|화이버|파이버|섬유|올리고당|덱스트린|알룰로|트레할로스|에리스리톨|이눌린|시럽|POWDER|EXTRACT|CONCENTRATE|PEPTIDE|PROTEIN|FIBER|FIBRE|PUREE/i;
const RETAIL_RE = /구미|캡슐|츄어블|쉐이크|맛|샷|스틱|젤리|음료|드링크|티백|라떼|초콜릿|쿠키|과자|캔디|크래커|바움쿠헨|소스|드레싱|케이싱|빵가루|참깨|\d+\s*(ml|mL|ML|L)\b|\(\s*\d+\s*(g|G|개|입|포|정)\s*\)|\d+\s*(정|포|캡슐|입)\b|#\d|sku/i;
const FOOD_ADDITIVE_OK_RE = /효모|이스트|전분|젤라틴|색소|레시틴|검류|검 |검$|펙틴|셀룰로|덱스트린|올리고당|스테비아|수크랄로스|에리스리톨|알룰로|감미|올레오레진|추출|농축|분말|파우더|가루|페이스트|시럽|카라멜|분유|콜라겐|YEAST|STARCH|GELATIN|PECTIN|CELLULOSE|EXTRACT|POWDER/i;
const HEALTH_FINISHED_RE = /멀티|이뮨|플러스|포르테|프리미엄|데일리|다이어트|슬림|골드|파워|IU/;
const ingredientCount = r => (r.IRDNT_NM || "").split(/[,，]/).filter(s => s.trim()).length;
const isBulk = r => /\d\s*kg/i.test(r.PRDUCT_KOREAN_NM || "");
function classify(r) {
  const d = r.DCL_PRDUCT_SE_CD_NM, itm = r.ITM_NM || "", kn = r.PRDUCT_KOREAN_NM || "", en = r.PRDUCT_NM || "";
  if (SAMPLE_RE.test(`${kn} ${en} ${itm}`)) return null;
  if (d === "건강기능식품") {
    if (COMBO_ITEMS.includes(itm) || /캡슐류/.test(r.IRDNT_NM || "")) return null;
    return isBulk(r) || (!RETAIL_RE.test(kn) && !HEALTH_FINISHED_RE.test(kn) && ingredientCount(r) <= 4) ? "건기식" : null;
  }
  if (d === "축산물") {
    if (RETAIL_RE.test(kn)) return null;
    return /유청|콜라겐|초유|유단백/.test(kn + itm) || (/치즈|분유|버터|크림/.test(kn + itm) && /파우더|분말|가루|POWDER/i.test(`${kn} ${en}`)) ? "일반식품" : null;
  }
  if (d === "식품첨가물") return FOOD_ADDITIVE_OK_RE.test(`${itm} ${kn} ${en}`) && !RETAIL_RE.test(kn) && (isBulk(r) || ingredientCount(r) <= 6) ? "첨가물" : null;
  if (d === "가공식품" && LIST_STYLE_ITEMS.includes(itm) && RAW_FORM_RE.test(`${kn} ${en}`) && !RETAIL_RE.test(kn)) {
    const limit = /파우더|페이스트|분말|POWDER|PASTE/i.test(`${kn} ${en}`) ? 6 : 4;
    return isBulk(r) || ingredientCount(r) <= limit ? "일반식품" : null;
  }
  return null;
}

function classifyPage(r) { const k = classify(r); if (k) return k; const kn = r.PRDUCT_KOREAN_NM || "", en = r.PRDUCT_NM || "", itm = r.ITM_NM || ""; if (r.DCL_PRDUCT_SE_CD_NM === "식품첨가물" && !SAMPLE_RE.test(`${kn} ${en} ${itm}`) && !RETAIL_RE.test(kn)) return "첨가물"; return null; }
module.exports = { classify, classifyPage };
if (require.main === module) (async () => {
  console.log("수입이력(제품별 한글표시사항) 받는 중… (약 15만 건, 몇 분)");
  const { items, total, failed, pages } = await fetchAll();
  console.log(`받음 ${items.length} / ${total}건`, failed ? `(실패 ${failed}페이지)` : "");

  if (failed > pages * 0.05 && fs.existsSync(OUT)) { console.log("실패 페이지가 많아 이전 수입이력 파일을 유지"); return; }

  const t = s => String(s || "").trim().replace(/\s+/g, " ");
  const rows = items.map(r => { const rk = classify(r); const d0 = t(r.DCL_PRDUCT_SE_CD_NM); return { dcl: d0, k: rk || (d0 === "건강기능식품" ? "건기식" : d0 === "식품첨가물" ? "첨가물" : /기구|용기|포장/.test(d0) ? "기구·용기" : "일반식품"), rw: rk ? 1 : 0, dt: t(r.PROCS_DTM), exp: t(r.EXPIRDE_DTM), itm: t(r.ITM_NM), ko: t(r.PRDUCT_KOREAN_NM), en: t(r.PRDUCT_NM), mc: t(r.MNF_NTNCD_NM), xc: t(r.XPORT_NTNCD_NM), mf: t(r.OVSMNFST_NM), im: t(r.BSN_OFC_NAME), raw: rk ? t(r.IRDNT_NM).slice(0, 300) : "" }; }).sort((x, y) => y.dt.localeCompare(x.dt));
  fs.writeFileSync(OUT, rows.map(r => JSON.stringify(r)).join("\n") + "\n");
  console.log(`수입이력 ${rows.length}건 저장(신고 1건=1줄, 원료성 ${rows.filter(x => x.rw).length}건) → ${OUT}`);
})().catch(e => { console.error("수입이력 수집 실패(이전 파일 유지):", e.message); process.exitCode = 1; });
