// 미국·호주·중국·EU 정부가 공개한 허용 목록을 통째로 받아 '해외.js'(원료별 나라 기준)를 만든다
//   node abroad.js fetch <엔진 폴더> [us,au,cn,eu 중 일부]   : 받아서 데이터/해외기준/{us,au,cn,eu}.json (나라별로 실패하면 그 나라만 전에 받은 것 유지)
//   node abroad.js build <엔진 폴더> <검색데이터 폴더>
// 처음에는 tools/abroad_seed 에 넣어 둔 것을 씀
const fs = require("fs"), path = require("path");
const [, , mode, E, arg] = process.argv, D = path.join(E, "데이터", "해외기준"), SEED = path.join(__dirname, "abroad_seed");
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" }, S = ms => new Promise(r => setTimeout(r, ms));
async function get(u, type = "text", tries = 3) {
  for (let t = 1; ; t++) try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(120000) }); if (!r.ok) { const e = new Error(`HTTP ${r.status} ${u}`); e.code = r.status; throw e; } return await r[type](); }
  catch (e) { if (t >= tries || e.code === 404) throw e; await S(4000 * t); }
}
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", reg: "®", trade: "™", beta: "β", alpha: "α", gamma: "γ", diams: "♦", rsquo: "’", lsquo: "‘", ndash: "–", mdash: "—", deg: "°", micro: "µ" };
const txt = h => h.replace(/<br\s*\/?>/gi, " ").replace(/<\/p>/gi, "\n").replace(/<[^>]*>/g, "").replace(/&#x([0-9a-f]+);/gi, (_, x) => String.fromCodePoint(parseInt(x, 16))).replace(/&#(\d+);/g, (_, x) => String.fromCodePoint(+x)).replace(/&([a-z]+);/gi, (m, x) => ENT[x.toLowerCase()] ?? m).replace(/[ \t\u00a0\r]+/g, " ").replace(/ *\n\s*/g, "\n").trim();
const cells = tr => tr.split(/<t[dh]\b/i).slice(1).map(c => c.slice(c.indexOf(">") + 1).split(/<\/t[dh]>/i)[0]);
const trs = h => h.split(/<tr\b/i).slice(1).map(t => t.split(/<\/tr>/i)[0]);
const need = (n, min, what) => { if (n < min) throw new Error(`${what} ${n}건뿐(최소 ${min})`); };

const FDA = "https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm";
/* FDA 보충제 원료 안내 목록(문제 삼은 원료·안전 주의·건강강조표시): [이름, 다른 이름[], 분류 번호[], 올린 달, 근거 주소, 조치 이름] */
async function usDir() {
  const B = "https://www.fda.gov/food/dietary-supplements/information-select-dietary-supplement-ingredients-and-other-substances", h = await get(B), dir = [];
  for (const tr of trs(h.slice(h.indexOf("<table"), h.lastIndexOf("</table>")))) { const c = cells(tr); if (c.length < 5) continue; const cat = txt(c[3]).split(/\D+/).filter(Boolean).map(Number), n = txt(c[0]).replace(/\n/g, " "); if (!cat.length || cat.some(x => x < 1 || x > 7)) continue;
    const al = txt(c[1].replace(/<br\s*\/?>|<\/(li|div)>/gi, "</p>")).split("\n").map(s => s.replace(/^\(|\)$/g, "").trim()).filter(s => s && s !== "N/A" && s.length < 70), u = (c[2].match(/href="([^"]+)"/) || [])[1]; dir.push([n, al, cat, txt(c[4]).slice(0, 7), u ? new URL(u.replace(/&amp;/g, "&"), B).href : B, txt(c[2]).replace(/\n/g, " / ").slice(0, 220)]); }
  need(dir.length, 70, "FDA 보충제 원료 안내"); return dir;
}
async function us() {
  const [a, g] = await Promise.all([get(`${FDA}?set=FoodSubstances&sort=Sortterm_ID&order=ASC&showAll=true&type=basic&search=`), get(`${FDA}?set=GRASNotices&sort=GRN_No&order=DESC&showAll=true&type=basic&search=`)]);
  const sub = [], gras = [];
  for (const tr of trs(a)) { const m = tr.match(/set=FoodSubstances&(?:amp;)?id=([^"&]+)"/); if (!m) continue; const c = cells(tr), k = c.findIndex(x => x.includes("FoodSubstances&")), t = c.map(txt); sub.push([m[1], t[k], (t[k + 1] || "").replace(/\s*,\s*/g, ", "), [...new Set((t.slice(k + 2).join(" ").match(/\b1[0-9]{2}\.\d+\b/g) || []))].join(" "), /DELISTED|PROHIBITED/i.test(t.join(" ")) ? (t.join(" ").match(/PROHIBITED WITH EXCEPTIONS|PROHIBITED|DELISTED/i) || [""])[0].toUpperCase() : ""]); }
  for (const tr of trs(g)) { const m = tr.match(/set=GRASNotices&(?:amp;)?id=(\d+)"/); if (!m) continue; const c = cells(tr), k = c.map(x => x.includes("GRASNotices&")).lastIndexOf(true), t = c.map(txt), rest = c.slice(k + 1).join(" "), u = (rest.match(/href="(https?:[^"]+)"/) || [])[1] || ""; gras.push([+m[1], t[k], (t.slice(k + 1).join(" ").match(/[A-Z][a-z]{2} \d{1,2}, \d{4}/) || [""])[0], /no questions/i.test(rest) ? "ok" : /ceased/i.test(rest) ? "stop" : /does not provide a basis/i.test(rest) ? "no" : "wait", u]); }
  need(sub.length, 3500, "FDA 식품 물질"); need(gras.length, 1200, "FDA GRAS"); return { sub, gras, dir: await usDir() };
}
const LEG = "https://www.legislation.gov.au", API = "https://api.prod.legislation.gov.au/v1/titles?$filter=";
async function auDoc(id, max = 12) { // 최신판 원본(표 그대로)
  const p = await get(`${LEG}/${id}/latest/text`), m = p.match(/https:\/\/www\.legislation\.gov\.au\/[^" ]*epub\/OEBPS\/document_/); if (!m) throw new Error("호주 원본 주소 없음 " + id);
  const o = []; for (let n = 1; n <= max; n++) { let h; try { h = await get(`${m[0]}${n}/document_${n}.html`); } catch (e) { if (e.code === 404 && n > 1) break; throw e; } o.push(h); } return { o, ver: m[0].split("/")[4] };
}
async function au(old) {
  const q = async f => JSON.parse(await get(API + encodeURIComponent(f))).value;
  const pi = (await q("contains(name,'Therapeutic Goods (Permissible Ingredients)') and isInForce eq true")).filter(x => /Permissible Ingredients\) Determination/.test(x.name)).sort((a, b) => b.id.localeCompare(a.id))[0]; if (!pi) throw new Error("호주 허용 원료 목록을 못 찾음");
  const idx = {}; for (const n of [16, 23, 24, 25]) { const r = (await q(`contains(name,'Food Standards Code – Schedule ${n} ') and isInForce eq true`)).filter(x => new RegExp(`^Australia New Zealand Food Standards Code – Schedule ${n} `).test(x.name))[0]; if (!r) throw new Error("호주 식품기준 별표 " + n + " 못 찾음"); idx[n] = r.id; }
  const med = [], add = [], bad = [], nov = [];
  const P = await auDoc(pi.id);
  for (const h of P.o) for (const tr of trs(h)) { const t = cells(tr).map(txt); if (t.length >= 3 && /^\d{1,5}$/.test(t[0]) && /^[AEH](, ?[AEH])*$/.test(t[2])) med.push([+t[0], t[1].replace(/\n/g, " "), t[2].replace(/, /g, ""), (t[3] || "").slice(0, 700), P.o.indexOf(h) + 1]); }
  for (const h of (await auDoc(idx[16])).o) for (const tr of trs(h)) { const t = cells(tr).map(txt); if (t.length >= 2 && /^\d{3,4}[a-z]*(\([iv]+\))?$/.test(t[1])) add.push([t[0], t[1]]); else if (t.length >= 2 && /^\d{3,4}[a-z]*$/.test(t[0])) add.push([t[1], t[0]]); }
  for (const n of [23, 24]) for (const h of (await auDoc(idx[n])).o) for (const tr of trs(h)) { const t = cells(tr).map(txt); if (/^[A-Z][a-z]+ (spp?\.|[a-z-]{3,})/.test(t[0]) && !/^Species name|^Prohibited|^Restricted/i.test(t[0])) bad.push([t[0].replace(/\n/g, " "), (t[1] || "").replace(/\n/g, " "), n]); }
  for (const h of (await auDoc(idx[25])).o) for (const tr of trs(h)) { const t = cells(tr).map(txt); if (t.length >= 2 && t[0] && !/^(Permitted novel food|Sale of|Column)/i.test(t[0]) && t[0].length < 200) nov.push([t[0].replace(/\n/g, " "), t.slice(1).join(" ").replace(/\n/g, " ").slice(0, 500)]); }
  need(med.length, 4500, "호주 허용 원료"); need(add.length, 150, "호주 첨가물"); need(bad.length, 80, "호주 금지 식물"); need(nov.length, 20, "호주 신소재 식품");
  const uniq = (a, k) => [...new Map(a.map(r => [k(r), r])).values()];
  return { id: pi.id, name: pi.name, idx, med, add: uniq(add, r => r.join("|").toLowerCase()), bad, nov };
}
/* 중국 신식품원료: 국가식품안전위험평가센터 공식 조회 시스템. [공고, 이름, 학명, 영문명, 하루 섭취량, 못 먹는 사람, 공고 주소, 쓸 수 있는 식품] */
async function cnNov() {
  const B = "https://sppt.cfsa.net.cn:8598/jeecgboot/portal/foodIngredientEvaluation/list?pageNo=", c = s => { const t = txt(String(s || "")).replace(/\s+/g, " ").trim(); return t === "--" ? "" : t; }, A = []; let tot = 1;
  for (let p = 1; A.length < tot && p < 40; p++) { const j = JSON.parse(await get(B + p + "&pageSize=100", "text", 5)); if (!j.success || !j.result) throw new Error("중국 신식품원료 응답 이상"); tot = j.result.total; const r = j.result.records || []; if (!r.length) break; A.push(...r); }
  need(A.length, 200, "중국 신식품원료"); if (A.length < tot) throw new Error(`중국 신식품원료 모자람 ${A.length}/${tot}`);
  return A.map(x => { const g = c(x.ggh).match(/(\d{4})\D+(\d+)/); return [g ? `${g[1]}년 제${g[2]}호` : c(x.ggh), c(x.spmc), c(x.ldmc), c(x.ywmc), c(x.syl), c(x.bsyrq), /^https?:\/\//.test(x.gglj || "") ? x.gglj.trim() : "", c(x.syfw).slice(0, 300)]; });
}
async function cn(old) {
  const h = await get("https://gb2760.cfsa.net.cn/addtives.html"), add = [];
  for (const tr of trs(h)) { const m = tr.match(/faid\/(\d+)\.html/); if (!m) continue; const t = cells(tr).map(txt); add.push([t[0], t[1], t[3], t[4], +m[1]]); }
  need(add.length, 250, "중국 첨가물");
  const Z = "https://zwfw.nhc.gov.cn/kzx/zcfg/xspylsp_237/200202/t20020228_1316.html", z = txt(await get(Z)), li = k => { const l = z.split("\n").map(s => s.trim()).find(s => s.startsWith(k)); if (!l) throw new Error("중국 2002 목록에서 못 찾음 " + k); return l.replace(/。\s*$/, "").replace(/（[^）]*）/g, m => m.replace(/、/g, "·")).split("、").map(s => s.trim()).filter(Boolean); };
  const foodmed = li("丁香、"), health = li("人参、"), ban = li("八角莲、"); need(foodmed.length, 80, "식품 겸 약재"); need(health.length, 100, "건기식 원료"); need(ban.length, 50, "건기식 금지");
  return { add, foodmed, health, ban, nov: await cnNov() };
}
/* EU 신소재 식품 상태 목록: 이름·이명·영문명·부위별 상태만 뽑음(담당자 이름이나 내부 메모는 쓰지 않음) */
async function eu() {
  const j = JSON.parse(await get("https://ec.europa.eu/food/food-feed-portal/backend/api/policy-items?foodDomain=nf&authorisationType=nfc_auth")), nf = [];
  const all = (n, id, o = []) => { if (n.valueIdentifier === id) o.push(n); for (const c of n.childrenValues || []) all(c, id, o); return o; }, one = s => txt(String(s || "")).replace(/\s+/g, " ").trim();
  for (const x of j) {
    const val = id => all(x, id).map(n => n.value).filter(Boolean); if (!val("policyItemStatus").includes("PUBLISHED")) continue;
    const st = all(x, "NFCatalogItemStatus").map(n => [one((all(n, "NFCItemPart")[0] || {}).value), String((all(n, "NFCStatusCode")[0] || {}).value || "")]).filter(r => r[1] && r[1] !== "null"); if (!st.length) continue;
    const en = val("commonNames").map(one).filter(s => /\(EN\)|^EN\s*:/.test(s)).flatMap(s => s.replace(/\([A-Z]{2}\)|^EN\s*:/g, "").split(/[,;/]/)).map(s => s.trim()).filter(Boolean);
    nf.push([one(val("identifyingName")[0]), val("synonyms").map(one).join("; "), [...new Set(en)], st, one(val("description")[0]).slice(0, 400)]);
  }
  need(nf.length, 800, "EU 신소재 식품 목록"); return { nf, acts: await euActs() };
}
/* EU 신소재 식품 허가 규정(최근 1년): 목록에 반영되기 전이라도 관보에서 바로 읽음. [원료 이름, 규정 번호(CELEX), 규정 날짜, 허가 시작일, new|chg, 신청 회사만 팔 수 있음] */
async function euActs() {
  const q = `PREFIX cdm:<http://publications.europa.eu/ontology/cdm#> SELECT DISTINCT ?c ?d ?t WHERE {?w cdm:resource_legal_amends_resource_legal ?b. ?b cdm:resource_legal_id_celex ?bc. FILTER(STR(?bc)="32017R2470") ?w cdm:resource_legal_id_celex ?c. ?w cdm:work_date_document ?d. ?e cdm:expression_belongs_to_work ?w. ?e cdm:expression_uses_language <http://publications.europa.eu/resource/authority/language/ENG>. ?e cdm:expression_title ?t} ORDER BY DESC(?d) LIMIT 60`;
  const j = JSON.parse(await get("https://publications.europa.eu/webapi/rdf/sparql?format=" + encodeURIComponent("application/sparql-results+json") + "&query=" + encodeURIComponent(q))), lim = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10), L = [], MO = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  for (const x of j.results.bindings) { const c = x.c.value, d = x.d.value.slice(0, 10), t = x.t.value.replace(/\s+/g, " "); if (!/^3/.test(c) || d < lim) continue;
    const n = (t.match(/placing on the market of (.+?) as a novel food/) || t.match(/conditions of use of (?:the novel food )?(.+?)(?: and amending|\s*\(Text|$)/) || [])[1]; if (!n) continue; const kind = /authorising the placing/.test(t) ? "new" : "chg"; let at = "", only = 0;
    const r = await fetch("https://publications.europa.eu/resource/celex/" + c, { headers: { Accept: "application/xhtml+xml, text/html", "Accept-Language": "eng" }, signal: AbortSignal.timeout(40000) }); if (r.ok) { const b = txt(await r.text()).replace(/\s+/g, " "), m = b.match(/Authorised on (\d{1,2}) ([A-Z][a-z]+) (20\d\d)/); if (m) at = `${m[3]}-${String(MO[m[2].toLowerCase()]).padStart(2, "0")}-${m[1].padStart(2, "0")}`; only = /During the period of data protection/.test(b) ? 1 : 0; }
    L.push([n.replace(/^(?:the |an? )/, "").slice(0, 160), c, d, at, kind, only]); }
  return { L };
}
/* 대만 식품원료 통합조회 자료(정부 공개자료): [쓸 수 있음 1/0, 분류, 중국어 이름, 영문명, 학명, 부위, 조건] */
async function tw() {
  const j = JSON.parse((await get("https://data.fda.gov.tw/data/opendata/export/4/json", "text", 4)).replace(/^\uFEFF/, "")), o = s => String(s || "").replace(/\s+/g, " ").trim(), ing = [];
  for (const r of j) { const g = o(r["大分類"]), ok = g.startsWith("可供食品使用") ? 1 : g.startsWith("未確認安全性") ? 0 : null; if (ok === null || !(r["中文名稱"] || r["英文學名"])) continue; ing.push([ok, o(r["次分類"]), o(r["中文名稱"]), o(r["英文名稱"]), o(r["英文學名"]), o(r["部位"]), ok ? o(r["備註"]).slice(0, 500) : ""]); }
  need(ing.filter(r => r[0]).length, 900, "대만 사용 가능 원료"); need(ing.filter(r => !r[0]).length, 400, "대만 사용 불가 원료"); return { ing };
}
/* 영국 신소재 식품 허가 목록(식품기준청 공개자료 CSV): [이름, 용도·최대량 묶음, 신청 회사만 쓰는 기간이면 1, 허가 지역] */
function csv(s) { const R = []; let r = [], c = "", q = false; for (let i = 0; i < s.length; i++) { const h = s[i]; if (q) { if (h === '"') { if (s[i + 1] === '"') { c += h; i++; } else q = false; } else c += h; } else if (h === '"') q = true; else if (h === ",") { r.push(c); c = ""; } else if (h === "\n") { r.push(c.replace(/\r$/, "")); R.push(r); r = []; c = ""; } else c += h; } if (c || r.length) { r.push(c); R.push(r); } return R; }
async function uk() {
  const R = csv((await get("https://data.food.gov.uk/regulated-products/id/novel-foods/authorisation.csv")).replace(/^\uFEFF/, "")), H = R.shift(), i = k => { const n = H.indexOf(k); if (n < 0) throw new Error("영국 자료 칸이 바뀜 " + k); return n; }, M = new Map(), o = s => String(s || "").replace(/\s+/g, " ").trim();
  const [C, N, ST, AP, CU, MX, DP] = ["UniqueCode", "AuthorisedNovelFood", "Status", "AppliesIn", "ConditionsOfUseCategory", "ConditionsOfUseMaximumLevel", "DataProtection"].map(i);
  for (const r of R) { if (r.length < 10 || !/^Authorised$/i.test(o(r[ST]))) continue; const m = M.get(r[C]) || { n: o(r[N]).slice(0, 200), u: new Set(), a: new Set(), p: 0 }; if (o(r[CU])) m.u.add(o(r[CU]).slice(0, 160) + (o(r[MX]) ? ": " + o(r[MX]).slice(0, 120) : "")); m.a.add(o(r[AP])); if (o(r[DP])) m.p = 1; M.set(r[C], m); }
  const nov = [...M].map(([c, m]) => [m.n, [...m.u].slice(0, 12), m.p, [...m.a].sort().join("·"), c]); need(nov.length, 120, "영국 신소재 식품"); return { nov };
}
const F = { us, au, cn, eu, tw, uk };
const load = k => { for (const p of [path.join(D, k + ".json"), path.join(SEED, k + ".json")]) if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf8")); return null; };
async function doFetch() {
  fs.mkdirSync(D, { recursive: true }); let bad = 0;
  await Promise.all((arg ? arg.split(",") : ["us", "au", "cn", "eu", "tw", "uk"]).map(async k => {
    const old = load(k);
    try { const v = await F[k](old); const n = Object.values(v).filter(Array.isArray).map(a => a.length); const on = old ? Object.values(old).filter(Array.isArray).map(a => a.length) : [];
      if (old && n.some((x, i) => x < (on[i] || 0) * 0.9)) throw new Error(`갑자기 많이 줄어듦 (${on} → ${n})`);
      fs.writeFileSync(path.join(D, k + ".json"), JSON.stringify({ at: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), ...v })); console.log(`해외기준 ${k}: ${n.join(" · ")}건`); }
    catch (e) { bad++; console.log(`해외기준 ${k} 실패, 전에 받은 것 유지: ${e.message}`); }
  }));
  process.exitCode = bad ? 1 : 0;
}
function build() {
  const u = load("us"), a = load("au"), c = load("cn"), e = load("eu"), w = load("tw"), k = load("uk"); if (!u || !a || !c || !e || !w || !k) throw new Error("해외기준 자료 없음");
  const M = require("./abroad_cn_map.js"), hit = (L, m) => L.find(x => x.replace(/[（(].*$/, "").replace(/\s/g, "") === m.cn.replace(/[（(].*$/, "")), rows = [];
  for (const [k, L] of [["f", c.foodmed], ["h", c.health], ["b", c.ban]]) { const mp = M[{ f: "foodmed", h: "health", b: "ban" }[k]]; for (const m of mp) if (hit(L, m)) rows.push([k, hit(L, m), m.lat, m.ko, m.en, ""]); }
  // 2002년 뒤에 더해진 식품 겸 약재(자동 아님): 2024년 4종은 정부 해설 원문, 2023년 9종은 공고 원문(유엔 식량농업기구 보관본), 2019년 6종은 언론 보도로 확인
  const G24 = "https://www.guangde.gov.cn/OpennessContent/download/3375315.html", G23 = "https://faolex.fao.org/docs/pdf/chn226650Annex.pdf", G19 = "https://www.nutraingredients.com/Article/2020/01/28/Six-traditional-Chinese-medicinal-herbs-allowed-for-use-as-food-spices-but-health-claims-denied/";
  const N24 = "2024년 제4호 · 임신·수유부와 영유아에게는 권하지 않음", N23 = "2023년 제9호 · 정해진 부위만, 중금속 기준 있음", N19 = "2020년 1월 발표 · 향신료·조미료로만 (언론 보도로 확인, 정부 원문은 못 엶)";
  for (const [cn, lat, ko, n, u] of [["地黄", ["Rehmannia glutinosa"], ["지황"], N24, G24], ["麦冬", ["Ophiopogon japonicus"], ["맥문동"], N24, G24], ["天冬", ["Asparagus cochinchinensis"], ["천문동"], N24, G24], ["化橘红", ["Citrus grandis", "Citrus maxima"], ["화귤홍"], N24, G24],
    ["党参", ["Codonopsis pilosula", "Codonopsis tangshen"], ["당삼", "만삼"], N23, G23], ["肉苁蓉", ["Cistanche deserticola"], ["육종용"], N23, G23], ["铁皮石斛", ["Dendrobium officinale"], ["철피석곡"], N23, G23], ["西洋参", ["Panax quinquefolium", "Panax quinquefolius"], ["서양삼"], N23, G23], ["黄芪", ["Astragalus membranaceus"], ["황기"], N23, G23], ["灵芝", ["Ganoderma lucidum", "Ganoderma sinense"], ["영지", "영지버섯"], N23, G23], ["山茱萸", ["Cornus officinalis"], ["산수유"], N23, G23], ["天麻", ["Gastrodia elata"], ["천마"], N23, G23], ["杜仲叶", ["Eucommia ulmoides"], ["두충잎"], N23 + " · 잎만", G23],
    ["当归", ["Angelica sinensis"], ["중국당귀"], N19, G19], ["山柰", ["Kaempferia galanga"], ["산내"], N19, G19], ["西红花", ["Crocus sativus"], ["사프란"], N19, G19], ["草果", ["Amomum tsao-ko", "Amomum tsaoko"], ["초과"], N19, G19], ["姜黄", ["Curcuma longa"], ["강황"], N19, G19], ["荜茇", ["Piper longum"], ["필발"], N19, G19]]) rows.push(["f", cn, lat, ko, [], n, u]);
  for (const r of require("./cn_nov.js")(c.nov, M.nov)) rows.push(r);
  const as = JSON.parse(fs.readFileSync(path.join(SEED, "asia.json"), "utf8")); // 태국·싱가포르·말레이시아: 정부 PDF에서 뽑은 것(relist.js가 매일 다시 뽑음)
  const mo = JSON.parse(fs.readFileSync(path.join(SEED, "more.json"), "utf8")), ca = load("ca"); // 일본·러시아·인도네시아·베트남 목록과 최대량(최대량은 손으로 정리), 캐나다 허가 제품의 원료 이름
  { const f = path.join(D, "뽑은목록.json"), X = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {}; as.ats = {}; mo.ats = {}; for (const k in X) if (X[k].v && X[k].at) { const t = ["th", "thb", "sg", "my"].includes(k) ? as : mo; Object.assign(t, X[k].v); t.ats[k] = X[k].at; } mo.fzu = (X.fz || {}).u || mo.fzu; } // 정부 PDF에서 매일 다시 뽑은 목록(relist.js)이 있으면 그것으로
  const o = { euActs: (e.acts || JSON.parse(fs.readFileSync(path.join(SEED, "eu.json"), "utf8")).acts || { L: [] }).L, asia: as, more: mo, ca, uk: k.nov, at: { us: u.at, au: a.at, cn: c.at, eu: e.at, tw: w.at, uk: k.at }, eu: e.nf, tw: w.ing, us: u.sub, usd: u.dir || JSON.parse(fs.readFileSync(path.join(SEED, "us.json"), "utf8")).dir || [], gras: u.gras, au: { id: a.id, name: a.name, idx: a.idx }, med: a.med, add: a.add, bad: a.bad, nov: a.nov, cna: c.add, cn: rows };
  fs.writeFileSync(path.join(arg, "해외.js"), `window.ABR=${JSON.stringify(o)};\n`); console.log(`해외.js: 대만 ${o.tw.length} · EU ${o.eu.length} · 미국 ${o.us.length}+${o.gras.length} · 호주 ${o.med.length}+${o.add.length}+${o.nov.length}, 금지식물 ${o.bad.length} · 중국 ${o.cna.length}+${rows.length} (이름표 없는 중국 원료 ${c.foodmed.length + c.health.length + c.ban.length + c.nov.length - rows.length})`);
}
if (mode === "fetch") doFetch(); else if (mode === "build") build(); else { console.error("사용법 확인"); process.exit(1); }
