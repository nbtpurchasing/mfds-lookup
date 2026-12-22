const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..");

const OUTS = require("./share_targets").filter(d => fs.existsSync(d)).map(d => path.join(d, "자료", "검색데이터"));
const OUT = OUTS[0];
const REL = path.join(ROOT, "원본자료", "관련고시");

const readJSON = p => JSON.parse(fs.readFileSync(p, "utf8").replace(/^﻿/, ""));

const kst = d => new Date(new Date(d).getTime() + 9 * 3600e3).toISOString().slice(0, 10);

const NORM = (() => { for (const d of require("./share_targets")) { const h = path.join(d, "원료 통합조회.html"); if (!fs.existsSync(h)) continue; const s = fs.readFileSync(h, "utf8"), pick = re => (s.match(re) || [])[0]; const L = pick(/^const LETTER = .*$/m), I = pick(/^const INI = .*$/m), S = pick(/^const soften = .*$/m), N = pick(/^const norm = .*$/m); if (L && I && S && N) return new Function(`${L}\n${I}\n${S}\n${N}\nreturn norm;`)(); } return null; })();
const readLines = p => require("./gz").read(p).replace(/^﻿/, "").split(/\r?\n/);

function writeJS(name, varName, data, asParse, extra = "") {
  const content = (asParse ? `window.${varName}=JSON.parse(${JSON.stringify(JSON.stringify(data))});\n` : `window.${varName}=${JSON.stringify(data)};\n`) + extra;
  let n = 0;
  for (const dir of OUTS) {
    const p = path.join(dir, name);
    if (fs.existsSync(p) && fs.readFileSync(p, "utf8") === content) continue;
    fs.writeFileSync(p, content); n++;
  }
  console.log(`  ${name}: ${n ? `${(content.length / 1024 / 1024).toFixed(1)}MB 저장 (${n}곳)` : "변경 없음"}`);
}

OUTS.forEach(d => fs.mkdirSync(d, { recursive: true }));

const gj = readJSON(path.join(ROOT, "원본자료", "건강기능식품공전_고시정보.json"));
const related = [];
for (const doc of fs.readdirSync(REL)) for (const st of ["시행중", "시행예정"]) {
  const p = path.join(REL, doc, st, "_정보.json");
  if (fs.existsSync(p)) { const j = readJSON(p); related.push({ key: doc, stage: st, name: j.행정규칙명 || j.법령명, no: j.발령번호 || j.공포번호, eff: j.시행일자 }); }
}
const api = readJSON(path.join(ROOT, "데이터", "공전API", "_수집정보.json"));
writeJS("정보.js", "INFO", {
  gongjeon: { name: gj.행정규칙명, no: gj.발령번호, eff: gj.시행일자 },
  related,
  apiFetched: kst(api.fetchedAt)
});

const mats = readLines(path.join(ROOT, "데이터", "원료DB.jsonl")).filter(Boolean).map(l => {
  const r = JSON.parse(l);
  return [r.source, r.status, r.id, r.name, r.aliases, r.latin, r.part, r.condition];
});
const specs = {};
for (const l of readLines(path.join(ROOT, "데이터", "공전API", "기준규격.jsonl")).filter(Boolean)) {
  const r = JSON.parse(l);
  (specs[r.PC_KOR_NM] = specs[r.PC_KOR_NM] || []).push([r.T_KOR_NM, r.SPEC_VAL_SUMUP || r.SPEC_VAL, r.SORC || ""]);
}
writeJS("원료.js", "MAT", { cols: ["source", "status", "id", "name", "aliases", "latin", "part", "condition"], rows: mats, specs });

const TSHAPE = new Map(); { const p = path.join(ROOT, "데이터", "원문표모양.tsv"); if (fs.existsSync(p)) for (const l of fs.readFileSync(p, "utf8").split("\n")) { const i = l.indexOf("\t"); if (i > 0) TSHAPE.set(l.slice(0, i), l.slice(i + 1).trimEnd()); } }
const tblKey = L => { let h = 0x811c9dc5; const s = L.join("\n"); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36) + "_" + s.length.toString(36); };
const shapeOf = texts => { const o = {}; let run = []; const end = () => { if (run.length) { const k = tblKey(run), v = TSHAPE.get(k); if (v) o[k] = v; run = []; } }; for (const x of texts) { for (const l of x.split("\n")) { const t = l.trim(); if (t.startsWith("|")) run.push(t); else end(); } end(); } return Object.keys(o).length ? `window.TSP=Object.assign(window.TSP||{},${JSON.stringify(o)});\n` : ""; };

const GJ = path.join(ROOT, "데이터", "공전원문");
const docs = [];
const add = (group, rel) => {
  const p = path.join(GJ, rel);
  const text = fs.readFileSync(p, "utf8").replace(/^﻿/, "").replace(/^\[제[34]\.[^\]]*\]\n/, "");
  const base = path.basename(rel, ".txt");
  const m = base.match(/^([\d-]+)_(.*)$/);
  docs.push({ g: group, c: m ? m[1] : "", t: m ? m[2] : base.replace(/^\d+_/, ""), x: text });
};
add("총칙·공통기준", "01_총칙.txt");
add("총칙·공통기준", "02_공통기준및규격.txt");
const sortCode = (a, b) => a.split(/[-_]/).map(Number).reduce((s, v, i) => s || v - (+b.split(/[-_]/)[i] || 0), 0);
for (const f of fs.readdirSync(path.join(GJ, "03_개별기준및규격")).sort((a, b) => sortCode(a, b))) add(f.startsWith("0_") ? "개별기준 · 개요" : f.startsWith("1-") ? "개별기준 · 영양성분" : "개별기준 · 기능성 원료", path.join("03_개별기준및규격", f));
for (const f of fs.readdirSync(path.join(GJ, "04_시험법")).sort((a, b) => sortCode(a, b))) add("시험법", path.join("04_시험법", f));
for (const f of fs.readdirSync(GJ).filter(f => /^별표\d/.test(f)).sort()) add("별표", f);
add("개정·부칙", "00_개정연혁및부칙.txt");
add("개정·부칙", "05_재검토기한.txt");

docs.forEach(d => { if (d.t) d.t = d.t.replace(/^\d+_/, ""); });
writeJS("공전.js", "GJ", docs, false, shapeOf(docs.map(d => d.x)));

{
  const dir = path.join(REL, "식품공전", "시행중");
  const xlsx = fs.readdirSync(dir).find(f => f.endsWith(".xlsx"));
  if (xlsx) {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), "pest_"));
    execFileSync("powershell", ["-NoProfile", "-Command",
      `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::OpenRead('${path.join(dir, xlsx)}'); foreach($n in 'xl/sharedStrings.xml','xl/worksheets/sheet1.xml'){ $e=$z.GetEntry($n); [IO.Compression.ZipFileExtensions]::ExtractToFile($e, (Join-Path '${work}' ([IO.Path]::GetFileName($n))), $true) }; $z.Dispose()`]);
    const ssXml = fs.readFileSync(path.join(work, "sharedStrings.xml"), "utf8");
    const strings = [...ssXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => [...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(t => t[1]).join("")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'"));
    const sheet = fs.readFileSync(path.join(work, "sheet1.xml"), "utf8");
    fs.rmSync(work, { recursive: true, force: true });
    const cellVal = c => {
      const v = (c.match(/<v>([^<]*)<\/v>/) || [])[1];
      if (v == null) return "";
      return /t="s"/.test(c) ? strings[+v] : v;
    };
    const rows = [];
    let note = "";
    for (const m of sheet.matchAll(/<row [^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = {};
      for (const c of m[2].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) cells[c[1]] = cellVal(`<c ${c[2]}>${c[3] || ""}</c>`);
      if (+m[1] === 1) note = cells.A || "";
      if (+m[1] <= 6) continue;
      if (cells.A && cells.C) rows.push([cells.A, cells.B || "", cells.C, cells.D || ""]);
    }

    const pests = [], pIdx = new Map(), foods = [], fIdx = new Map();
    const id = (arr, map, key, val) => { if (!map.has(key)) { map.set(key, arr.length); arr.push(val); } return map.get(key); };
    const packed = rows.map(([ko, en, food, val]) => [id(pests, pIdx, ko + "|" + en, [ko, en]), id(foods, fIdx, food, food), val]);
    const info = readJSON(path.join(dir, "_정보.json"));
    const eff = String(info.시행일자).replace(/^(\d{4})(\d{2})(\d{2})$/, (_, y, m, d) => `${y}.${+m}.${+d}.`);
    writeJS("농약.js", "PEST", { note, source: `「${info.행정규칙명}」 제${info.발령번호}호 [별표 4] (시행 ${eff})`, pests, foods, rows: packed });
  } else {

    const txt = fs.readdirSync(dir).find(f => /\[별표 4\].*농약/.test(f) && f.endsWith(".txt"));
    if (!txt) { console.log("  농약 엑셀·[별표 4] 원문 없음 — 농약.js 건너뜀"); }
    else {
      const rows = parsePestAnnex(fs.readFileSync(path.join(dir, txt), "utf8"));
      const pests = [], pIdx = new Map(), foods = [], fIdx = new Map();
      const id = (arr, map, key, val) => { if (!map.has(key)) { map.set(key, arr.length); arr.push(val); } return map.get(key); };
      const packed = rows.map(([ko, en, food, val]) => [id(pests, pIdx, ko + "|" + en, [ko, en]), id(foods, fIdx, food, food), val]);
      const info = readJSON(path.join(dir, "_정보.json"));
      const eff = String(info.시행일자).replace(/^(\d{4})(\d{2})(\d{2})$/, (_, y, m, d) => `${y}.${+m}.${+d}.`);
      writeJS("농약.js", "PEST", { note: "식품공전 [별표 4] 원문에서 추출 · † = 수출국 요청으로 설정된 기준", source: `「${info.행정규칙명}」 제${info.발령번호}호 [별표 4] (시행 ${eff})`, pests, foods, rows: packed });
      console.log(`  농약.js: [별표 4] 원문에서 ${pests.length}종 ${rows.length}건`);
    }
  }
}

let MAT_CACHE;
function readOurImportMaterials() { const all = readAllMaterials(); if (!all) return null; const o = all.filter(x => x.imp); o.asOf = all.asOf; return o; }

function readAllMaterials() {
  if (MAT_CACHE !== undefined) return MAT_CACHE;

  const sapP = path.join(ROOT, "데이터", "우리자재_SAP.json");
  if (fs.existsSync(sapP)) {
    try {
      const j = readJSON(sapP), age = (Date.now() - Date.parse(j.at)) / 86400e3;
      if (age <= 7 && j.rows && j.rows.length) {
        const out = j.rows.map(r => ({ code: r.code, name: r.name, co: r.co, hay: [r.name, r.en, r.sapName].filter(Boolean).join(" ").replace(/\s+/g, " ").trim(), imp: /수입원료/.test(r.grp), end: /단종/.test(r.st), en: r.en || "", sap: r.sapName || "", type: r.type || "", made: r.created || "" }));
        out.asOf = `SAP ${kst(j.at)}`; out.src = "SAP ZNSDR3010";
        return (MAT_CACHE = out);
      }
    } catch (e) { console.log("  SAP 자재 파일 읽기 실패 — 엑셀로 대신:", e.message); }
  }
  const dir = "/없음";
  let f; try { f = fs.readdirSync(dir).filter(x => /^NBT자재마스터리스트.*\.xlsx$/i.test(x) && !x.startsWith("~$")).sort().pop(); } catch (e) { f = null; }
  if (!f) { console.log("  자재마스터 없음 — 우리 자재 표시 생략"); return (MAT_CACHE = null); }
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "mm_"));
  try {
    fs.copyFileSync(path.join(dir, f), path.join(work, "m.xlsx"));
    execFileSync("powershell", ["-NoProfile", "-Command", `Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::OpenRead('${path.join(work, "m.xlsx")}'); foreach($n in 'xl/sharedStrings.xml','xl/worksheets/sheet1.xml'){ $e=$z.GetEntry($n); [IO.Compression.ZipFileExtensions]::ExtractToFile($e, (Join-Path '${work}' ([IO.Path]::GetFileName($n))), $true) }; $z.Dispose()`]);
    const dec = s => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    const ss = [...fs.readFileSync(path.join(work, "sharedStrings.xml"), "utf8").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => dec([...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(t => t[1]).join("")));
    const sh = fs.readFileSync(path.join(work, "sheet1.xml"), "utf8");
    const out = [];
    for (const m of sh.matchAll(/<row [^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
      if (m[1] === "1") continue;
      const o = {};
      for (const c of m[2].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const v = (c[3] || "").match(/<v>([^<]*)<\/v>/); o[c[1]] = v ? (/t="s"/.test(c[2]) ? ss[+v[1]] : dec(v[1])) : ""; }
      if (!/원료/.test(o.E || "")) continue;
      const name = [o.AO, o.AT, o.G].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
      out.push({ code: o.F, name: (o.AO || o.G || "").replace(/\s+/g, " ").trim(), co: o.AY || "", hay: name, imp: /수입원료/.test(o.I || ""), end: /단종/.test(o.U || "") });
    }
    out.asOf = f.match(/(\d{8})/) ? f.match(/(\d{8})/)[1] : "";
    return (MAT_CACHE = out);
  } finally { try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) {   } }
}

const IMP_EN = { 강낭콩: ["kidney bean"], 팥: ["adzuki", "red bean"], 동부: ["cowpea"], 밀: ["wheat"], 기장: ["millet"], 체리: ["cherry", "acerola cherry"], 포도: ["grape"], 블루베리: ["blueberry", "vaccinium"], 키위: ["kiwi"], 망고: ["mango"], 리치: ["lychee", "litchi"], 브로콜리: ["broccoli"], 당근: ["carrot"], 오렌지: ["orange"], 레몬: ["lemon"], 호두: ["walnut"], 파: [], 호박: ["pumpkin"], 서양호박: ["zucchini"], 후추: ["black pepper", "piper nigrum"], 흑후추: ["black pepper", "piper nigrum"], 흰후추: ["white pepper"], 백미후추: ["white pepper"], 감: ["persimmon"], 우엉: ["burdock", "arctium"], 자주양배추: ["red cabbage"], 콜리플라워: ["cauliflower"],
  구연산: ["citric acid"], 구연산무수: ["citric acid anhydrous"], 구연산결정: ["citric acid monohydrate"], 글리신: ["glycine"], 코코아분말: ["cocoa powder", "cocoa processed"], 덱스트린: ["dextrin"], 비타민C: ["vitamin c", "ascorbic acid"], 인산: ["phosphoric acid"], 아세설팜칼륨: ["acesulfame"], 카복시메틸셀룰로스나트륨: ["carboxymethyl", "cmc"], 규조토: ["diatom"], "D-자일로오스": ["xylose"], 파프리카추출색소: ["paprika"], 펙틴: ["pectin"], 효모추출물: ["yeast extract"], 트랜스글루타미나아제: ["transglutaminase"], 자당지방산에스테르: ["sucrose ester", "sucrose fatty acid"], 설탕: ["sugar", "sucrose"], 갈색설탕: ["brown sugar"], 물엿: ["corn syrup", "glucose syrup"], 당절임: [],
  유청: ["whey"], 유당: ["lactose"], 분유: ["milk powder"], 유단백가수분해식품: ["milk protein hydrolysate", "casein hydrolysate"], 치즈: ["cheese"], 자연치즈: ["cheese"], 가공치즈: ["cheese"], 버터: ["butter"], 버터유: ["buttermilk"], 유크림: ["cream powder"], 가공유크림: ["cream powder"], 산양유: ["goat milk"], 조제유: ["infant formula"], 난황분: ["egg yolk"], 난황액: ["egg yolk"], 난백분: ["egg white", "albumen"], 난백액: ["egg white"], 전란분: ["whole egg"], 전란액: ["whole egg"], 어유: ["fish oil", "fishoil"] };
function matchOurMaterials(item, ours) {
  const parts = item.split("(")[0].split("/").map(s => s.trim().replace(/류$/, "")).filter(Boolean);
  const ADDITIVE = /산$|에스테르|덱스트린|비타민|칼륨|나트륨|규조토|색소|펙틴|글리신|자일로오스|아제$|설탕|물엿/;
  const hits = new Map();
  for (const ko of parts) {
    const en = IMP_EN[ko] || IMP_EN[item.split("(")[0]] || [];
    const koRe = ADDITIVE.test(ko)
      ? new RegExp(`(^|[^가-힣])${ko.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^가-힣]|$)`)
      : (ko.length >= 2 ? new RegExp(ko.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?!스틴|버베나|그라스|밤)") : null);
    for (const o of ours) {
      if (/향|flavo/i.test(o.hay)) continue;
      if (!ADDITIVE.test(ko) && /오일|\boil\b|\bEO\b|essential/i.test(o.hay)) continue;
      const low = o.hay.toLowerCase();
      if ((koRe && koRe.test(o.hay)) || en.some(w => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(low))) hits.set(o.code, o);
    }
  }
  return [...hits.values()];
}

function parsePestAnnex(text) {
  const out = []; let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (/^\*\s*주\s*\d/.test(l)) break;
    const h = l.match(/^\((\d+)\)\s*([^(\[]+?)\s*[(\[](.+)[)\]]\s*$/);
    if (h) { cur = { ko: h[2].trim(), en: h[3].trim() }; continue; }
    if (!cur || !l.startsWith("|")) continue;
    for (const cell of l.split("|")) {
      const c = cell.trim(); if (!c || /^식품명/.test(c)) continue;

      const re = /(\S[^|]*?)\s?(\d+(?:\.\d+)?)([†T]*)((?:\s*\([A-Za-z]{1,3}\))*)((?:\s*\([^)]*[가-힣][^)]*\))?)(?=\s|$)/g; let m;
      while ((m = re.exec(c))) {
        const food = (m[1].trim() + (m[5] ? " " + m[5].trim() : "")).trim();
        if (!food || /^[\d.]+$/.test(food)) continue;
        out.push([cur.ko, cur.en, food, m[2] + m[3] + (m[4] ? " " + m[4].trim() : "")]);
      }
    }
  }
  return out;
}

{
  const rows = [];
  for (const l of readLines(path.join(ROOT, "데이터", "공전API", "개별인정형정보.jsonl")).filter(Boolean)) {
    const r = JSON.parse(l);
    const lo = String(r.DAY_INTK_LOWLIMIT || "").trim(), hi = String(r.DAY_INTK_HIGHLIMIT || "").trim();
    rows.push({ n: r.RAWMTRL_NM || "", no: r.HF_FNCLTY_MTRAL_RCOGN_NO || "", f: r.PRIMARY_FNCLTY || "", d: lo && hi && lo !== hi ? `${lo} ~ ${hi}` : lo || hi, c: r.IFTKN_ATNT_MATR_CN || "", src: "I-0050" });
  }
  for (const l of readLines(path.join(ROOT, "데이터", "공전API", "기능성원료인정현황.jsonl")).filter(Boolean)) {
    const r = JSON.parse(l);
    rows.push({ n: r.APLC_RAWMTRL_NM || "", no: r.HF_FNCLTY_MTRAL_RCOGN_NO || "", f: r.FNCLTY_CN || "", d: r.DAY_INTK_CN || "", c: r.IFTKN_ATNT_MATR_CN || "", co: r.BSSH_NM || "", dt: r.PRMS_DT || "", src: "I-0040" });
  }
  writeJS("개별인정.js", "INDIV", rows);
}

{
  const dir = path.join(REL, "식품첨가물공전", "시행중");
  const f = fs.readdirSync(dir).find(n => n.endsWith(".txt") && !n.startsWith("조문"));
  const lines = readLines(path.join(dir, f));
  const s = lines.findIndex(x => /^III\.\s*품목별 사용기준/.test(x.trim()));
  const e = lines.findIndex((x, i) => i > s && /^IV\.\s*품목별 성분규격/.test(x.trim()));
  const items = [];
  let cat = "", hdr = null, nutrient = "";
  for (let i = s; i < e; i++) {
    const t = lines[i].trim();
    const m = t.match(/^\d\.\s*(일반식품첨가물|가공보조제|영양강화제|혼합제제류|기구등의 살균·소독제)/);
    if (m) { cat = m[1]; hdr = null; continue; }
    if (!t.startsWith("|")) continue;
    let c = t.replace(/^\|/, "").replace(/\|$/, "").split("|").map(x => x.replace(/\s+/g, " ").trim());
    if (c.some(h => /^품목명/.test(h))) {
      hdr = c.map(h => /품목명/.test(h) ? "n" : /영양소/.test(h) ? "nut" : /정의/.test(h) ? "def" : /INS|CAS/.test(h) ? "ins" : /사용기준/.test(h) ? "use" : /주용도/.test(h) ? "p" : null);
      continue;
    }
    if (!hdr) continue;

    if (hdr[0] === "nut") { if (c.length === hdr.length) nutrient = c[0] || nutrient; else if (c.length === hdr.length - 1) c = [nutrient, ...c]; }
    const row = {};
    hdr.forEach((k, j) => { if (k) row[k] = c[j] || ""; });
    if (row.nut && !row.p) row.p = `영양강화제(${row.nut})`;
    delete row.nut;
    if (row.n) items.push({ cat, ...row });
    else if (items.length && row.use) items[items.length - 1].use += " / " + row.use;
  }
  const info = readJSON(path.join(dir, "_정보.json"));
  writeJS("첨가물.js", "ADD", { source: `「${info.행정규칙명}」 제${info.발령번호}호 III. 품목별 사용기준`, items });
}

{
  const dir = path.join(REL, "식품공전", "시행중");
  const f = fs.readdirSync(dir).find(n => /\[별표 5\]_동물용의약품/.test(n));
  if (f) {
    const rows = [];
    let drug = null;
    for (const l of readLines(path.join(dir, f))) {
      const t = l.trim();
      const m = t.match(/^\(\d+\)\s*(.+?)\s*[:：]\s*(.+)$/) || t.match(/^\(\d+\)\s*(.+)$/);
      if (m && !t.startsWith("|")) { const nm = m[1].trim(), en = (nm.match(/\(([^)]+)\)\s*$/) || [])[1] || ""; drug = { ko: nm.replace(/\([^)]*\)\s*$/, "").trim(), en, cls: m[2] ? m[2].trim() : "" }; continue; }
      if (!drug || !t.startsWith("|")) continue;

      const c = t.replace(/^\|/, "").replace(/\|$/, "").split("|").map(x => x.trim());
      for (let k = 0; k + 1 < c.length; k += 2) {
        const foods = c[k].split(/\s+/).filter(Boolean), vals = c[k + 1].split(/\s+/).filter(Boolean);
        if (!foods.length || !vals.length || /식품명/.test(c[k])) continue;
        if (foods.length === vals.length) foods.forEach((fd, j) => rows.push([drug.ko, drug.en, drug.cls, fd, vals[j]]));
        else rows.push([drug.ko, drug.en, drug.cls, c[k], c[k + 1]]);
      }
    }
    const info = readJSON(path.join(dir, "_정보.json"));
    writeJS("동물약.js", "VET", { source: `「${info.행정규칙명}」 제${info.발령번호}호 [별표 5]`, rows });
  }
}

{
  const p = path.join(ROOT, "데이터", "수입허용현황_스냅샷.json");
  if (fs.existsSync(p)) {
    const d = readJSON(p);
    const split = s => { const m = String(s || "").match(/^([^(]*)\((.*)\)$/); return m ? [m[1].trim(), m[2].trim()] : ["", String(s || "")]; };
    const all = d.map(r => { const [nc, nn] = split(r.NATN_CD_NM), [pc, pn] = split(r.PRDLST_CD_NM), [sc, sn] = split(r.NATN_IPRT_PRDLST_MNG_CD_NM); return [nn, nc, pn, pc, sc, sn]; });

    const FINISHED = /커피|케첩|맥주|과실주|위스키|초콜릿|두부|연육|메주|밀가루|곶감/;
    const DAIRY_EGG = /유청|유당|분유|유단백|치즈|버터|크림|산양유|조제유|난황|난백|전란|어유/;
    const cand = all.filter(r => (/정밀검사생략/.test(r[5]) && !FINISHED.test(r[2])) || (/식육|유가공|알가공|전자위생|동물성 식품/.test(r[5]) && DAIRY_EGG.test(r[2])));

    const ours = readOurImportMaterials();
    const rows = [], mats = [], mIdx = new Map();

    const candSet = new Set(cand);
    for (const r of all) {
      const hit = ours && candSet.has(r) ? matchOurMaterials(r[2], ours) : [];
      rows.push([...r, hit.map(o => { if (!mIdx.has(o.code)) { mIdx.set(o.code, mats.length); mats.push([o.code, o.name, o.co]); } return mIdx.get(o.code); })]);
    }
    writeJS("수입.js", "IMP", { asOf: kst(fs.statSync(p).mtime), total: all.length, ours: ours ? ours.length : 0, oursAsOf: ours ? ours.asOf : "", mats, rows });
    console.log(`  수입허용: 전체 ${rows.length}건 · 우리 수입원료 관련 ${rows.filter(x => x[6].length).length}건 (자재 ${mats.length}종)`);
  }
}

const LATEST = {};

const { classifyPage: CLS_PAGE } = require("./fetch_import_history.js");
let IMP_RAW = null, IMP_ASOF = "";
{

  const dirM = path.join(ROOT, "데이터", "수입신고_월별");
  let sttM = {}; try { sttM = JSON.parse(fs.readFileSync(path.join(dirM, "_상태.json"), "utf8")); } catch (_) {}
  const useM = !!sttM.complete;
  const dir = useM ? dirM : path.join(ROOT, "데이터", "수입신고");
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(x => (useM ? /^m_\d{6}\.jsonl(\.gz)?$/ : /^b_\d+\.jsonl(\.gz)?$/).test(x)).map(x => x.replace(/\.gz$/, "")).filter((x, i, a) => a.indexOf(x) === i).sort() : [];
  console.log(`  수입신고 자료: ${useM ? "처리월별(사이트와 건수 같음)" : "예전 묶음 파일"}`);
  if (files.length) {
    let stt = {}; try { stt = JSON.parse(fs.readFileSync(path.join(dir, "_상태.json"), "utf8")); } catch (_) {}
    const D = { dcl: [], im: [], mf: [], itm: [], c: [] }, M = { dcl: new Map(), im: new Map(), mf: new Map(), itm: new Map(), c: new Map() };
    const id = (k, s) => { let i = M[k].get(s); if (i === undefined) { i = D[k].length; D[k].push(s); M[k].set(s, i); } return i; };
    const byM = {}; IMP_RAW = [];
    for (const fn of files) for (const l of readLines(path.join(dir, fn))) {
      if (!l) continue; const r = JSON.parse(l); { const rk = CLS_PAGE({ DCL_PRDUCT_SE_CD_NM: r.dcl, ITM_NM: r.itm, PRDUCT_KOREAN_NM: r.ko, PRDUCT_NM: r.en, IRDNT_NM: r.raw }); r.rw = rk ? 1 : 0; if (rk) r.k = rk; } const ym = /^\d{6}/.test(r.dt) ? r.dt.slice(0, 6) : "000000";
      (byM[ym] = byM[ym] || []).push([+r.dt || 0, String(r.exp || "").replace(/\s+/g, ""), r.ko, r.en === r.ko ? "" : r.en, id("dcl", r.dcl), id("im", r.im), id("mf", r.mf), id("itm", r.itm), id("c", r.mc), r.xc && r.xc !== r.mc ? id("c", r.xc) : -1, r.rw ? 1 : 0, r.raw || ""]);
      if (r.rw) IMP_RAW.push(r);
    }
    const months = Object.keys(byM).sort().reverse();

    for (const dOut of OUTS) for (const x of fs.readdirSync(dOut)) { const m = x.match(/^수입신고_(\d{6})\.js$/); if (m && !byM[m[1]]) fs.unlinkSync(path.join(dOut, x)); }
    for (const ym of months) { byM[ym].sort((x, y) => y[0] - x[0]); writeJS(`수입신고_${ym}.js`, `IMM_${ym}`, byM[ym], true); }
    const asOf = useM && sttM.at ? kst(new Date(sttM.at)) : kst(fs.statSync(require("./gz").real(path.join(dir, files[files.length - 1]))).mtime);
    writeJS("수입신고_목록.js", "IMIDX", { asOf, total: (useM ? sttM.total : stt.total) || 0, have: files.length, blocks: useM ? files.length : (stt.blocks || files.length), months: months.map(m => [m, byM[m].length]), D }, true);
    IMP_ASOF = asOf;
    if (files.length < (stt.blocks || 0)) IMP_RAW = null;
    console.log(`  수입신고 ${months.reduce((s, m) => s + byM[m].length, 0).toLocaleString()}건 · ${months.length}개월 · 묶음 ${files.length}/${stt.blocks || "?"}`);
  }
}

{
  const p = path.join(ROOT, "데이터", "수입이력_원료.jsonl");
  if (fs.existsSync(p)) {
    const rows = [];
    if (IMP_RAW && IMP_RAW.length) for (const r of IMP_RAW.sort((x, y) => String(y.dt).localeCompare(String(x.dt)))) rows.push([r.dcl, r.dt, r.exp, r.itm, r.ko, r.en === r.ko ? "" : r.en, r.mc, r.xc === r.mc ? "" : r.xc, r.mf, r.im, r.raw, r.rw, r.k]);
    else for (const l of readLines(p)) { if (!l) continue; const r = JSON.parse(l); if (!r.dcl) continue; rows.push([r.dcl, r.dt, r.exp, r.itm, r.ko, r.en === r.ko ? "" : r.en, r.mc, r.xc === r.mc ? "" : r.xc, r.mf, r.im, r.raw, r.rw, r.k]); }

    if (IMP_RAW && IMP_RAW.length) fs.writeFileSync(p, IMP_RAW.map(r => JSON.stringify({ dcl: r.dcl, dt: r.dt, exp: r.exp, itm: r.itm, ko: r.ko, en: r.en, mc: r.mc, xc: r.xc, mf: r.mf, im: r.im, raw: r.raw, rw: r.rw, k: r.k })).join("\n") + "\n", "utf8");
    const imhAsOf = IMP_RAW && IMP_RAW.length ? IMP_ASOF : kst(fs.statSync(p).mtime);
    writeJS("수입이력.js", "IMH", { asOf: imhAsOf, rows, N: NORM ? rows.map(r => [NORM(`${r[3]}|${r[4]}|${r[5] || ""}|${r[10] || ""}`), NORM(`${r[6]}|${r[7] || r[6]}|${r[8]}|${r[9]}`)]) : undefined }, true);
    LATEST.asOfImh = imhAsOf;
    LATEST.imh = rows.filter(r => r[11] && r[12] !== "첨가물").slice(0, 6).map(r => [r[12], r[1], r[4], r[9], r[8], r[6]]);
  }
}

{
  const p = path.join(ROOT, "데이터", "공전API", "품목제조신고.jsonl");
  if (fs.existsSync(p)) {
    const cut = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; };
    const cos = [], coIdx = new Map(), shp = [], shIdx = new Map();
    const id = (arr, map, v) => { if (!map.has(v)) { map.set(v, arr.length); arr.push(v); } return map.get(v); };
    const rows = [], licByCo = new Map();
    for (const l of readLines(p)) {
      if (!l) continue;
      const r = JSON.parse(l); if (r.LCNS_NO && r.BSSH_NM && !licByCo.has(r.BSSH_NM)) licByCo.set(r.BSSH_NM, r.LCNS_NO);

      const spec = String(r.STDR_STND || "").split(/\r?\n/).map(x => x.trim()).filter(x => /표시량|함량|mg|%/.test(x) && !/성상|대장균|붕해|세균/.test(x)).join(" / ").slice(0, 300);
      rows.push([r.PRDLST_NM || "", id(cos, coIdx, r.BSSH_NM || ""), r.PRMS_DT || "", id(shp, shIdx, r.PRDT_SHAP_CD_NM || ""), cut(r.RAWMTRL_NM, 400), cut(r.PRIMARY_FNCLTY, 110), r.PRDLST_REPORT_NO || "", [r.POG_DAYCNT, r.DISPOS, r.NTK_MTHD, r.PRIMARY_FNCLTY, r.IFTKN_ATNT_MATR_CN, r.CSTDY_MTHD, r.STDR_STND, r.RAWMTRL_NM].map(x => String(x || "").replace(/\r\n?/g, "\n").trim()), spec]);
    }
    rows.sort((a, b) => String(b[2]).localeCompare(String(a[2])));

    const specs = rows.map(r => r.pop());
    writeJS("제품규격.js", "PRODSPEC", specs);

    { const det = rows.map(r => r.pop()), CH = 2000; for (const O of OUTS) for (const fn of fs.readdirSync(O)) if (/^제품상세_\d+\.js$/.test(fn)) fs.unlinkSync(path.join(O, fn));
      for (let i = 0; i * CH < det.length; i++) writeJS(`제품상세_${i}.js`, `PRODDET_${i}`, det.slice(i * CH, (i + 1) * CH)); console.log(`  제품 상세: ${Math.ceil(det.length / CH)}개 묶음`); }
    const asOf = kst(readJSON(path.join(ROOT, "데이터", "공전API", "_수집정보.json")).fetchedAt);
    const coi = {}; { const lic = new Map(); for (const fn of ["건기식제조업.jsonl", "식품제조가공업.jsonl"]) { const pf = path.join(ROOT, "데이터", "공전API", fn); if (fs.existsSync(pf)) for (const l of readLines(pf)) { if (!l) continue; const x = JSON.parse(l); if (!lic.has(x.LCNS_NO)) lic.set(x.LCNS_NO, [String(x.LOCP_ADDR || "").trim(), x.INDUTY_NM || "", x.PRMS_DT || "", x.INSTT_NM || ""]); } }
      for (const [co, L] of licByCo) { const v = lic.get(L); if (v) coi[co] = v; } console.log(`  건기식 신고 업체 주소·업종: ${Object.keys(coi).length}/${licByCo.size}곳`); }

    { const CH = 6000, K = Math.ceil(rows.length / CH); for (const O of OUTS) for (const fn of fs.readdirSync(O)) if (/^제품사례_\d+\.js$/.test(fn) && +fn.match(/\d+/)[0] >= K) fs.unlinkSync(path.join(O, fn));
      writeJS("제품사례.js", "PROD", { asOf, cos, shp, coi, parts: K, n: rows.length });
      for (let i = 0; i < K; i++) writeJS(`제품사례_${i}.js`, `PRODP_${i}`, rows.slice(i * CH, (i + 1) * CH), true); }
    LATEST.asOfProd = asOf;
    LATEST.prod = rows.slice(0, 6).map(r => [r[0], cos[r[1]], r[2], shp[r[3]]]);
  }
}

{
  const safeAsOf = () => { const p = path.join(ROOT, "데이터", "공전API", "회수판매중지.jsonl"); const t = fs.existsSync(p) ? fs.statSync(p).mtime : new Date(); return new Date(t.getTime() + 9 * 3600e3).toISOString().slice(0, 10); };
  const rd = f => { const p = path.join(ROOT, "데이터", "공전API", f); return fs.existsSync(p) ? readLines(p).filter(Boolean).map(l => JSON.parse(l)) : []; };
  const recall = rd("회수판매중지.jsonl").map(r => [String(r.CRET_DTM || "").slice(0, 10).replace(/\./g, "-"), r.PRDTNM || "", r.BSSHNM || "", r.PRDLST_TYPE || "", r.PRDLST_CD_NM || "", r.RTRVLPRVNS || "", r.RTRVL_GRDCD_NM || "", r.DISTBTMLMT || "", r.PRDLST_REPORT_NO || ""]).sort((a, b) => b[0].localeCompare(a[0]));
  const fail = rd("검사부적합.jsonl").map(r => [String(r.CRET_DTM || "").slice(0, 10).replace(/\./g, "-"), r.PRDTNM || "", r.BSSHNM || "", r.PRDLST_CD_NM || "", r.TEST_ITMNM || "", String(r.TESTANALS_RSLT || "").trim(), String(r.STDR_STND || "").trim(), r.INSTT_NM || "", r.PRDLST_REPORT_NO || ""]).sort((a, b) => b[0].localeCompare(a[0]));
  if (recall.length || fail.length) writeJS("안전.js", "SAFE", { asOf: safeAsOf(), recall, fail });
}

{
  const pick1 = f => { const a = path.join(ROOT, "데이터", f); return require("./gz").exists(a) ? a : fs.existsSync(a + ".받는중") ? a + ".받는중" : ""; };
  const p = pick1("국내식품.jsonl"), rp0 = pick1("국내식품_원재료.jsonl"), partial = /받는중$/.test(p) || /받는중$/.test(rp0) || !p || !rp0;
  if (p || rp0) {
    const by = {}, cos = [], coIdx = new Map(), types = [], tIdx = new Map(), lifes = [""], lIdx = new Map([["", 0]]);
    const id = (arr, map, v) => { if (!map.has(v)) { map.set(v, arr.length); arr.push(v); } return map.get(v); };

    const ADDT = {};
    const DOM_FROM = 1950,   DOM_TO = new Date().getFullYear() + 1;
    const seen = new Set(), licOf = new Map();
    if (p) for (const l of readLines(p)) { if (!l) continue; const r = JSON.parse(l); seen.add(r.no); if (r.lic && r.co) { const o = licOf.get(r.co); if (!o || r.dt > o.dt) licOf.set(r.co, { lic: r.lic, dt: r.dt }); } const y = String(r.dt || "").slice(0, 4); if (!/^\d{4}$/.test(y) || +y < DOM_FROM || +y > DOM_TO) continue;
      (by[y] = by[y] || []).push([r.n, id(cos, coIdx, r.co), r.dt, id(types, tIdx, r.t), r.no, r.end === "예" || r.end === "Y" ? 1 : 0, r.use || "", id(lifes, lIdx, String(r.life || "").trim()), /첨가물/.test(r.ind || "") ? 1 : 0]); const ta = ADDT[r.t] = ADDT[r.t] || [0, 0]; ta[0]++; if (/첨가물/.test(r.ind || "")) ta[1]++; }

    if (rp0) for (const l of readLines(rp0)) { if (!l) continue; const r = JSON.parse(l); if (seen.has(r.no) || !r.n) continue; const y = String(r.dt || "").slice(0, 4); if (!/^\d{4}$/.test(y) || +y < DOM_FROM || +y > DOM_TO) continue; seen.add(r.no); (by[y] = by[y] || []).push([r.n, id(cos, coIdx, r.co || ""), r.dt, id(types, tIdx, r.t || ""), r.no, 0, "", 0, ADDT[r.t] && ADDT[r.t][1] * 2 > ADDT[r.t][0] ? 1 : 0]); }
    const years = Object.keys(by).sort();

    const rp = rp0, rawMap = new Map(), RAW_FROM = new Date().getFullYear() - 9;
    if (rp) for (const l of readLines(rp)) { if (!l) continue; const r = JSON.parse(l); if (+String(r.dt).slice(0, 4) >= RAW_FROM) rawMap.set(r.no, String(r.raw || "").slice(0, 200)); }
    const rawYears = [];
    for (const y of years) {
      by[y].sort((a, b) => b[2].localeCompare(a[2])); writeJS(`국내식품_${y}.js`, `DOM_${y}`, by[y], true);
      if (rawMap.size && +y >= RAW_FROM) { writeJS(`국내식품원재료_${y}.js`, `DOMRAW_${y}`, by[y].map(r => rawMap.get(r[4]) || "")); rawYears.push(y); }
    }

    { const FINT = /음료|과자|캔디|빵|떡|면$|김치|소스|조미|즉석|어묵|만두|커피|절임|조림|건어포|김$|크림|젓갈|초콜릿|잼|두유|두부|장$|빙과|간편조리|묵류|카레|커리|차$|주$|아이스|시리얼|햄|소시지|드레싱|마요네즈|껌|체중조절|도시락|식사대용|유산균음료|발효유|아이스크림/, FLAVT = /향료|향미유|색소/,
        FLAVN = /향\s*(분말|오일|베이스|액|$)|향\s+|향(콩크|코톤|파우더|에센스|엑스)|향\s*[\d(#A-Za-z]|맛\s*(분말|베이스|시즈닝|$)|flavou?r|색소/i,
        FINN = /그래놀라|크런치|시리얼|젤리|쿠키|스낵|과자|라떼|드링크|음료|워터|주스|에이드|스무디|아이스|바$|볼$|빵|케이크|떡|캔디|사탕|초콜릿|껌|두유|커피|스틱$|소스|드레싱/;
      const MK = []; for (const y of years) if (+y >= RAW_FROM) for (const r of by[y]) { const t = types[r[3]] || "", n = r[0] || ""; if (FLAVT.test(t) || FLAVN.test(n) || (FINT.test(t) && !/베이스|농축/.test(t)) || FINN.test(n)) continue; MK.push([n, r[1], r[2], r[3], r[5]]); }
      writeJS("국내식품_원료제품.js", "DOMMK", MK, false, NORM ? `window.DOMMKN=${JSON.stringify(MK.map(x => NORM(x[0])))};\n` : "");   { const RM = /(추출물|추출분말|추출액|농축액|농축분말|엑기스|엑스|발효물|발효분말|건조분말|동결건조분말|원료\))$|\(원료\)/; LATEST.dommk = MK.filter(x => RM.test(String(x[0]).replace(/\s+/g, ""))).sort((p, q) => String(q[2]).localeCompare(String(p[2]))).slice(0, 8).map(x => [x[0], cos[x[1]] || "", x[2], types[x[3]] || ""]); LATEST.asOfDom = LATEST.dommk[0] ? String(LATEST.dommk[0][2]) : ""; } console.log(`  국내식품 원료성 제품(최근 10년): ${MK.length}건`); }
    { const pf = path.join(ROOT, "데이터", "공전API", "식품제조가공업.jsonl");
      const pf2 = path.join(ROOT, "데이터", "공전API", "건기식제조업.jsonl");
      if (fs.existsSync(pf)) { const byLic = new Map(), byName = new Map(); for (const l of [...readLines(pf), ...(fs.existsSync(pf2) ? readLines(pf2) : [])]) { if (!l) continue; const x = JSON.parse(l); const v = [String(x.LOCP_ADDR || "").trim(), x.INDUTY_NM || "", x.PRMS_DT || "", x.INSTT_NM || ""]; byLic.set(x.LCNS_NO, v); const k = String(x.BSSH_NM || "").replace(/\s|\(주\)|주식회사|㈜/g, ""); if (!byName.has(k)) byName.set(k, v); }
        const CO = {}; let hitL = 0, hitN = 0; cos.forEach((c, i) => { const L = licOf.get(c), a = L && byLic.get(L.lic); if (a) { CO[i] = a; hitL++; return; } const b = byName.get(String(c).replace(/\s|\(주\)|주식회사|㈜/g, "")); if (b) { CO[i] = b; hitN++; } });

        const pen = {}, pp = path.join(ROOT, "데이터", "공전API", "행정처분_제조가공업.jsonl");
        if (fs.existsSync(pp)) { const byL = new Map(); for (const l of readLines(pp)) { if (!l) continue; const x = JSON.parse(l); const v = [x.DSPS_DCSNDT || "", x.DSPS_TYPECD_NM || x.DSPSCN || "", String(x.VILTCN || "").replace(/^\(\d{8}\)/, "").replace(/\s+/g, " ").slice(0, 80)]; if (!byL.has(x.LCNS_NO)) byL.set(x.LCNS_NO, []); byL.get(x.LCNS_NO).push(v); }
          cos.forEach((c, i) => { const L = licOf.get(c), a = L && byL.get(L.lic); if (a) pen[i] = a.sort((x, y) => y[0].localeCompare(x[0])).slice(0, 5); }); console.log(`  행정처분 받은 국내 업체: ${Object.keys(pen).length}곳`); }

        { const vn = s => String(s || "").replace(/^\s*\d{5,}\s+/, "").trim().replace(/\((구|사용)[^)]*\)|\([A-Za-z][^)]*\)/g, "").replace(/\(주\)|㈜|\(유\)|주식회사|유한회사|농업회사법인|영농조합법인|\s|[.,·()\-]/g, "").toLowerCase();
          const SFX = /(제?\d*공장|[가-힣]{0,4}(지점|사업장|센터|본사|공장|점))\d*$/, SD = [["서울","서울"],["부산","부산"],["대구","대구"],["인천","인천"],["광주","광주"],["대전","대전"],["울산","울산"],["세종","세종"],["경기","경기"],["강원","강원"],["충청북","충북"],["충북","충북"],["충청남","충남"],["충남","충남"],["전라북","전북"],["전북","전북"],["전라남","전남"],["전남","전남"],["경상북","경북"],["경북","경북"],["경상남","경남"],["경남","경남"],["제주","제주"]];
          const sdOf = a => { const t = String(a || "").split(/\s+/); for (let i = 0; i < Math.min(t.length, 2); i++) { const s = SD.find(([p]) => t[i].startsWith(p)); if (s) return s[1]; } return ""; };
          const H = new Map(); for (const l of [...readLines(pf), ...(fs.existsSync(pf2) ? readLines(pf2) : [])]) { if (!l) continue; const x = JSON.parse(l); const k = vn(x.BSSH_NM); if (k.length < 2 || SFX.test(k)) continue; const s = sdOf(x.LOCP_ADDR); if (!s) continue; (H.get(k) || H.set(k, new Set()).get(k)).add(s); }
          const AMB = {}; for (const [k, s] of H) if (s.size >= 2) AMB[k] = [...s]; writeJS("동명업체.js", "COAMB", AMB); console.log(`  같은 이름 다른 지역 업체: ${Object.keys(AMB).length}개 이름`); }
        writeJS("국내업체.js", "DOMCO", { asOf: kst(fs.statSync(pf).mtime), co: CO, pen }); console.log(`  국내업체 주소·업종: ${hitL + hitN}/${cos.length}곳 (인허가번호 ${hitL}, 이름 ${hitN})`); } }
    const prog = {}; for (const [k, fn] of [["food", "국내식품_진행.json"], ["raw", "국내식품_원재료_진행.json"]]) { try { const j = JSON.parse(fs.readFileSync(path.join(path.dirname(p || rp0), fn), "utf8")); if (j.total) prog[k] = [Math.min(j.next - 1, j.total), j.total]; } catch (e) {} }
    writeJS("국내식품_목록.js", "DOMIDX", { asOf: kst(fs.statSync(require("./gz").real(p || rp0)).mtime), partial, prog: partial ? prog : null, years: years.map(y => [y, by[y].length]), rawYears, cos, types, lifes });
  }
}

{ const p = path.join(ROOT, "데이터", "공전API", "해외위해식품.jsonl");
  if (fs.existsSync(p)) { const rows = []; for (const l of readLines(p)) { if (!l) continue; const x = JSON.parse(l); const first = String(x.BDT || "").replace(/&nbsp;|\u00a0/g, " ").split(/\n/).map(s => s.trim()).filter(Boolean)[0] || ""; rows.push([x.CRET_DTM || "", String(x.DETECT_TITL || "").slice(0, 80), String(x.TITL || "").slice(0, 120), first.slice(0, 200)]); }
    rows.sort((a, b) => b[0].localeCompare(a[0])); writeJS("해외회수.js", "FOREC", rows); console.log(`  해외 위해식품 회수: ${rows.length}건`); } }

{
  const all = readAllMaterials();

  { const pm = path.join(ROOT, "데이터", "자재원료대응.json"); if (fs.existsSync(pm)) { const m = readJSON(pm); writeJS("자재원료대응.js", "OURRAW", m); console.log(`  자재원료대응: ${Object.keys(m).length}건`); } }
  if (all) { writeJS("우리자재.js", "OURMAT", { asOf: all.asOf, rows: all.map(o => [o.code, o.name, o.co, o.imp ? 1 : 0, o.end ? 1 : 0, o.hay, o.en || "", o.sap || "", o.type || "", o.made || ""]) }); console.log(`  우리자재: 원료 ${all.length}종 (수입 ${all.filter(o => o.imp).length})`); }
}

writeJS("최신.js", "LATEST", LATEST);

{
  const law = [];
  for (const r of related) {
    const dir = path.join(REL, r.key, r.stage);
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".txt")).sort()) {
      if (f.startsWith("조문(API본문)")) continue;
      law.push({ k: r.key, s: r.stage, n: r.name, no: r.no, eff: r.eff, f: f.replace(/\.txt$/, ""), x: fs.readFileSync(path.join(dir, f), "utf8").replace(/^﻿/, "") });
    }
  }
  writeJS("고시.js", "LAW", law, false, shapeOf(law.map(d => d.x)));
}
console.log("검색데이터 생성 완료:", OUTS.join(" / "));
