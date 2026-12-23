"use strict";
const DBU = n => (window.DB_BASE || "자료/검색데이터/") + n + (window.WEBVER ? "?v=" + (window.WEBH && window.WEBH[n] || window.WEBVER) : "");
const TT = (k, d) => (window.TEAMTXT && window.TEAMTXT[k] != null) ? window.TEAMTXT[k] : d;
if (window.IMP && window.IMP_OURS) { const O = window.IMP_OURS, M = new Map(O.hits); window.IMP.ours = O.ours; window.IMP.oursAsOf = O.oursAsOf; window.IMP.mats = O.mats; for (const r of window.IMP.rows) r[6] = M.get(r.slice(0, 6).join("|")) || []; }
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtDate = d => d && /^\d{8}$/.test(d) ? `${d.slice(0, 4)}.${+d.slice(4, 6)}.${+d.slice(6)}.` : d || "";
const dash = s => (s && s !== "-" ? s : "");
const vcode = c => /^DB\d+$/.test(String(c)) ? "" : ` (${c})`;  
const ic = n => `<i class="ti ti-${n}" aria-hidden="true"></i>`;
const localYMD = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

const growTbl = (box, btn, list, get, set, step, rowH, after) => { const mb = $(btn), tw = $(box + " .tw"), tb = tw && tw.querySelector("tbody"); if (!mb || !tb) return; let busy = false;
  const more = () => { const n = get(); if (busy || n >= list.length) return; busy = true; const add = list.slice(n, n + step); set(n + add.length); tb.insertAdjacentHTML("beforeend", add.map(rowH).join("")); if (after) after(); if (n + add.length >= list.length) mb.remove(); setTimeout(() => busy = false, 30); };
  mb.onclick = more; tw.addEventListener("scroll", () => { if (tw.scrollTop + tw.clientHeight > tw.scrollHeight - 500) more(); }, { passive: true }); };

const PEROPT = '<option value="c">기간 직접 설정</option>';
const perHtml = id => `<span class="dper" id="${id}P" hidden><input type="date" class="sel sm" id="${id}F" aria-label="시작일"> ~ <input type="date" class="sel sm" id="${id}T" aria-label="끝일"></span>`;
const perOf = id => { if (($("#" + id) || {}).value !== "c") return ["", ""]; const g = k => (($("#" + id + k) || {}).value || "").replace(/-/g, ""); const a = g("F"), b = g("T"); return a && b && a > b ? [b, a] : [a, b]; };
const perBind = (id, draw) => { const S = $("#" + id), P = $("#" + id + "P"), A = $("#" + id + "F"), B = $("#" + id + "T"); const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  S.addEventListener("change", () => { P.hidden = S.value !== "c"; if (S.value === "c" && !A.value && !B.value) { const d = new Date(); B.value = iso(d); d.setFullYear(d.getFullYear() - 1); A.value = iso(d); } }, true);
  const go = deb(() => draw(), 500); [A, B].forEach(e => e.addEventListener("change", () => { if (!e.value || +e.value.slice(0, 4) >= 1900) go(); })); };
const deb = (fn, ms = 220) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const I = window.INFO, MAT = window.MAT, GJ = window.GJ || [], P = window.PEST, INDIV = window.INDIV || [], ADD = window.ADD || { items: [] };
const GJNO = I ? `제${I.gongjeon.no}호` : "";


const LETTER = { "에이": "a", "비": "b", "씨": "c", "디": "d", "이": "e", "케이": "k" };

const INI = { 15: 0, 16: 3, 17: 7, 14: 12 }, MED = { 1: 5, 3: 7 };
const soften = s => s.replace(/[가-힣]/g, ch => { const c = ch.charCodeAt(0) - 0xAC00; let i = Math.floor(c / 588), m = Math.floor((c % 588) / 28); if (INI[i] != null) i = INI[i]; if (MED[m] != null) m = MED[m]; return String.fromCharCode(0xAC00 + i * 588 + m * 28 + c % 28); });
const norm = s => soften(String(s ?? "").toLowerCase().replace(/비타민\s*(에이|케이|비|씨|디|이)(?![가-힣])/g, (_, l) => "비타민" + LETTER[l]).replace(/[\s·･ㆍ\-()[\],.'’`"「」『』*®™]/g, ""));
const DISP = new Map(); 
const SYN = [
  ["아쉬아간다", "아슈와간다", "아시와간다", "아쉬와간다", "아슈아간다", "ashwagandha", "withania"], ["밀크씨슬", "밀크티슬", "밀크시슬", "카르두스마리아누스", "milkthistle"],
  ["epa및dha함유유지", "오메가3", "오메가쓰리", "omega3", "어유", "피쉬오일", "fishoil"], ["프로바이오틱스", "유산균", "probiotics", "latilactobacillus", "락토바실러스", "비피더스"],
  ["비타민c", "아스코르브산", "ascorbicacid", "vitaminc"], ["비타민a", "레티놀", "retinol", "vitamina"], ["비타민d", "콜레칼시페롤", "cholecalciferol", "vitamind", "vitamind3"], ["비타민e", "토코페롤", "tocopherol", "vitamine", "토코페릴", "tocopheryl"],
  ["비타민k", "필로퀴논"], ["비타민b1", "티아민", "thiamine"], ["비타민b2", "리보플라빈", "riboflavin"], ["비타민b6", "피리독신"], ["비타민b12", "코발라민", "cobalamin"],
  ["나이아신", "니아신", "니코틴산", "niacin"], ["엽산", "folicacid", "folate"], ["셀레늄", "셀렌", "selenium"], ["가르시니아캄보지아", "가르시니아", "hca", "garcinia"],
  ["코엔자임q10", "coq10", "코큐텐", "유비퀴논", "ubiquinone"], ["디메틸설폰", "msm", "엠에스엠"], ["쏘팔메토", "sawpalmetto"], ["강황", "울금", "turmeric"],
  ["녹차추출물", "greentea"], ["루테인", "lutein"], ["홍국", "monascus"], ["글루코사민", "glucosamine"], ["콘드로이친", "chondroitin"],
  ["히알루론산", "hyaluronicacid", "히알루론산나트륨", "sodiumhyaluronate", "hyaluronate"], ["대두이소플라본", "이소플라본", "isoflavone", "novasoy"], ["감마리놀렌산", "gla"], ["인삼", "panaxginseng", "ginseng"],
  ["알로에겔", "알로에", "aloe"], ["프로폴리스", "propolis"], ["스피루리나", "spirulina"], ["클로렐라", "chlorella"], ["스테아린산마그네슘", "magnesiumstearate"],
  ["이산화규소", "silicondioxide", "실리카"], ["결정셀룰로스", "microcrystallinecellulose", "mcc"], ["콜라겐", "collagen"], ["크릴오일", "krilloil"], ["보스웰리아", "boswellia"],
  ["소나무껍질", "해송껍질", "프랑스해안송", "피크노제놀", "pinebark", "pycnogenol", "frenchmaritimepine", "pinuspinaster"], ["포도씨", "포도씨추출물", "grapeseed"], ["크랜베리", "cranberry"], ["빌베리", "bilberry"],
  ["엘더베리", "elderberry"], ["석류", "pomegranate"], ["아세로라", "acerola"], ["마카", "maca"], ["노니", "noni"], ["모링가", "moringa"], ["강황", "turmeric"], ["생강", "ginger"],
  ["마늘", "garlic"], ["양파", "onion"], ["계피", "시나몬", "cinnamon"], ["카카오", "코코아", "cocoa", "cacao"], ["커피", "생두", "coffee", "greencoffee"], ["녹차", "greentea"], ["홍차", "blacktea"],
  ["차가버섯", "chaga"], ["영지", "영지버섯", "reishi", "ganoderma"], ["노루궁뎅이", "노루궁뎅이버섯", "lionsmane", "hericium"], ["동충하초", "cordyceps"], ["표고", "표고버섯", "shiitake"], ["잎새버섯", "maitake"],
  ["구름버섯", "운지", "turkeytail", "coriolus"], ["흰목이", "흰목이버섯", "tremella"], ["새송이", "새송이버섯", "kingtrumpet", "kingoyster"], ["쇠뜨기", "horsetail", "equisetum"], ["호로파", "fenugreek"],
  ["비트", "beetroot", "beet"], ["브로콜리", "broccoli"], ["케일", "kale"], ["시금치", "spinach"], ["당근", "carrot"], ["토마토", "tomato"], ["블루베리", "blueberry"],
  ["아로니아", "aronia", "chokeberry"], ["마키베리", "maqui"], ["아사이", "acai"], ["구기자", "goji", "wolfberry"], ["대추", "jujube"], ["레몬", "lemon"], ["오렌지", "orange"], ["자몽", "grapefruit"],
  ["사과", "apple"], ["배", "pear"], ["복숭아", "peach"], ["망고", "mango"], ["파인애플", "pineapple"], ["바나나", "banana"], ["코코넛", "coconut"], ["호박", "pumpkin"], ["치커리", "chicory"],
  ["귀리", "oat"], ["보리", "barley"], ["현미", "brownrice"], ["쌀", "rice"], ["대두", "콩", "soybean", "soy"], ["완두", "pea"], ["아마씨", "flaxseed", "linseed"], ["치아씨", "chiaseed"], ["햄프씨드", "hempseed"],
  ["달맞이꽃", "eveningprimrose"], ["보리지", "borage"], ["호두", "walnut"], ["아몬드", "almond"], ["올리브", "olive"], ["해바라기", "sunflower"], ["MCT", "중쇄지방산", "mct"],
  ["N-아세틸글루코사민", "nacetylglucosamine", "nag"], ["엠에스엠", "msm"], ["타트체리", "tartcherry"], ["체리", "cherry"], ["딸기", "strawberry"], ["라즈베리", "raspberry"], ["감초", "licorice"],
  ["은행잎", "ginkgo"], ["에키네시아", "echinacea"], ["발레리안", "valerian"], ["카모마일", "chamomile"], ["페퍼민트", "peppermint"], ["로즈마리", "rosemary"], ["바질", "basil"], ["오레가노", "oregano"],
  ["흑후추", "blackpepper"], ["양배추", "cabbage"], ["아티초크", "artichoke"], ["민들레", "dandelion"], ["우엉", "burdock"], ["연근", "lotusroot"], ["알팔파", "alfalfa"], ["보리새싹", "barleygrass"], ["밀싹", "wheatgrass"], ["콜린", "choline", "콜린타르타르산염", "cholinebitartrate"], ["암라", "인도구스베리", "amla", "emblica"], ["굴", "oyster"], ["알파리포산", "alphalipoicacid", "lipoicacid"], ["2-푸코실락토스", "2fl", "2-fl", "fucosyllactose"], ["유청단백", "유청", "whey", "wpc", "wpi"], ["우유", "milk"], ["밀배아", "밀배유", "wheatgerm"], ["피조아", "페이조아", "feijoa"], ["라임", "lime"], ["유칼립투스", "eucalyptus"], ["마그네슘", "magnesium"], ["칼슘", "calcium"], ["아연", "zinc"], ["철", "iron"], ["고추", "캡사이신", "capsicum", "capsiate"]
].map(g => [...new Set(g.map(x => { const n = norm(x); if (!DISP.has(n)) DISP.set(n, x); return n; }))]);

let ALIAS = null;
function aliasMap() {
  if (ALIAS) return ALIAS;
  ALIAS = new Map();
  for (const r of M) {
    
    if (/혼합|복합|mixture|complex|blend|\(제\s?\d{4}-\d+호\)/i.test(r.name + " " + dash(r.latin))) continue;
    const g = [...new Set([r.name, ...String(dash(r.aliases)).split(/[,/;]|\s또는\s/), String(dash(r.latin)).split(/\s(?:var|ssp|subsp)\./)[0]].map(x => { x = String(x).trim(); const n = norm(x); if (n.length >= 2 && !DISP.has(n)) DISP.set(n, x); return n; }).filter(t => t.length >= 2))];
    if (g.length < 2 || g.length > 10) continue;
    for (const t of g) { if (!ALIAS.has(t)) ALIAS.set(t, new Set()); g.forEach(x => ALIAS.get(t).add(x)); }
  }
  return ALIAS;
}
const EN_PART = { bark: "껍질", leaf: "잎", leaves: "잎", root: "뿌리", seed: "씨", seeds: "씨", fruit: "열매", flower: "꽃", peel: "껍질", rind: "껍질", stem: "줄기", rhizome: "뿌리줄기", berry: "열매", kernel: "씨" };
function enPart(q) {
  const w = String(q).toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean); if (w.length < 2 || !EN_PART[w[w.length - 1]]) return [];
  const plant = w.slice(0, -1).join(" "), part = EN_PART[w[w.length - 1]], re = new RegExp("(^|[^a-z])" + plant.replace(/\s+/g, "\\s+") + "([^a-z]|$)", "i"), out = [];
  for (const r of M) if (re.test(String(dash(r.aliases))) && String(r.part || "").includes(part)) out.push(String(r.name).replace(/\([^)]*\)/g, "").trim());
  return out.length <= 12 ? out : [];
}

const PROC_RE = /(추출분말|추출물|추출액|추출|농축분말|농축액|농축물|농축|분말|파우더|가루|엑기스|엑스|오일|즙|가수분해물|발효물|건조물|동결건조|분획물)+$/;
const PART_RE = /(껍질|껍데기|과피|잎|뿌리|줄기|열매|씨앗|종자|씨|꽃|순|자실체|균사체|박)$/;
const stemOf = s => { let t = String(s || "").trim(); if (!/[가-힣]/.test(t)) t = cleanName(t); const k = t.replace(PROC_RE, ""); return k.length >= 1 ? k : t; };
const upperOf = s => { const k = stemOf(s), u = k.replace(PART_RE, ""); return u.length >= 2 ? u : k; };
let TYPO = null;

const jamo = c => { const x = c.charCodeAt(0) - 0xAC00; return x >= 0 && x < 11172 ? [Math.floor(x / 588), Math.floor(x % 588 / 28), x % 28] : null; };
const typoOk = (a, b) => { if (a.length !== b.length) return Math.min(a.length, b.length) >= 4; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { const p = jamo(a[i]), q = jamo(b[i]); if (!p || !q) return false; return (p[0] !== q[0]) + (p[1] !== q[1]) + (p[2] !== q[2]) <= 1; } return true; };
function typoNames() { if (TYPO) return TYPO; const s = new Set(); M.forEach(r => { [r.name, ...String(dash(r.aliases)).split(/[,/;]/)].forEach(x => { const k = norm(String(x).replace(/\([^)]*\)/g, "")); if (k.length >= 3 && /[가-힣]/.test(k)) s.add(k); }); }); ITEMS.forEach(x => { const k = norm(x.name); if (k.length >= 3) s.add(k); }); SYN.forEach(g => g.forEach(t => { if (t.length >= 3 && /[가-힣]/.test(t)) s.add(t); })); TYPO = [...s]; return TYPO; }

const EN2KO = { "red ginseng": "홍삼", "korean red ginseng": "홍삼", ginseng: "인삼", "korean ginseng": "인삼", "black garlic": "흑마늘", garlic: "마늘", ginger: "생강", turmeric: "강황", "green tea": "녹차", aloe: "알로에", "aloe vera": "알로에", collagen: "콜라겐", theanine: "테아닌", cranberry: "크랜베리", blueberry: "블루베리", elderberry: "엘더베리", pomegranate: "석류", grape: "포도", "grape seed": "포도씨", apple: "사과", lemon: "레몬", spirulina: "스피루리나", chlorella: "클로렐라", lutein: "루테인", "black soybean": "검정콩", soybean: "대두", oat: "귀리", "pumpkin seed": "호박씨", pumpkin: "호박", mulberry: "뽕나무", "mulberry leaf": "뽕잎", cinnamon: "계피", licorice: "감초", "rose hip": "로즈힙", rosehip: "로즈힙", "sea buckthorn": "비타민나무", saffron: "사프란", "goji berry": "구기자", goji: "구기자", "jujube": "대추", "schisandra": "오미자", "omija": "오미자", "chaga": "차가버섯", "reishi": "영지버섯", "shiitake": "표고버섯" };
const ENSFX = [["concentrate powder", "농축분말"], ["extract powder", "추출분말"], ["juice powder", "즙분말"], ["extract", "추출물"], ["powder", "분말"], ["concentrate", "농축액"], ["juice", "즙"], ["oil", "오일"], ["pe", "추출물"]];
const RAWFIX = Object.fromEntries(Object.entries({"오렌지":"당귤나무","스위트오렌지":"당귤나무","대두단백":"대두","l-테아닌":"테아닌","홍화씨유":"잇꽃","아가베":"용설란","키위":"다래나무","마리골드꽃":"천수국","용과":"피타야","유향":"보스웰리아","밀배아":"밀","타우마틴":"토마틴","몰다비안밤":"Moldavian","달팽이":"식용달팽이","샤타바리":"Shatavari","전동싸리":"옐로우 스위트클로버","피브로인":"식용누에","한천":"우뭇가사리","마리골드꽃추출물":"천수국","감잎":"감나무","메나퀴논-7":"비타민K2","대두레시틴":"레시틴","곤약감자추출물":"곤약","보라지유":"보리지","베타카로틴":"β-카로틴","자라":"식용자라","깔라만시":"필리핀 레몬","크로스포비돈":"폴리비닐피로리돈","락툴로오스":"락툴로즈","브로멜라인":"프로테아제","밀식이섬유":"밀","크로스카멜로스나트륨":"가교카복시메틸셀룰로스나트륨","글루코아밀라제":"글루코아밀라아제","퀘르세틴":"케르세틴","세인트존스워트":"서양고추나물","바실러스서브틸리스":"Bacillus","벌꿀":"꿀","귀리식이섬유":"귀리","당밀":"사탕수수","홍차":"차나무","연잎":"연꽃","팜유":"팜","카놀라유":"유채","메이플시럽":"설탕단풍","진피":"귤나무","d-리보스":"D-리보오스","글루코사민염산염":"글루코사민","참다래":"다래나무","골드키위":"다래나무"}).map(([k, v]) => [norm(k), v]));
function expand(q) {
  if (q && !/[가-힣]/.test(q) && !expand._in) { const s = String(q).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); let stem = s, ko = "";
    for (const [e, k] of ENSFX) if (stem.endsWith(" " + e)) { stem = stem.slice(0, -e.length - 1).trim(); ko = k; break; }
    let kr = EN2KO[stem] || ""; expand._in = true;
    try { if (!kr) { const h = expand(stem).find(t => /[가-힣]/.test(t)); if (h && ko) kr = DISP.get(h) || h; }
      if (kr) { const a = expand(kr + ko), b = expand(q); return [...new Set([...a, ...b])]; } } finally { expand._in = false; } }
  const n = norm(q), st = norm(stemOf(q)), sfx = n.length > st.length && n.startsWith(st) ? n.slice(st.length) : "", o = new Set([n]);
  { const fx = RAWFIX[st] || RAWFIX[n]; if (fx) expand(fx).forEach(t => o.add(t)); } 
  const heads = new Set([st]);
  
  const T = typoNames(); if (/[가-힣]/.test(st) && st.length >= 3 && !T.includes(st)) { let c = 0; for (const k of T) if (Math.abs(k.length - st.length) <= 1 && editDist(st, k, 1) <= 1 && typoOk(st, k)) { heads.add(k); if (++c >= 3) break; } }
  
  for (const g of SYN) if (g.some(t => heads.has(t))) g.forEach(t => heads.add(t));
  
  for (const t of [...heads]) { const a = aliasMap().get(t); if (a && a.size <= 12) a.forEach(x => heads.add(x)); }
  
  for (const t of heads) { if (!t) continue; if (!/[가-힣]/.test(t)) o.add(t); else if (t.length >= 3 || !sfx) o.add(t); else { o.add(t + sfx); if (t.length === 1) STRICTT.add(t + sfx); } }
  return [...o].filter(Boolean);
}

const FOLLOW1 = ["추출", "농축", "분말", "소스", "엑기스", "엑스", "즙", "액", "가루", "오일", "젓", "살", "조림", "튀김", "구이", "통조림"].map(x => norm(x));

const STRICTT = new Set();
const strictHit = (h, t) => { for (let i = h.indexOf(t); i >= 0; i = h.indexOf(t, i + 1)) { let j = i; while (j > 0 && /[가-힣]/.test(h[j - 1])) j--; let p = h.slice(j, i), g = 0; while (p && g++ < 6) { const m = p.match(MODPRE); if (!m || !m[0]) break; p = p.slice(m[0].length); } if (!p) return true; } return false; };
const hitT = (h, t) => { if (STRICTT.has(t)) return strictHit(h, t); if (t.length > 1 || !/[가-힣]/.test(t)) return h.includes(t); if (h === t) return true; return FOLLOW1.some(f => h.includes(t + f)); };
const hitAny = (h, qs) => qs.some(t => hitT(h, t));
function editDist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let best = i; for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < best) best = cur[j]; } if (best > max) return max + 1; prev = cur; }
  return prev[b.length];
}

function suggest(q, names) { const nq = norm(q), max = nq.length <= 3 ? 1 : 2, seen = new Map(); for (const nm of names) { const n = norm(nm); if (n.length < 2) continue; const d = editDist(nq, n, max); if (d <= max && (!seen.has(nm) || seen.get(nm) > d)) seen.set(nm, d); } return [...seen].sort((a, b) => a[1] - b[1]).slice(0, 10).map(x => x[0]); }
const matchQ = (qs, text) => { const n = norm(text); return qs.some(t => n.includes(t)); };

const MWC = new Map(), DG = c => c >= "0" && c <= "9";
const mwOf = text => { const key = String(text || ""); let c = MWC.get(key); if (c) return c; const ps = key.split(/[|,;/()（）]/), w = new Set();
  for (const p of ps) { const a = p.toLowerCase().match(/[a-z0-9]+|[^a-z0-9\s\-.,'’·]+/g) || []; for (let i = 0; i < a.length; i++) w.add(norm(a.slice(i).join(""))); }
  c = { toks: ps.map(norm).filter(Boolean), w: [...w] }; if (MWC.size > 60000) MWC.clear(); MWC.set(key, c); return c; };
 
const AFT1 = ["추출", "농축", "분말", "엑기스", "즙", "액", "가루", "오일", "껍질", "잎", "뿌리", "줄기", "열매", "씨", "꽃", "순", "단백", "눈", "겨", "배아", "식이섬유", "올리고", "펩타이드", "전분", "가수", "발효", "복합", "새싹", "싹"].map(x => norm(x));
const headIs = (k, t) => k.startsWith(t) && !(DG(t[t.length - 1]) && k.length > t.length && DG(k[t.length]));
const matchW = (qs, text, strict) => { const c = mwOf(text); return qs.some(t => /[가-힣]/.test(t) ? (c.toks.some(k => headIs(k, t) && (t.length > 1 || k === t || AFT1.some(f => k.startsWith(t + f)))) || (!strict && t.length >= 4 && c.w.some(k => headIs(k, t)))) : (t.length >= 3 && c.w.some(k => headIs(k, t)))); };
const terms = q => String(q || "").trim().split(/\s+/).filter(Boolean);
function hl(text, q) { const h = esc(text), ts = terms(q).map(t => esc(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")); return ts.length ? h.replace(new RegExp(`(${ts.join("|")})`, "gi"), "<mark>$1</mark>") : h; }
const synLine = (q, qs) => { const ws = [...new Set(qs.filter(t => t !== norm(q)).map(t => DISP.get(t) || t))].slice(0, 10); return ws.length ? `<div class="syn">유사어도 함께 찾았어요 ${ws.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : ""; };
const emptyBox = (title, sub, sugg) => `<div class="empty">${ic("search-off")}<b>${title}</b>${sub}${sugg && sugg.length ? `<div class="sugg">${sugg.map(s => `<button data-sugg="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : ""}</div>`;


let TESTIX = null; const xrefs = s => { if (!TESTIX) { TESTIX = new Map(); GJ.forEach((d, i) => { if (d.g === "시험법" && d.c) TESTIX.set(d.c, i); }); }
  return s.replace(/(제\s?4\.\s?)(\d+-\d+)/g, (m, a, c) => TESTIX.has(c) ? `<a class="xref" data-go="test" data-sub="${TESTIX.get(c)}">${m}</a>` : m)
          .replace(/\[별표\s?(\d+)\]/g, (m, k) => `<a class="xref" data-go="law" data-sub="annex:${k}">${m}</a>`); }; 
const tblKey = L => { let h = 0x811c9dc5; const s = L.join("\n"); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36) + "_" + s.length.toString(36); };
function lawHtml(lines, q, startNo) {
  let out = "", rows = [], rawL = [];
  
  const exact = () => { if (!window.TSP || !rawL.length) return ""; const sp = window.TSP[tblKey(rawL)]; if (!sp) return ""; const R = sp.split("/"); if (R.length !== rawL.length) return "";
    let w = 0; const h = rawL.map((l, i) => { if (R[i] === "-") return "<tr></tr>"; const c = l.replace(/^\|/, "").replace(/\|$/, "").split("|").map(x => x.trim()), S = R[i].split(","); if (S.length !== c.length) return null;
      return "<tr>" + c.map((x, k) => { const [sz, br] = S[k].split(":"), [cs, rs] = sz ? sz.split("x").map(Number) : [1, 1]; if (!i) w += cs; const at = br ? br.split(".").map(Number) : [], seg = [0, ...at].map((b, z) => x.slice(b, z < at.length ? at[z] : undefined).trim());
        return `<td${cs > 1 ? ` colspan="${cs}"` : ""}${rs > 1 ? ` rowspan="${rs}"` : ""}>${seg.map(t => hl(t, q)).join("<br>").replace(/\[칸 삭제\]/g, '<span class="cdel" title="식약처 원본 문서에 적혀 있는 글자예요">[칸 삭제]</span>')}</td>`; }).join("") + "</tr>"; });
    return h.includes(null) ? "" : `<div class="ltw"><table class="ex${w > 6 ? " wide" : ""}">${h.join("")}</table></div>`; };
  const flush = () => { const X = rows.length ? exact() : ""; rawL = []; if (X) { out += X; rows = []; return; } if (rows.length) { out += `<div class="ltw"><table${rows[0] && rows[0].length > 6 ? " class=\"wide\"" : ""}>` + rows.map((r, ri) => "<tr>" + r.map(c => c.startsWith("\u0001") ? `<td class="same">${hl(c.slice(1), q)}</td>` : `<td>${hl(c, q)}</td>`).join("") + "</tr>").join("") + "</table></div>"; rows = []; } };
  lines.forEach((l, i) => {
    const t = l.trim(), ln = startNo != null ? `<span class="ln">${startNo + i}</span>` : "";
    if (t.startsWith("|")) { rawL.push(t); let c = t.replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim()); const H = rows[0] ? rows[0].length : 0, pv = rows[rows.length - 1];
      if (H && c.length >= 2 && c.length < H && pv) { const k = H - 1 - c.length; c = [c[0], ...pv.slice(1, 1 + Math.max(0, k)).map(x => x.startsWith("\u0001") ? x : "\u0001" + x), ...c.slice(1)]; while (c.length < H) c.push(""); }  
      { const sq = (c[0] || "").split(/\s+/); const N = sq.length; if (N >= 5 && sq.every((x, i) => x === String(i + 1))) { const parts = c.slice(1).map(x => x.split(/\s+/).filter(Boolean)); for (let i = 0; i < N; i++) rows.push([String(i + 1), ...parts.map(p => { const k = Math.round(p.length / N) || 1; return p.slice(i * k, i * k + k).join(" "); })]); return; } }
      rows.push(c); return; }
    flush(); if (!t) return;
    const body = xrefs(hl(t, q)).replace(/\[수식:\s*([^\]]+)\]/g, (_, e) => `<span class="eq">${e.replace(/\brm\b|`/g, "").replace(/\s+over\s+/g, " ÷ ").replace(/TIMES/g, "×").trim()}</span>`);
    if (/^\d+\.\d+\.\d+/.test(t)) out += `<p class="l1">${ln}${body}</p>`;
    else if (/^\d+\.\d+\s+\S/.test(t) && t.length < 60) out += `<h4>${ln}${body}</h4>`;
    else if ((/^제\s?\d+\.\s/.test(t) || /^\d+\.\s*\S/.test(t) || /^\d+-\d+\s+\S/.test(t)) && t.length < 60) out += `<h3>${ln}${body}</h3>`;
    else if (/^\d+\)\s*\S/.test(t) && t.length < 50) out += `<h4>${ln}${body}</h4>`;
    else if (/^\(\d+\)/.test(t)) out += `<p class="l1">${ln}${body}</p>`;
    else if (/^\([가-하]\)/.test(t)) out += `<p class="l2">${ln}${body}</p>`;
    else if (/^[①-⑳]|^[a-z]\)|^[㉮-㉻]/.test(t)) out += `<p class="l3">${ln}${body}</p>`;
    else out += `<p>${ln}${body}</p>`;
  });
  flush(); return out;
}
const blocksOf = text => { const out = []; let cur = { t: "", ls: [] }; for (const l of text.split("\n")) { const m = l.trim().match(/^(\d)\)\s*(제조기준|규격|최종제품의 요건|제품의 요건|시험법)\s*$/); if (m) { if (cur.t || cur.ls.join("").trim()) out.push(cur); cur = { t: m[2], ls: [] }; } else cur.ls.push(l); } out.push(cur); return out.filter(b => b.t || b.ls.join("").trim()); };


const M = MAT.rows.map(r => Object.fromEntries(MAT.cols.map((c, i) => [c, r[i]])));
const PEST = P ? P.rows.map(r => ({ food: P.foods[r[1]], ko: P.pests[r[0]][0], en: P.pests[r[0]][1], v: r[2] })) : [];
const REV = (() => { const d = GJ.find(x => x.t === "개정연혁및부칙"); return d ? d.x.split("\n").map(l => l.trim().match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|$/)).filter(Boolean).map(m => ({ n: +m[1], no: m[2].replace(/^○\s*/, ""), body: m[3] })).sort((a, b) => b.n - a.n) : []; })();
const TODAY = localYMD().replace(/-/g, "");
const futureDates = s => [...s.matchAll(/(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일부터 시행/g)].map(m => ({ txt: m[0], ymd: m[1] + m[2].padStart(2, "0") + m[3].padStart(2, "0") })).filter(x => x.ymd > TODAY);
function pick(lines, re) { const i = lines.findIndex(l => re.test(l.trim())); if (i < 0) return ""; const head = lines[i].trim().replace(re, "").replace(/^\s*[:：]\s*/, "").trim(), sub = []; for (let j = i + 1; j < lines.length; j++) { const t = lines[j].trim(); if (/^\([가-하]\)/.test(t) || /^[①-⑳]/.test(t)) sub.push(t); else if (/^[:：]/.test(t)) { if (sub.length) sub[sub.length - 1] += " " + t; else sub.push(t); }   else if (/^(\(\d+\)|\d+\))\s/.test(t) || /^\d+\)\S/.test(t) || /^\(\d+\)/.test(t)) break; else if (t && sub.length) sub[sub.length - 1] += " " + t; else if (t && !head) sub.push(t); else if (t) break; } return [head, ...sub].filter(Boolean).join("\n"); }
function rawSpec(lines) { const s = lines.findIndex(l => /^\d\)\s*규격\s*$/.test(l.trim())), e = lines.findIndex((l, k) => k > s && /^\d\)\s*\S/.test(l.trim())); if (s < 0) return { raw: "", fin: "" }; const raw = [], fin = []; let item = ""; for (const t of lines.slice(s + 1, e < 0 ? undefined : e).map(x => x.trim())) { const m = t.match(/^\(\d+\)\s*(.+?)(?:\s*[:：].*)?$/); if (m) item = m[1].replace(/\s*[:：].*$/, ""); const r = t.match(/^\([가-하]\)\s*원료성\s*제품\s*[:：]\s*(.+)$/), f = t.match(/^\([가-하]\)\s*최종\s*제품\s*[:：]\s*(.+)$/); if (r) raw.push(`${item} — ${r[1]}`); if (f) fin.push(`${item} — ${f[1]}`); } return { raw: raw.join("\n"), fin: fin.join("\n") }; }
const ITEMS = GJ.map((d, i) => {
  if (!d.g.startsWith("개별기준") || !/^\d-\d+$/.test(d.c) || /삭제/.test(d.t)) return null;
  const L = d.x.split("\n"), sp = rawSpec(L);
  const delay = REV.map(r => { const bu = r.body.split(/부\s*칙/).slice(1).join(" "), fd = futureDates(bu); return fd.length && new RegExp(`(^|[^\\d-])${d.c.replace("-", "\\-")}(?![\\d-])`).test(bu) ? { no: r.no, when: fd[0].txt } : null; }).filter(Boolean)[0] || null;
  return { i, code: d.c, name: d.t.replace(/_/g, "/"), kind: d.c.startsWith("1-") ? "영양성분" : "기능성 원료",
    rawm: pick(L, /^\(\d+\)\s*원재료/) || pick(L, /^\(\d+\)\s*원료\s*$/), content: pick(L, /^\(\d+\)\s*기능성분\(또는 지표성분\)의\s*함량/), func: pick(L, /^\(\d+\)\s*기능성\s*내용/),
    intake: pick(L, /^\(\d+\)\s*일일\s*섭취량/), caution: pick(L, /^\(\d+\)\s*섭취\s*시\s*주의사항/), spraw: sp.raw, spfin: sp.fin, delay };
}).filter(Boolean);
const one = s => String(s || "").replace(/\n/g, " · ").replace(/\([가-하]\)\s*/g, "");
const specKey = name => Object.keys(MAT.specs).filter(k => !/\(제\s?\d{4}/.test(k)).find(k => norm(k) === norm(name));


const MODS0 = [
  { id: "mat", c: "blue", icon: "search", name: "원료 등재 확인", desc: "국내 사용가부·등재 목록", long: "식품공전 [별표 1~3], 건기식 고시형·개별인정·[별표 5] 제조 사용 불가, 식품첨가물 등재 여부와 근거 목록" },
  { id: "spec", c: "green", icon: "file-certificate", name: "원료 기준/규격", desc: "고시형 함량·규격·섭취량", long: "건기식 공전 제3. 개별 기준 및 규격 — 원료성 제품·최종제품 규격, 일일섭취량, 기능성, 섭취 시 주의사항" },
  { id: "pest", c: "orange", icon: "plant-2", name: "잔류물질 기준", desc: "농약 잔류허용기준", long: "식품공전 [별표 4] 농약 잔류허용기준과 기준 미설정 시 적용 원칙" },
  { id: "add", c: "violet", icon: "flask", name: "첨가물 사용기준", desc: "첨가물 성분규격·사용기준", long: "식품첨가물공전 품목별 사용기준·주용도, 천연향료 기원물질" },
  { id: "po", c: "teal", icon: "clipboard-list", name: "발주 원료", desc: "내 PO 원료의 공전 판정", long: TT("po_long", "SAP 구매오더 — 내가 발주 중이거나 발주했던 원료와 그 원료의 공전 기준·잔류·회수/부적합") },
  { id: "prod", c: "rose", icon: "package", name: "제품 사례", desc: "품목제조신고·보고", long: "건강기능식품 품목제조신고 제품(제품명·업체명으로 찾기, 원재료·기능성·기준규격 사례)과 회수·판매중지·검사 부적합" },
  { id: "dom", c: "orange", icon: "building-store", name: "국내식품 검색", desc: "제품명·업체명으로 찾기", long: "식품안전나라 국내식품 검색과 같은 결과 — 제품명(원료 이름)으로 그 원료를 만드는 국내 업체를, 업체명(또는 SAP 공급업체 번호)으로 그 업체 제품을 찾아요" },
  { id: "imp", c: "sky", icon: "truck-delivery", name: "수입 정보", desc: "수입 실적·국가별 수입허용", long: "수입 실적은 수입식품정보마루 수입식품조회와 같은 자료(제품명·수입업체·제조업소로 찾기), 국가별 수입허용·검사생략은 나라별로 들여올 수 있는 품목과 정밀검사 생략 여부예요." },
  { id: "kind", c: "green", icon: "category", name: "종류별 원료", desc: "원료·기능별 쓸 수 있는 종류", long: "원료나 기능을 넣으면 쓸 수 있는 종류가 나와요" },
  { id: "nat", c: "sky", icon: "world", name: "나라별 기준", desc: "18개국 원료·법규", long: "18개국에서 원료를 쓸 수 있는지와 법규 원문" },
  { id: "test", parent: "law", c: "teal", icon: "microscope", name: "시험법", desc: "시험 절차와 계산식", long: "건기식 공전 제4. 시험법 — 붕해·성분별 시험법과 계산식" },
  { id: "rev", parent: "law", c: "amber", icon: "calendar-event", name: "시행 예정 개정", desc: "개정 전후 규격 비교", long: "고시는 됐고 아직 시행 전인 원료 규격 — 지금과 바뀔 내용, 우리 자재 표시" },
  { id: "law", c: "indigo", icon: "book", name: "원문", desc: "공전·고시 원문 검색", long: "공전 본문 목차, 별표, 개정·시행일, 식품공전·첨가물공전·표시기준 등 관련 고시 검색" }
];
const MODS = MODS0.filter(m => m.id !== "po" || window.PODATA);

const NAVG = [["원료·제품 조회", ["po", "dom", "imp", "prod"]], ["원료 넓게 보기", ["kind", "nat"]], ["공전·고시 기준", ["mat", "spec", "pest", "add", "law"]]];
const navBtn = m => `<button data-go="${m.id}" data-c="${m.c}"><span class="ic">${ic(m.icon)}</span><span class="t">${m.name}</span><span class="d">${m.desc}</span></button>`;
$("#mods").innerHTML = `<button data-go="home"><span class="ic">${ic("layout-dashboard")}</span><span class="t">홈</span><span class="d">통합 검색·오늘 알림</span></button>` + NAVG.map(([g, ids]) => `<div class="navg">${g}</div>` + ids.map(id => MODS.find(m => m.id === id && !m.parent)).filter(Boolean).map(navBtn).join("")).join("") + MODS.filter(m => !m.parent && !NAVG.some(g => g[1].includes(m.id))).map(navBtn).join("");
if (I) $("#ver").innerHTML = `<b>●</b> 「건강기능식품의 기준 및 규격」<br>${GJNO} · 시행 ${fmtDate(I.gongjeon.eff)}<br>매주 월요일 자동 갱신 · API ${I.apiFetched}`;
let route = { m: "home", q: "", sub: "" };
function go(m, q = "", sub = "") {
  if (m === "rev") { m = "law"; sub = "rev"; } 
  route = { m, q, sub };
  store.set("pg_route", JSON.stringify(route));
  try { const hs = "#" + [m, q, sub].map(s => encodeURIComponent(s || "")).join("/").replace(/\/+$/, ""); if (location.hash && location.hash !== hs && !go.fromHist) { try { const vs = { sc: {}, sel: {}, val: {} }; $$("#view [id]").forEach(el => { if (el.scrollTop > 0) vs.sc[el.id] = el.scrollTop; if (el.dataset.sel) vs.sel[el.id] = el.dataset.sel; if (/^(INPUT|SELECT)$/.test(el.tagName) && el.type !== "checkbox") vs.val[el.id] = el.value; else if (el.type === "checkbox") vs.val[el.id] = el.checked; }); history.replaceState(Object.assign({}, history.state, { y: window.scrollY, vs }), "", location.hash); } catch (e) {} history.pushState({ y: 0, d: (go.depth || 0) + 1 }, "", hs); go.depth = (go.depth || 0) + 1; } else history.replaceState(history.state, "", hs); } catch (e) {}
  go.fromHist = false; { const bb = $("#bkbtn"); if (bb) bb.hidden = !(go.depth > 0); }
  const mod0 = MODS.find(x => x.id === m), mod = mod0 && mod0.parent ? MODS.find(x => x.id === mod0.parent) : mod0, v = $("#view");
  $$("#mods button").forEach(b => b.setAttribute("aria-current", b.dataset.go === (mod ? mod.id : m)));
  v.dataset.c = mod ? mod.c : "blue";
  $(".topbar").dataset.c = v.dataset.c;
  $("#pt").innerHTML = mod ? `${ic(mod.icon)}${mod.name}` : `${ic("layout-dashboard")}홈`;
  ({ home: vHome, card: vCard, po: vPo, bk: vBasket, dom: (v, q) => domView(v, q), mat: vMat, spec: vSpec, pest: vPest, add: vAdd, prod: vProd, imp: vImp, kind: vKind, nat: vNat, rev: vRev, check: vCheck, test: vTest, law: vLaw })[m](v, q, sub);
   
  const ry = go.restoreY || 0, vs = go.restoreVS; go.restoreY = 0; go.restoreVS = null; clearTimeout(go.rt); window.scrollTo({ top: ry });
  if (vs) for (const [id, v] of Object.entries(vs.val || {})) { const el = $("#" + id); if (!el) continue; if (typeof v === "boolean") { if (el.checked !== v) { el.checked = v; el.dispatchEvent(new Event("change", { bubbles: true })); } } else if (el.value !== v && [...(el.options || [{ value: v }])].some(o => o.value === v)) { el.value = v; el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); } }
  if (ry > 0 || vs) { let n = 0, stopped = false; addEventListener("wheel", () => { stopped = true; }, { once: true }); const done = new Set(); const tick = () => { if (stopped || n++ > 30) return; let left = false;
    if (vs) { for (const [id, s] of Object.entries(vs.sel || {})) { if (done.has("s" + id)) continue; const el = $("#" + id), t = el && el.querySelector(s); if (t) { t.click(); done.add("s" + id); } else left = true; }
      for (const [id, y] of Object.entries(vs.sc || {})) { const el = $("#" + id); if (el && el.scrollHeight > el.clientHeight && Object.keys(vs.sel || {}).every(k => done.has("s" + k))) { if (Math.abs(el.scrollTop - y) > 4) { el.scrollTop = y; left = true; } else done.add("c" + id); } else left = true; } }
    if (Math.abs(window.scrollY - ry) > 4) { window.scrollTo({ top: ry }); left = true; }
    if (left) go.rt = setTimeout(tick, 100); }; go.rt = setTimeout(tick, 80); }
}
document.addEventListener("click", e => {
  const cp = e.target.closest("[data-copy]"); if (cp) { e.preventDefault(); e.stopPropagation(); copyText(COPY[cp.dataset.copy] || "", cp); return; }
  const bk = e.target.closest("[data-basket]"); if (bk) { e.preventDefault(); toggleBasket(bk.dataset.basket); bk.classList.toggle("on", inBasket(bk.dataset.basket)); bk.innerHTML = basketLabel(bk.dataset.basket); const n = $("#bkN"); if (n) n.textContent = getBasket().length; return; }
  const cv = e.target.closest("[data-csv]"); if (cv) { e.preventDefault(); if (CSV[cv.dataset.csv]) saveCSV(CSV[cv.dataset.csv]); return; }
  const fv = e.target.closest("[data-fav]"); if (fv) { e.preventDefault(); toggleFav(fv.dataset.fav, fv.dataset.label || ""); fv.classList.toggle("on", isFav(fv.dataset.fav)); fv.innerHTML = favLabel(fv.dataset.fav); return; }
  const cm = e.target.closest("[data-cmp]"); if (cm) { e.preventDefault(); toggleCmp(cm.dataset.cmp); $$(`[data-cmp="${CSS.escape(cm.dataset.cmp)}"]`).forEach(b => { b.classList.toggle("on", inCmp(b.dataset.cmp)); b.innerHTML = cmpLabel(b.dataset.cmp, b.dataset.small); }); const n = $("#cmpN"); if (n) n.textContent = getCmp().length; return; }
  const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); if (popWant(g)) return matPop(g.dataset.q); if ("lk" in g.dataset) return lkGo(g); if (popDlg && popDlg.open) popDlg.close(); go(g.dataset.go, g.dataset.q || "", g.dataset.sub || ""); return; }
  const s = e.target.closest("[data-sugg]"); if (s) { const inp = $("#view .sbox input"); if (inp) { inp.value = s.dataset.sugg; inp.dispatchEvent(new Event("input")); } }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches && e.target.matches('.ccard[role="button"]')) e.target.click(); });

const codeToRaw = s => { const c = String(s || "").trim(); if (!/^\d{8}$/.test(c) || !OURM) return null; const m = OURM.find(o => String(o.code) === c); if (!m) return null; const nm = cleanMat(m.name).replace(/\([^)]*\)|,.*$/g, "").trim(), q = findRawName(m.name) || nm.replace(/\s+/g, ""); window._fromCode = { q, code: c, name: m.name }; return q; };
$("#hq").addEventListener("keydown", e => { if (e.key === "Enter" && $("#hq").value.trim()) { const q = codeToRaw($("#hq").value) || $("#hq").value.trim(); pushRecent(q); go("mat", q);   $("#hq").value = ""; $("#hq").blur(); } });
const hqFill = () => { if ($("#hqdl").childElementCount) return; const s = new Set(); ITEMS.forEach(x => s.add(x.name)); M.forEach(x => { const nm = String(x.name || "").replace(/\([^)]*\)/g, "").trim(); if (nm) s.add(nm); }); $("#hqdl").innerHTML = [...s].sort((a, b) => a.localeCompare(b, "ko")).map(x => `<option value="${esc(x)}">`).join(""); };
$("#hq").addEventListener("focus", hqFill); setTimeout(hqFill, 2000);

const head = m => "";
const searchBox = (id, ph, val, ex) => `<div class="sbar"><label class="sbox">${ic("search")}<input id="${id}" placeholder="${esc(ph)}" value="${esc(val)}" autocomplete="off"></label></div>`;
const modOf = id => MODS.find(x => x.id === id);

const CSV = {};

function saveCSV({ name, head, rows }) { saveBlob(`${name}_${localYMD()}.xlsx`, makeXlsx([{ name, head, rows }])); }
function saveCSVOld({ name, head, rows }) {
  const cell = c => `"${String(c ?? "").replace(/"/g, '""')}"`;
  const text = "﻿" + [head, ...rows].map(r => r.map(cell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  a.download = `${name}_${localYMD()}.csv`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const csvBtn = (key, data) => { CSV[key] = data; return `<button class="xbtn" data-csv="${key}">${ic("file-spreadsheet")}엑셀로 저장</button>`; };

const getJ = (k, d) => { try { return JSON.parse(store.get(k) || "null") || d; } catch (e) { return d; } };
const getRecent = () => getJ("pg_recent", []);
function pushRecent(q) { q = q.trim(); if (q.length < 2) return; store.set("pg_recent", JSON.stringify([q, ...getRecent().filter(x => x !== q)].slice(0, 12))); }
const getFav = () => getJ("pg_fav", []);
const isFav = key => getFav().some(f => f.key === key);
function toggleFav(key, label) { const f = getFav(); store.set("pg_fav", JSON.stringify(isFav(key) ? f.filter(x => x.key !== key) : [{ key, label }, ...f].slice(0, 30))); }
const favLabel = key => isFav(key) ? `${ic("star-filled")}즐겨찾기됨` : `${ic("star")}즐겨찾기`;
const favBtn = (key, label) => `<button class="fbtn ${isFav(key) ? "on" : ""}" data-fav="${esc(key)}" data-label="${esc(label)}">${favLabel(key)}</button>`;
const getCmp = () => getJ("pg_cmp", []);
const inCmp = n => getCmp().includes(n);
function toggleCmp(n) { const c = getCmp(); store.set("pg_cmp", JSON.stringify(inCmp(n) ? c.filter(x => x !== n) : [...c, n].slice(-4))); }
const cmpLabel = (n, small) => inCmp(n) ? `${ic("check")}${small ? "" : "비교에 담김"}` : `${ic("plus")}${small ? "" : "비교에 담기"}`;
const cmpBtn = (n, small) => "";  
function bindSearch(id, fn, ms = 250) { const el = $("#" + id); const keep = () => { const qv = el.value.trim(); if (route.q !== qv) { route.q = qv; try { history.replaceState(history.state, "", "#" + [route.m, qv, route.sub].map(s => encodeURIComponent(s || "")).join("/").replace(/\/+$/, "")); } catch (e) {} } }; el.addEventListener("input", deb(() => { keep(); fn(); }, ms)); $$("#view [data-ex]").forEach(b => b.onclick = () => { el.value = b.dataset.ex; fn(); }); setTimeout(() => el.focus(), 0); fn(); }


const favGo = key => { const [m, q, sub] = key.split("|"); return `data-go="${esc(m)}" data-q="${esc(q || "")}" data-sub="${esc(sub || "")}"`; };
function mineTile() {
  const fv = getFav();
  if (!fv.length) return "";
  return `<section class="tile t-mine"><h3>${ic("star")}즐겨찾기</h3><div class="recent">${fv.map(f => `<button ${favGo(f.key)}>${ic("star-filled")}${esc(f.label)}</button>`).join("")}</div></section>`;
}

const SCOPES = [["card", "통합"], ["mat", "등재"], ["spec", "규격"], ["dom", "국내식품"], ["prod", "건기식 제품"], ["imp", "수입"], ["pest", "잔류농약"], ["add", "첨가물"], ["law", "원문"]];
function vHome(v) {
  
  
  v.innerHTML = `<div id="homeTdy"></div><div id="homeOld"></div>`; vHomeOld($("#homeOld"));
  const put = () => { const t = $("#homeTdy"); if (!t) return; t.outerHTML = todayHtml(); bindToday(); };
  if (_TDI) put(); else requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => revOursAsync(() => { _TDI = null; put(); }), 0)));
}
const ME_ERN = () => { const me = store.get("pg_me") || ""; const t = TEAMINFO.find(x => x[0] === me); return t ? [me, t[1]] : ["", ""]; };
const d8 = s => String(s || "").replace(/-/g, "").slice(0, 8);
let TDY = [];

const PROCX = /(분말|추출물|추출분말|추출액|농축액|농축분말|농축|파우더|엑기스|오일|건조|원료|혼합분말)+$/;
function matOfSup(name, mats) {
  const c = norm(String(name || "").replace(/\s+/g, "").replace(PROCX, "")); if (c.length < 2) return false;
  for (const m of mats) { const mc = norm(coreName(m).replace(/\s+/g, "").replace(PROCX, "")); if (mc.length < 2) continue; if (mc === c || (c.length >= 2 && mc.includes(c)) || (mc.length >= 3 && c.includes(mc))) return true; }
  return false;
}
let _TDI = null, _REV = null;
 
 
const revKey = L => { let s = L.map(x => x.name + "|" + x.delay.when).join("^") + "#"; for (const o of OURM) s += o.code + (o.end ? "x" : "") + o.name.length + ","; let hsh = 0; for (let i = 0; i < s.length; i++) hsh = (hsh * 31 + s.charCodeAt(i)) | 0; return String(hsh); };
function revOursAsync(done) { if (_REV) return done(); if (!OURM.length) { _REV = []; return done(); } const L = ITEMS.filter(x => x.delay), out = []; let i = 0; const key = revKey(L), sv = getJ("pg_revours", null); if (sv && sv.k === key) { const S = new Set(sv.n); _REV = L.filter(x => S.has(x.name)); return done(); } const step = () => { const t = performance.now(); while (i < L.length && performance.now() - t < 30) { const x = L[i++]; if ((analyzeMat(x.name).ours || []).some(o => !o.end)) out.push(x); } if (i < L.length) setTimeout(step, 15); else { _REV = out; try { store.set("pg_revours", JSON.stringify({ k: key, n: out.map(x => x.name) })); } catch (_) {} done(); } }; setTimeout(step, 0); }
function todayIssues() { if (!_TDI) _TDI = todayIssues0(); return _TDI; }
function todayIssues0() {
  const out = [], [, ern] = ME_ERN(), today = localYMD().replace(/-/g, "");
  const myV = new Set(PO.filter(r => ern && r.ern === ern).map(r => vnorm(r.v))), seen = new Map();
  (supplierAlerts() || []).filter(a => matOfSup(a.name, a.sup.mats)).forEach(a => { const key = a.name + "|" + a.sup.name, lab = a.t === "recall" ? "회수" : "부적합"; if (seen.has(key)) { const o = seen.get(key); if (!o.k[1].includes(lab)) o.k[1] += "·" + lab; return; } const o = { k: ["red", lab], t: a.name, w: a.sub, m: `공급업체 ${a.sup.name}${myV.has(vnorm(a.sup.name)) ? " · 내 발주 업체" : ""}`, go: ["prod", a.name, a.t] }; out.push(o); seen.set(key, o); });
  if (ern) PO.filter(r => r.ern === ern && r.d >= "2026-01-01" && r.open > 0 && r.due && d8(r.due) < today).forEach(r => out.push({ k: ["amber", "납기 지남"], t: r.n, w: `PO ${r.po} · 미입고 ${r.open}${r.un || ""}`, m: `납품일 ${fmtDate(r.due)}`, go: ["po", r.po] }));
  if (OURM.length && _REV) {   const rev = _REV; if (rev.length) out.push({ k: ["amber", "개정"], t: `${rev[0].delay.when.replace(/일부터 시행/, "일")}부터 규격이 바뀌는 우리 원료`, w: rev.map(x => x.name).join(", "), m: "원료별 바뀌는 내용 보기", go: ["rev", ""] }); }
  return out;
}
function todayHtml() {
  TDY = todayIssues(); const off = new Set(getJ("pg_dismiss", []));
  TDY.forEach(x => x.id = [x.k[1], x.t, x.w].join("|"));
  const L = TDY.map((x, i) => [x, i]).filter(([x]) => !off.has(x.id));
  if (!L.length) return "";
  return `<div class="abar">${L.map(([x, i]) => `<div class="aitem" data-ti="${i}"><span class="tag ${x.k[0]}">${x.k[1]}</span><div class="at"><b>${esc(x.t)}</b><span class="w">${esc(x.w)}</span></div><span class="m">${esc(x.m)}</span><button class="ax" data-x="${i}" title="닫기 — 다시 안 보여요" aria-label="닫기">${ic("x")}</button></div>`).join("")}</div>`;
}
function bindToday() {
  $$(".abar .aitem").forEach(el => el.onclick = e => { const x = e.target.closest(".ax"); const it = TDY[+el.dataset.ti];
    if (x) { e.stopPropagation(); const d = getJ("pg_dismiss", []); d.push(it.id); store.set("pg_dismiss", JSON.stringify(d.slice(-300))); el.remove(); if (!$(".abar .aitem")) $(".abar")?.remove(); return; }
    go(it.go[0], it.go[1], it.go[2] || ""); });
}

 
const KINDS = [
  { re: /콜라겐|collagen/i, name: "콜라겐", ind: /콜라겐|collagen/i, gj: null, imp: /콜라겐|collagen|peptan|verisol|naticol|solugel/i, skip: /젤라틴|gelatin|엘라스틴|비오틴|컴플렉스|complex|뮤코다당/i,
    org: [["피쉬 (어류)", /피쉬|피시|생선|어류|마린|연어|대구|메기|틸라피아|비늘|fish|marine|salmon|cod\b|scale|naticol|peptan f/i], ["소", /비프|우피|보바인|(^|\s)소\s?콜라겐|bovine|beef|peptan b|kapro b/i], ["돼지", /포크|돈피|돼지|pork|porcine|vepro/i], ["닭·연골 (2형)", /2형|type\s?(2|ii)\b|비변성|undenatured|chicken|닭|계육|연골|cartilage/i], ["유래 표시 없음", /./]],
    alt: { t: "식물성·비건 콜라겐 대체", re: /(비건|식물성|베지|vegan).{0,6}(콜라겐|collagen)|콜라겐.{0,4}(비건|식물성)|식물성.{0,6}펩타이드|vc-h1/i, note: "콜라겐이 아니라 식물 원료로 만든 대체품으로 이름 붙인 제품이에요. 실제 원재료는 제품을 눌러 확인해 주세요." } },
  { re: /식이섬유|dietary\s?fib(er|re)|^fiber$/i, name: "식이섬유", ind: /식이섬유|말토덱스트린|구아검/, gj: /식이섬유$|^구아검|^글루코만난|말토덱스트린|아라비아검|이눌린|폴리덱스트로스|분말한천/, imp: null }
];
const kindOf = q => KINDS.find(k => k.re.test(q));
function kindDetail(q, el) {
  const K = kindOf(q); if (!K || !el) return;
  const M = new Map(), no = x => String(x.no || "").replace(/[^0-9-]/g, "").replace(/^-/, "");
  for (const x of INDIV) if (K.ind.test(x.n)) { const k = no(x), g = M.get(k) || { no: k }; const n = x.n.replace(/\((기능성원료인정)?(New)?제[^)]*호\)/g, "").trim(); if (!g.n || n.length > g.n.length) g.n = n; if (x.co) g.co = x.co; if (x.f && (!g.f || x.src === "I-0050")) g.f = x.f; if (x.d && !g.d) g.d = x.d; M.set(k, g); }
  const f1 = t => { const a = String(t || "").replace(/\r/g, ""), ko = a.split(/\(영문\)/)[0].replace(/\(국문\)/g, "").replace(/\s+/g, " ").trim(); return ko; };
  const inds = [...M.values()].sort((a, b) => b.no.localeCompare(a.no, undefined, { numeric: true }));
  const gj = K.gj ? GJ.filter(x => /개별기준 · 기능성 원료/.test(x.g) && K.gj.test(x.t.replace(/\(.*\)/, ""))) : [];
  const pick = (t, re) => { const m = String(t).match(re); return m ? m[1].replace(/\s+/g, " ").trim() : ""; };
  const T = (h, rows) => `<div class="tw" style="max-height:340px"><table class="t"><thead><tr>${h.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
  el.innerHTML = (gj.length ? `<div class="kdt"><span class="tag green">건기식</span> 고시형 ${gj.length}종 <small>규격만 맞추면 어느 회사 원료든 쓸 수 있어요</small></div>` + T(["원료", "함량 기준", "기능성", "하루 섭취량"], gj.map(x => { const s = x.x; return `<tr><td><a data-go="card" data-q="${esc(x.t.split(/[_(]/)[0])}"><b>${esc(x.t.replace(/_/g, " · "))}</b></a></td><td class="sm">${esc(pick(s, /함량\s*[:：]\s*([\s\S]*?)(?=\n\s*2\)\s*규격)/).slice(0, 220))}</td><td class="sm">${esc(pick(s, /기능성 내용\s*[:：]?\s*([\s\S]*?)(?=\n\s*\(2\)\s*일일)/).slice(0, 260))}</td><td class="sm">${esc(pick(s, /\(2\)\s*일일섭취량\s*[:：]?\s*([\s\S]*?)(?=\n\s*\(3\)\s*섭취)/).slice(0, 320))}</td></tr>`; }).join("")) : "")
    + (inds.length ? `<div class="kdt"><span class="tag green">건기식</span> 개별인정 ${inds.length}건 <small>인정받은 회사의 원료만 쓸 수 있어요</small></div>` + T(["원료", "인정받은 곳", "기능성", "하루 섭취량"], inds.map(g => `<tr><td><b>${esc(g.n)}</b><div class="dim" style="font-size:12px">제${esc(g.no)}호</div></td><td class="sm">${esc(g.co || "-")}</td><td class="sm">${esc(f1(g.f) || "공개 자료에 없음")}</td><td class="sm">${esc(String(g.d || "").replace(/\s+/g, " ").trim() || "공개 자료에 없음")}</td></tr>`).join("")) : "")
    + (K.imp ? `<div id="kdimp"><div class="kdt"><span class="tag gray">일반식품</span> 실제 수입된 원료</div><div class="none">불러오는 중…</div></div>` : "") + (K.alt ? '<div id="kdalt"></div>' : "");
  if (K.imp) loadImh(() => { const box = $("#kdimp"); if (!box) return; const G = new Map(), lim = new Date(Date.now() - 3 * 365 * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
    for (const r of IMHR) { if (!r.rw || String(r.dt) < lim || /\(제\d{4}-/.test(r.itm)) continue; const nm = r.ko + " " + r.en; if (!K.imp.test(nm) || K.skip.test(nm)) continue; const k = r.en.toUpperCase().replace(/\s+/g, " ") + "|" + r.mf, g = G.get(k); if (!g) G.set(k, { r, n: 1, im: new Set([r.im]) }); else { g.n++; g.im.add(r.im); if (r.dt > g.r.dt) g.r = r; } }
    const by = K.org.map(([t]) => [t, []]); for (const g of G.values()) { const nm = g.r.ko + " " + g.r.en + " " + g.r.raw; by[K.org.findIndex(o => o[1].test(nm))][1].push(g); }
    const L = by.filter(x => x[1].length); L.forEach(x => x[1].sort((a, b) => b.n - a.n));
    const show = i => { box.innerHTML = `<div class="kdt"><span class="tag gray">일반식품</span> 실제 수입된 원료 ${G.size}종 <small>최근 3년 수입신고 기준. 건기식 기능성 원료로 인정된 것은 아니고, 완제품이 섞일 수 있어요</small></div><div class="cobar">${L.map((x, j) => `<button class="chip" data-kd="${j}" aria-pressed="${i === j}">${esc(x[0])} ${x[1].length}</button>`).join("")}</div>` + (L[i] ? T(["원료 (상품명)", "제조사", "수입한 곳", "최근 수입"], L[i][1].map(g => `<tr><td><b>${esc(g.r.ko)}</b><div class="dim" style="font-size:12px">${esc(g.r.en)}</div></td><td class="sm">${esc(g.r.mf)}<div class="dim" style="font-size:12px">${esc(g.r.mc)}</div></td><td class="sm">${esc([...g.im].slice(0, 3).join(", "))}${g.im.size > 3 ? ` 외 ${g.im.size - 3}곳` : ""}</td><td class="sm">${fmtDate(g.r.dt)}<div class="dim" style="font-size:12px">${g.n}번</div></td></tr>`).join("")) : '<div class="none">최근 3년 수입 없음</div>'); box.querySelectorAll("[data-kd]").forEach(b => b.onclick = () => show(+b.dataset.kd)); }; show(0); });
  if (K.alt) loadDomYears([]).then(ok => ok && loadDomMk()).then(ok => { const box = $("#kdalt"); if (!ok || !box) return; const S = new Map(); for (const x of DOMMK) if (!x[4] && K.alt.re.test(x[0])) { const k = x[0] + "|" + x[1]; if (!S.has(k) || S.get(k)[2] < x[2]) S.set(k, x); }
    const L = [...S.values()].sort((a, b) => b[2].localeCompare(a[2])); if (L.length) box.innerHTML = `<div class="kdt"><span class="tag gray">일반식품</span> ${K.alt.t} ${L.length}건 <small>${K.alt.note}</small></div>` + T(["제품", "만든 곳", "신고일"], L.map(x => `<tr><td><a data-go="dom" data-q="${esc(x[0])}"><b>${esc(x[0])}</b></a></td><td class="sm">${esc(DOMIDX.cos[x[1]])}</td><td class="sm">${fmtDate(x[2])}</td></tr>`).join("")); });
}
 
const ABROAD = {"at":"2026년 12월 22일","c":{"미국":{"note":"일반식품은 GRAS(안전하다고 인정)나 첨가물 규정으로 봐요. GRAS 통지는 통지한 회사의 그 원료와 용도에만 해당하고 FDA 허가가 아니에요. 보충제(건기식)는 별도 허용 목록이 없고, 1994년 10월 15일 전에 미국에서 팔리지 않은 새 원료는 대개 FDA에 미리 알려야 해요.","d":{"collagen":["q","소·돼지 콜라겐 펩타이드에 대한 FDA GRAS 통지를 찾지 못함. 돼지 콜라겐은 육제품 결착용(1.0~3.5%)만 있음","소 유래는 광우병 관련 금지 부위가 아니어야 함 (가죽 유래 제품은 예외)","GRN 21 · 21 CFR 189.5","https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=GRASNotices&id=21"],"fishcollagen":["q","어류 콜라겐에 대한 FDA GRAS 통지를 찾지 못함","","","https://www.fda.gov/food/generally-recognized-safe-gras/gras-notice-inventory"],"gelatin":["ok","FDA 식품 사용 물질 목록에 있음 (안정제·증점제 등)","최대 사용량 기준은 확인 못 함 · 소 유래 젤라틴은 정해진 공정으로 만들면 광우병 금지 원료에서 제외","FDA 물질 목록 · 21 CFR 189.5","https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?id=GELATIN&set=FoodSubstances"],"vegancollagen":["ok","Geltor사의 재조합 콜라겐(닭 콜라겐 서열을 대장균으로 발효)만. 다른 회사 재조합 콜라겐은 해당 안 됨","스포츠음료 2%, 단백질 분말 95%, 영양바 25%, 젤리 10% 이하 등 · 단백질 80% 이상, 납·카드뮴 0.1, 비소 0.2, 수은 0.05 mg/kg 이하 · 영아용 조제식, 육류·가금류 등 USDA 관할 식품 제외","GRN 1171","https://www.fda.gov/media/186898/download"],"guar":["ok","GRAS로 규정됨 · 식이섬유로 표시 가능","최대 %: 빵류 0.35, 시리얼 1.2, 우유제품 0.6, 치즈 0.8, 유제품 대체품 1.0, 유지류 2.0, 그레이비·소스 1.2, 잼 1.0, 가공채소·채소주스 2.0, 수프 0.8, 단 소스·시럽 1.0, 나머지 0.5","21 CFR 184.1339","https://www.law.cornell.edu/cfr/text/21/184.1339"],"phgg":["q","가수분해물에 대한 공식 근거를 찾지 못함. 구아검 기준을 그대로 적용하면 안 됨","","",""],"glucomannan":["q","단독 글루코만난의 사용 근거는 찾지 못함 (알긴산·잔탄검과 섞은 복합체만 7% 이하로 있음) · 식이섬유로 표시 가능(잠정)","","GRN 407(복합체)","https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=GRASNotices&id=407"],"oat":["ok","귀리 베타글루칸(식이섬유로 표시 가능), 귀리겉껍질 섬유(표시 가능, 잠정)","베타글루칸: 정해진 식품에 1회 0.75~3.0 g, 영유아식·육류·가금류 제외 (GRN 437) · 겉껍질 섬유: 빵·쿠키·시리얼·스낵 등 5~14% (GRN 261)","GRN 437 · 261 · 544","https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=GRASNotices&id=437"],"rmd":["ok","타피오카 유래와 옥수수 유래 저항성 덱스트린 · 식이섬유로 표시 가능(잠정). 밀 유래는 통지를 찾지 못함","1회 최대: 타피오카 1.2~15 g(건조 기준), 옥수수 분말 1.2~10 g · 영아용 조제식·영아식 제외(타피오카)","GRN 1170 · 1045 · 1133","https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=GRASNotices&id=1133"],"soyfiber":["q","사용 근거를 찾지 못함. 식이섬유 표시는 가능(잠정)","","FDA 식이섬유 검토(2018)","https://www.fda.gov/files/food/published/Review-of-the-Scientific-Evidence-on-the-Physiological-Effects-of-Certain-Non-Digestible-Carbohydrates-PDF.pdf"],"woodear":["q","분리한 목이버섯 섬유의 근거를 찾지 못함","","",""],"wheat":["ok","밀짚 추출 섬유(Comet사)와 밀겨 추출물(아라비노자일란). 그 밖의 일반 밀 식이섬유는 사용 근거를 찾지 못함","밀짚 추출: 머핀 4.5%, 바 12.5%, 스낵 16.7%, 음료 대체로 1.0~2.1%, 영아식·육가공 등 제외, 총 식이섬유 65% 초과, 납·비소 0.1, 카드뮴 0.3, 수은 0.05 mg/kg 미만 · 밀겨 추출: 1회 2.4~3.2 g","GRN 1266 · 343","https://www.fda.gov/media/191905/download"],"barley":["ok","보리 섬유, 식품 전반 (영아용 조제식 제외, 육류·가금류는 조건 있음) · 베타글루칸은 식이섬유로 표시 가능","심장질환 강조표시: 베타글루칸 하루 3 g, 1회 기준량에 수용성 섬유 0.75 g 이상","GRN 207 · 344 · 21 CFR 101.81","https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=GRASNotices&id=207"],"acacia":["ok","GRAS 규정과 식품첨가물 규정에 있음 · 식이섬유로 표시 가능(잠정)","최대 %: 음료 2.0, 시리얼 6.0, 곡물바 35.0, 케이크·쿠키류 3.0, 수프 2.5, 스낵 4.0, 젤라틴·푸딩 2.5, 껌 5.6, 당과·프로스팅 12.4, 딱딱한 사탕 46.5, 부드러운 사탕 85.0, 견과 8.3, 알코올음료 20.0 등 (이 밖의 식품군은 원문 확인)","21 CFR 184.1330 · 172.780","https://www.law.cornell.edu/cfr/text/21/172.780"],"corn":["ok","옥수수 겉껍질 섬유, 옥수수겨 아라비노자일란 · 식이섬유로 표시 가능(잠정)","겉껍질 섬유는 정해진 식품에 0.25~3.0% · 아라비노자일란은 식품별 0.75~25.3% (크루통만 54.3%)","GRN 427 · 1073","https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=GRASNotices&id=427"],"inulin":["ok","식품 전반에 증량제로 · 식이섬유로 표시 가능(잠정)","43개 식품군별 사용량이 통지서에 있음 (원문 확인) · 이유식은 1회 1 g 이하, 영아용 조제식 제외","GRN 118","https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=GRASNotices&id=118"],"psyllium":["ok","심장질환 강조표시 규정에 원료로 들어 있고 식이섬유로 표시 가능. 다만 따로 된 사용 허가 규정은 찾지 못함","강조표시 조건: 순도 95% 이상, 단백질 3% 이하, 하루 수용성 섬유 7 g, 1회 기준량 1.7 g 이상 · 강조표시할 때 물 섭취·질식 주의문구","21 CFR 101.81 · 101.17(f)","https://www.law.cornell.edu/cfr/text/21/101.81"],"polydextrose":["ok","허가된 식품첨가물 · 식이섬유로 표시 가능(잠정) · 육류·가금류·영유아식 제외","최대 % 없음 · 1회 15 g을 넘으면 설사 유발 가능 문구 표시","21 CFR 172.841","https://www.law.cornell.edu/cfr/text/21/172.841"],"fenugreek":["q","호로파는 향신료·향료로만 GRAS. 씨앗 섬유(농축물)의 근거는 찾지 못함","","21 CFR 182.10","https://www.law.cornell.edu/cfr/text/21/182.10"]}},"호주":{"note":"식품은 호주·뉴질랜드 식품기준(FSANZ), 건기식에 해당하는 보충제(등재의약품)는 TGA의 허용 원료 목록으로 봐요. 목록은 2026년 제3호(10월 16일 시행) 기준이에요. '주원료'는 효능을 내는 원료, '부원료'는 부형제예요. 동물 유래 원료는 보충제에서 광우병(TSE) 관련 기준도 맞춰야 해요.","d":{"collagen":["ok","보충제: 가수분해 콜라겐은 주원료·부원료, 일반 콜라겐은 부원료만. 식품: 소가죽 콜라겐은 기준에 언급됨, 돼지·가수분해 콜라겐은 따로 된 항목 없음","용량 제한 없음 · 소 유래는 광우병 없는 소 (소가죽 콜라겐은 예외)","허용 원료 목록 1535·2626번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/3"],"fishcollagen":["ok","식품: 명태 껍질 유래 콜라겐 펩타이드는 신소재 식품이 아니라는 의견 (영아용은 예외로 보임). 보충제: 콜라겐 항목에 유래 구분이 없음","생선 알레르기 표시 필수","FSANZ 의견 기록(2026.12)","https://www.foodstandards.gov.au/sites/default/files/2026-12/Record%20of%20Views%20as%20of%20December%202026.pdf"],"gelatin":["ok","식품과 보충제(주원료·부원료) 모두","용량 제한 없음 · 소 유래는 광우병 없는 소 (가죽 유래는 예외)","허용 원료 목록 2314번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/3"],"vegancollagen":["q","식품·보충제 어디에도 재조합 콜라겐 항목이 없음. 신소재·유전자변형 식품에 해당하는지 문의 필요","","",""],"guar":["ok","식품첨가물 412 · 보충제 주원료·부원료","식품은 적정량(GMP) · '구아 갈락토만난'으로 쓰면 하루 25 g 이하와 물 섭취 주의문구","식품기준 별표 16","https://www.legislation.gov.au/F2015L00442/latest/text"],"phgg":["q","가수분해물 항목이 식품·보충제 모두 없음. 구아검으로 봐도 되는지 확인 필요","","",""],"glucomannan":["ok","식품: 곤약 글루코만난 분말은 신소재 식품이 아니라는 의견. 보충제: 주원료는 '곤약(Amorphophallus konjac)' 이름으로, 글루코만난 이름은 부원료만","정제(알약) 형태 불가 · 미니컵 곤약젤리 금지 (질식 위험)","허용 원료 목록 571·2366번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/3"],"oat":["ok","식품: 귀리겉껍질 섬유·귀리 베타글루칸은 신소재 식품이 아니라는 의견. 보충제: 귀리(Avena sativa)는 주원료·부원료, 분리한 베타글루칸은 바르는 제품만","글루텐·귀리 표시 · 콜레스테롤 강조표시는 1회 베타글루칸 1 g 이상","허용 원료 목록 744번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/1"],"rmd":["ok","식품: 규격이 있고 식이섬유로 인정. 보충제: '말토덱스트린' 항목에 식이섬유 90% 이상 조건이 있음 (이 원료가 여기 해당하는지는 추정)","주원료일 때 하루 50 g 이하, 성인만, 혈당 관련 주의문구 · 식품 규격: 수분 5%, 회분 0.2%, 비소 1 ppm 이하","허용 원료 목록 3194번 · 식품기준 별표 3","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/4"],"soyfiber":["ok","식품: FSANZ 보고서에 흔히 쓰는 식이섬유로 나옴 (따로 된 허용 항목은 아님). 보충제: 대두 식이섬유라는 이름은 없음, 대두다당류는 부원료만","대두 알레르기 표시","FSANZ 기술평가(2014)","https://www.foodstandards.gov.au/sites/default/files/consumer/labelling/review/Documents/Technical%20evaluation%20report%20fibre.pdf"],"woodear":["q","보충제: 허용 원료 목록에 없음. 식품: 목이버섯 이름의 항목은 못 찾음","","허용 원료 목록 (2026 제3호)","https://www.legislation.gov.au/F2026L01382"],"wheat":["ok","식품: 밀겨 추출물은 신소재 식품이 아니라는 의견. 보충제: 밀 덱스트린은 주원료·부원료, '밀 식이섬유' 이름은 없음","밀 덱스트린은 캡슐·정제·환만 (분말 불가) · 밀·글루텐 표시","허용 원료 목록 5202번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/6"],"barley":["ok","식품: 보리 베타글루칸은 신소재 식품이 아니라는 의견. 보충제: 보리(Hordeum vulgare)는 주원료·부원료, 분리한 베타글루칸은 바르는 제품만","글루텐·보리 표시","허용 원료 목록 2584번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/3"],"acacia":["ok","식품첨가물 414 · 보충제 주원료·부원료","식품은 적정량(GMP) · 보충제 용량 제한 없음","식품기준 별표 16 · 목록 317번","https://www.legislation.gov.au/F2015L00442/latest/text"],"corn":["ok","식품: 옥수수겨 유래 불용성 섬유는 신소재 식품이 아니라는 의견. 보충제: 옥수수 섬유 이름은 없음 (옥수수 Zea mays는 있음)","","FSANZ 의견 기록(2026.12)","https://www.foodstandards.gov.au/sites/default/files/2026-12/Record%20of%20Views%20as%20of%20December%202026.pdf"],"inulin":["ok","식품에서 식이섬유로 인정 · 보충제 주원료·부원료","용량 제한 없음 (영유아 식품 기준은 확인 안 함)","허용 원료 목록 2706번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/3"],"psyllium":["ok","보충제: 차전자피 분말은 주원료·부원료. 식품: 흔히 쓰는 식이섬유로 나옴 (따로 된 허용 항목은 아님)","최대 용량 없음 · 어린이 용량을 적으면 의사 상담 문구","허용 원료 목록 4217번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/5"],"polydextrose":["ok","식품첨가물 1200 · 보충제는 부원료만","식품은 적정량(GMP) · 100 g당 25 g 이상이면 설사 유발 가능 문구","식품기준 별표 16 · 목록 3993번","https://www.legislation.gov.au/F2015L00442/latest/text"],"fenugreek":["ok","식품: 씨앗이 향신료 식품으로 분류됨. 보충제: 호로파(Trigonella)는 주원료·부원료. 농축 섬유는 확인 안 됨","용량 제한 없음","허용 원료 목록 5032번","https://www.legislation.gov.au/F2026L01382/asmade/2026-10-13/text/original/pdf/5"]}},"중국":{"note":"일반식품은 신식품원료(新食品原料) 공고, 식품첨가물 기준(GB 2760-2024), 제품 표준으로 봐요. 건기식(保健食品)은 별도 목록이 있고, 등록(注册) 방식의 허용 여부는 확인하지 못했어요. '부형제'는 신고(备案) 제품의 부원료 목록 기준이에요.","d":{"collagen":["ok","일반식품: 콜라겐 펩타이드(胶原蛋白肽)는 식품으로 생산 허가 대상. 건기식: 확인 안 됨","검역을 통과한 동물의 가죽·뼈·힘줄 등을 효소로 분해, 1만 달톤 미만 · 가죽 공장 폐기물 등은 금지 · 이 허가 분류에는 캡슐·정제·액상 제형이 빠짐 · 중금속 등 세부 수치는 원문 확인 필요","GB 31645 (지방정부 생산허가 기준으로 확인)","http://www.leizhou.gov.cn/pdml/scjgj/gzdt/content/post_2158736.html"],"fishcollagen":["ok","일반식품: 콜라겐 펩타이드 기준에 원료로 비늘(鳞)이 들어 있음. 건기식: 확인 안 됨","콜라겐 펩타이드와 같음 · 세부 수치는 원문 확인 필요","GB 31645 (지방정부 생산허가 기준으로 확인)","http://www.leizhou.gov.cn/pdml/scjgj/gzdt/content/post_2158736.html"],"gelatin":["ok","식품첨가물(증점제) · 건기식 부형제와 캡슐","적정량 사용 (일부 식품군 제외)","GB 2760-2024","https://gb2760.cfsa.net.cn/addtives/faid/152.html"],"vegancollagen":["q","재조합 콜라겐(重组胶原蛋白)의 식품 허가를 찾지 못함. 새 원료는 신식품원료 심사가 필요할 수 있음","","신식품원료 설명(2014)","https://zwfw.nhc.gov.cn/kzx/tzgg/xspylsp_225/201404/t20140421_1274.html"],"guar":["ok","식품첨가물(증점제) · 건기식 부형제. 식이섬유 원료로 쓰는 것은 확인 안 됨","적정량 사용 (일부 식품군 제외) · 크림 1.0 g/kg 이하","GB 2760-2024","https://gb2760.cfsa.net.cn/addtives/faid/57.html"],"phgg":["q","가수분해 구아검(部分水解瓜尔胶)의 공식 근거를 찾지 못함","","",""],"glucomannan":["ok","곤약(魔芋)은 일반식품으로 관리. 정제한 글루코만난은 문서에 이름이 없음. 건기식: 확인 안 됨","확인한 문서에는 제한 없음","신식품원료 설명(2014)","https://zwfw.nhc.gov.cn/kzx/tzgg/xspylsp_225/201404/t20140421_1274.html"],"oat":["ok","귀리 베타글루칸(燕麦β-葡聚糖)은 신식품원료. 귀리 식이섬유와 건기식은 확인 안 됨","하루 5 g 이하 · 영유아 식품 불가 · 베타글루칸 70% 이상, 수분 5% 이하, 회분 8% 이하","2014년 제20호 공고","https://zwfw.nhc.gov.cn/kzx/tzgg/xspylsp_225/201412/t20141219_1264.html"],"rmd":["ok","저항성 덱스트린(抗性糊精)은 일반식품. 만드는 방법이나 함량이 다르면 확인 필요. 건기식: 확인 안 됨","총 식이섬유 82% 이상, 수분 6% 이하, 회분 0.5% 이하, pH 4~6","2012년 제16호 공고","https://zwfw.nhc.gov.cn/kzx/tzgg/xspylsp_225/202410/t20241012_2924.html"],"soyfiber":["q","대두 식이섬유 분말의 국가 표준은 있으나 내용은 확인 못 함","","GB/T 22494-2008","https://openstd.samr.gov.cn/bzgk/gb/newGbInfo?hcno=0C54114B76277FCC6F7755EAECD50570"],"woodear":["q","목이버섯(黑木耳)의 국가 표준은 있으나 식이섬유·추출물은 확인 못 함","","GB/T 6192-2019","https://openstd.samr.gov.cn/bzgk/gb/newGbInfo?hcno=332D594F2DA3DA0DFFD8FD31109BF108"],"wheat":["q","밀 식이섬유의 근거를 찾지 못함 (밀기울 국가 표준은 있으나 내용은 확인 못 함)","","GB/T 42225-2022","https://openstd.samr.gov.cn/bzgk/gb/newGbInfo?hcno=760BB5C8943514B496B15F0E5AD1F745"],"barley":["q","보리 베타글루칸은 2023년 신식품원료 목록에 없음. 귀리 베타글루칸 허가를 적용할 수 없음","","2023년 제4호 목록","https://www.nhc.gov.cn/sps/c100088/202305/a7c8df3563e442e0a5c86c43b882be7b/files/1734002782910_52858.pdf"],"acacia":["ok","식품첨가물(증점제 등) · 건기식 부형제. 식이섬유 원료로 쓰는 것은 확인 안 됨","적정량 사용 (일부 식품군 제외)","GB 2760-2024","https://gb2760.cfsa.net.cn/addtives/faid/1.html"],"corn":["q","옥수수 섬유(玉米纤维)의 근거를 찾지 못함","","",""],"inulin":["ok","이눌린(菊粉)은 신식품원료 목록에 있음. 건기식: 확인 안 됨","납 0.5, 비소 0.5 mg/kg 이하 · 하루 섭취량과 영유아 제한은 2009년 제5호 공고 원문 확인 필요","2023년 제4호 목록","https://www.nhc.gov.cn/sps/c100088/202305/a7c8df3563e442e0a5c86c43b882be7b/files/1734002782910_52858.pdf"],"psyllium":["ok","차전자피(圆苞车前子壳)는 신식품원료. 건기식: 확인 안 됨","식이섬유 80% 이상, 수분 12% 이하, 회분 4% 이하 · 영유아 식품 불가 · 하루 상한 없음","2014년 제10호 공고","https://zwfw.nhc.gov.cn/kzx/tzgg/xspylsp_225/201405/t20140530_1266.html"],"polydextrose":["ok","식품첨가물, 정해진 식품군만 · 건기식 부형제","조제유·발효유·빙과·초콜릿·사탕·제과·소시지·음료·젤리 등에 적정량 · 영유아 조제식 15.6~31.25 g/kg","GB 2760-2024 · GB 14880-2012","https://gb2760.cfsa.net.cn/addtives/faid/104.html"],"fenugreek":["ok","건기식에 쓸 수 있는 원료 목록에 있음(胡芦巴). 일반식품에는 원칙적으로 못 씀 (향신료 예외가 있는지는 확인 안 됨)","확인한 문서에는 제한 없음","위법감발 [2002] 51호","https://zwfw.nhc.gov.cn/kzx/zcfg/xspylsp_237/200202/t20020228_1316.html"]}}}};
const ABK = [["collagen", "콜라겐 펩타이드 (소·돼지)", /콜라겐|collagen/i], ["fishcollagen", "피쉬콜라겐", /콜라겐|collagen/i], ["vegancollagen", "재조합(동물 유래 아님) 콜라겐", /콜라겐|collagen/i], ["gelatin", "젤라틴", /젤라틴|gelatin|콜라겐|collagen/i],
  ["guar", "구아검", /^구아검|guar/i], ["phgg", "구아검가수분해물", /구아검|guar/i], ["glucomannan", "글루코만난 (곤약)", /글루코만난|곤약|glucomannan|konjac/i], ["oat", "귀리식이섬유 · 베타글루칸", /귀리|oat\b/i], ["rmd", "난소화성말토덱스트린", /난소화성|저항성\s?덱스트린|말토덱스트린|resistant/i], ["soyfiber", "대두식이섬유", /대두\s?식이섬유|soy\s?fib/i], ["woodear", "목이버섯식이섬유", /목이/i], ["wheat", "밀식이섬유", /^밀\s?식이섬유|wheat\s?fib/i], ["barley", "보리식이섬유 · 베타글루칸", /^보리|barley/i], ["acacia", "아라비아검", /아라비아검|아카시아검|acacia|gum arabic/i], ["corn", "옥수수겨식이섬유", /옥수수겨|corn\s?(bran|fib)/i], ["inulin", "이눌린 · 치커리추출물", /이눌린|치커리|inulin|chicory/i], ["psyllium", "차전자피식이섬유", /차전자|psyllium/i], ["polydextrose", "폴리덱스트로스", /폴리덱스트로스|polydextrose/i], ["fenugreek", "호로파종자식이섬유", /호로파|fenugreek/i]];
const ABFIB = new Set(["guar", "phgg", "glucomannan", "oat", "rmd", "soyfiber", "woodear", "wheat", "barley", "acacia", "corn", "inulin", "psyllium", "polydextrose", "fenugreek"]);
const ABS = { ok: ["green", "조건부 가능"], q: ["gray", "확인 안 됨"], no: ["red", "사용 불가"] };
 
const abOldK = (q, A) => { const all = /^(식이섬유|dietary\s?fib(er|re))$/i.test(q.trim()), nm = [q, A.base || ""]; return ABK.filter(([k, , re]) => all ? ABFIB.has(k) : nm.some(n => re.test(n))); };
const abOld = (el, K, c) => { el.innerHTML = `<div class="tw" style="max-height:360px"><table class="t"><thead><tr><th>원료</th><th>사용</th><th>내용</th><th>사용량 · 규격</th><th>근거</th></tr></thead><tbody>${K.map(([k, n]) => { const r = ABROAD.c[c].d[k] || ["q", "아직 조사하지 않음", "", "", ""], s = ABS[r[0]]; return `<tr><td><b>${esc(n)}</b></td><td><span class="tag ${s[0]}">${s[1]}</span></td><td class="sm">${esc(r[1])}</td><td class="sm">${esc(r[2] || "-")}</td><td class="sm">${r[4] ? `<a href="${esc(r[4])}" target="_blank" rel="noopener">${esc(r[3] || "공식 자료")}</a>` : esc(r[3] || "-")}</td></tr>`; }).join("")}</tbody></table></div>`; };
 
 
 
const KPLANT = /(대두|소이|쌀|완두|옥수수|콘|밀(?!크)|위트|식물성|비건|soy|rice|pea|corn|wheat|vegetable|vegan|plant).{0,16}(펩타이드|펩티드|peptide|콜라겐|collagen)/i, KANIM = /피쉬|피시|생선|어류|비프|우피|포크|돈피|돼지|닭|fish|marine|bovine|beef|pork|porcine|chicken|밀크|milk|whey|유청/i;
const KBRAND = [["베리솔 (Verisol, GELITA)", /베리솔|verisol/i], ["펩탄 (Peptan, Rousselot)", /펩탄|peptan/i], ["나티콜 (Naticol, Weishardt)", /나티콜|naticol/i], ["솔루겔 (Solugel, PB Leiner)", /솔루겔|solugel/i]];
const KSHOW = { "피쉬 (어류)": "피쉬콜라겐", "소": "소 콜라겐", "돼지": "돼지 콜라겐", "닭·연골 (2형)": "2형 콜라겐 (닭·연골)" };
const kindGj = K => K.gj ? GJ.filter(x => /개별기준 · 기능성 원료/.test(x.g) && K.gj.test(x.t.replace(/\(.*\)/, ""))) : [];
 
 
const FNX = [["관절·뼈", /관절|연골|뼈/], ["눈", /눈\s?건강|눈의|황반|어두운 곳|시각/], ["장·배변", /장\s?건강|장내|배변|유산균/], ["면역", /면역/], ["체지방", /체지방/], ["혈당", /혈당/], ["콜레스테롤", /콜레스테롤/], ["중성지방", /중성지[방질]/], ["혈압", /혈압/], ["혈행", /혈행|혈소판/], ["피부", /피부/], ["기억력·인지", /기억력|인지/], ["피로", /피로/], ["간", /간\s?건강/], ["수면", /수면/], ["긴장·스트레스", /긴장|스트레스/], ["항산화", /항산화/], ["근력·운동", /근력|근육|운동|지구력/], ["전립선", /전립선/], ["갱년기", /갱년기/], ["여성·월경", /월경|질\s?내|여성/], ["위", /위\s?(건강|점막|불편)|담즙/], ["요로", /요로/], ["치아·잇몸", /치아|잇몸|구강/], ["키 성장", /어린이 키|키 성장/], ["모발", /모발/]];
const FNA = { "관절": 0, "뼈": 0, "연골": 0, "눈": 1, "눈건강": 1, "장": 2, "장건강": 2, "배변": 2, "변비": 2, "면역": 3, "면역력": 3, "체지방": 4, "다이어트": 4, "혈당": 5, "콜레스테롤": 6, "중성지방": 7, "혈중중성지질": 7, "혈압": 8, "혈행": 9, "피부": 10, "피부보습": 10, "기억력": 11, "인지": 11, "인지기능": 11, "피로": 12, "피로개선": 12, "간": 13, "간건강": 13, "수면": 14, "수면건강": 14, "스트레스": 15, "긴장": 15, "항산화": 16, "근력": 17, "근육": 17, "운동": 17, "운동수행능력": 17, "전립선": 18, "갱년기": 19, "월경": 20, "여성건강": 20, "위": 21, "위건강": 21, "요로": 22, "치아": 23, "잇몸": 23, "키": 24, "키성장": 24, "모발": 25, "탈모": 25 };
const fnxOf = q => { const k = String(q).replace(/\s|·|기능|개선$|에좋은.*$/g, ""); if (k in FNA) return FNX[FNA[k]]; const k2 = k.replace(/건강$/, ""); if (k2 in FNA && k2.length > 1) return FNX[FNA[k2]]; return FNX.find(f => f[0].replace(/·/g, "") === k) || null; };
const KFORM = [["추출물·농축물", /추출|농축|엑기스|extract|concentrat|\bext\b/i], ["오일·유지", /오일|유지|\boil\b|올레오레진|oleoresin/i], ["발효물", /발효|ferment/i], ["효소분해물·펩타이드", /가수분해|효소|펩타이드|펩티드|peptide|hydroly/i], ["분말·과립", /분말|가루|파우더|과립|powder|granul/i], ["그 밖의 형태", /./]];
const indNo = x => String(x.no || "").replace(/[^0-9-]/g, "").replace(/^-/, ""), indName = n => n.replace(/\((기능성원료인정)?(New)?제[^)]*호\)/g, "").trim();
function indList(f) { const M = new Map(); for (const x of INDIV) if (f(x)) { const k = indNo(x) || x.n, g = M.get(k) || { no: k, n: "", f: "", d: "" }, n = indName(x.n); if (n.length > g.n.length) g.n = n; if (x.f && (!g.f || x.src === "I-0050")) g.f = x.f; if (x.d && !g.d) g.d = x.d; M.set(k, g); } return [...M.values()].sort((a, b) => b.no.localeCompare(a.no, undefined, { numeric: true })); }
const fnShort = t => koFn(t).replace(/["“”]/g, "").replace(/\(?생리활성기능\s*\d등급\)?|\(기타기능\s*I*\)/g, "").replace(/[①-⑨]\s*/g, "· ").replace(/(에|하는\s?데|시키는\s?데)?\s*도움을\s*줄\s*수\s*있(음|습니다)[.,]?/g, "").replace(/^[·:\s]+/, "").replace(/\s+/g, " ").trim();
function indGroup(L) { const M = new Map(); for (const x of L) { const k = norm(x.n.replace(/[®™Ⓡ]|TM\b/g, "")), g = M.get(k) || { n: x.n, nos: [], f: new Set(), d: new Set() }; if (x.n.length < g.n.length) g.n = x.n; g.nos.push(x.no); const f = fnShort(x.f); if (f) g.f.add(f); if (/\d/.test(x.d)) g.d.add(x.d.replace(/\s+/g, " ").trim()); M.set(k, g); } return [...M.values()]; }
const koFn = t => String(t || "").replace(/\r/g, "").split(/\(영문\)/)[0].replace(/\(국문\)/g, "").replace(/\s+/g, " ").trim();
const rawLs = x => String(x.rawm || "").split(/\n/).map(l => l.replace(/^\s*(\(\d+\)|\([가-힣]\)(-\d+)?|[가-힣]\))\s*/, "").replace(/^원재료\s*[:：]?\s*/, "").trim()).filter(l => l && !/제조|가공한/.test(l) || (l && !/^1-/.test(x.code)));
 
const strainOf = x => [...String((GJ[x.i] || {}).x || "").matchAll(/^\|\s*([A-Z][a-z]+)\s*\|\s*(.+?)\s*\|$/gm)].flatMap(m => m[2].split(/\s*,\s*/).map(t => t.replace(/^[A-Z][a-z]?\.\s*/, m[1] + " ")));
 
const intakeLs = s => { const t = String(s || "").replace(/\s+/g, " ").trim(), P = t.split(/\s*\([가-하]\)\s*/).filter(Boolean); if (P.length < 2 || !P.every(p => /\s*[:：]\s*/.test(p))) return ""; return P.map(p => { const m = p.match(/^(.*?)\s*[:：]\s*(.*)$/); return `<div class="ink"><b>${esc(m[2])}</b><span class="dim">${esc(m[1].replace(/(에|하는\s?데)?\s*도움을\s*줄\s*수\s*있음/g, "").trim())}</span></div>`; }).join(""); };
 
function kindFind(q) {
  const K = kindOf(q), F = K ? null : fnxOf(q);
  if (F) return { F, gj: ITEMS.filter(x => F[1].test(x.func)), ind: indList(x => F[1].test(koFn(x.f))), food: [], A: null };
  const A = analyzeMat(q), gj = K && K.gj ? ITEMS.filter(x => x.kind !== "영양성분" && K.gj.test(x.name.replace(/\(.*\)/, "").replace(/\//g, "_"))) : /유산균|프로바이오틱스|probiotic/i.test(q) && !A.g3.length ? ITEMS.filter(x => /프로바이오틱스/.test(x.name)) : A.g3, ind = indList(K ? x => K.ind.test(x.n) : x => A.ind.includes(x));
  const seen = new Set(), food = [...A.L.a1.map(r => ["green", "가능", r]), ...A.L.a3.map(r => ["green", "가능", r]), ...A.L.a2.map(r => ["amber", "제한적 사용", r])].filter(x => { const k = x[2].name + x[2].part; return seen.has(k) ? false : seen.add(k); });
  return { K, A, gj, ind, food, add: A.add };
}
function kindBox(q, at) {
  const el = at || $("#sx-kind"); if (!el) return; const R = kindFind(q), n = [...R.gj.map(x => x.name), ...R.ind.map(x => x.n)]; if (R.gj.length + R.ind.length + R.food.length < 2) return;
  const c = [["고시형", R.gj.length], ["개별인정", indGroup(R.ind).length], ["일반식품", R.food.length]].filter(x => x[1]).map(x => `${x[0]} ${x[1]}`).join(" · ");
  el.innerHTML = `<button class="sum1" data-go="kind" data-q="${esc(q)}"><b>${esc(q)} 종류</b><span>${c}</span><span class="dim">${[...new Set(n)].slice(0, 3).map(x => esc(x.length > 24 ? x.slice(0, 24) + "…" : x)).join(", ")}</span><span class="go1">종류별로 보기 ${ic("arrow-right")}</span></button>`;
}
function vKind(v, q, pop) {
  pop = pop === true; const $ = s => v.querySelector(s);
  v.innerHTML = pop ? `<input id="kq" type="hidden" value="${esc(q)}"><div id="kout"></div>` : head(modOf("kind")) + `<div class="panel">${searchBox("kq", "원료 또는 기능 (예: 마그네슘, 홍삼, 유산균, 눈 건강)", q, null)}<div class="natf" style="margin:12px 0 0"><span class="dim">기능으로 찾기</span>${FNX.slice(0, 18).map(f => `<button class="chip" data-kf="${esc(f[0])}">${esc(f[0])}</button>`).join("")}</div><div id="kout"></div></div>`;
  const out = $("#kout"); let tok = 0;
  const more = (rows, n) => rows.length > n ? rows.slice(0, n).join("") + rows.slice(n).map(r => r.replace(/^<tr/, '<tr class="kmo" hidden')).join("") : rows.join("");
  const T = (id, title, note, H, rows, n = 8) => rows.length ? `<section class="ksec" id="${id}"><div class="kh">${title} <span class="tag gray">${rows.length}</span><small>${note}</small></div><div class="tw natw"><table class="t kt"><thead><tr>${H.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${more(rows, n)}</tbody></table></div>${rows.length > n ? `<button class="srcb" data-kmo>나머지 ${rows.length - n}개 더 보기 ${ic("chevron-down")}</button>` : ""}</section>` : "";
  const cutx = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? `<span title="${esc(s)}">${esc(s.slice(0, n))}…</span>` : esc(s); };
  const ask = () => {
    const q = $("#kq").value.trim(), my = ++tok; if (!q) { out.innerHTML = '<div class="none">원료 이름이나 기능을 넣으면 쓸 수 있는 종류가 나와요.</div>'; return; }
    const R = kindFind(q), nut = R.gj.length && R.gj.every(x => x.kind === "영양성분"), prob = R.gj.find(x => /프로바이오틱스/.test(x.name));
     
    let gjH, gjR; if (!R.F && (nut || (prob && R.gj.length === 1))) { gjH = [prob ? "균종" : "종류", prob ? "" : "영문명", "공전 항목"]; gjR = R.gj.flatMap(x => { const L = prob === x ? strainOf(x).map(s => [s, s]) : rawLs(x).map(l => { const m = l.match(/^(.*?)\s*[(（]([A-Za-z].*)[)）]\s*$/); return m ? [m[1], m[2]] : [l, ""]; }); return [...new Map(L.map(l => [l[0], l])).values()].map(l => `<tr><td><b>${esc(l[0])}</b></td><td class="sm">${esc(l[1] === l[0] ? "" : l[1])}</td><td class="sm"><a data-go="spec" data-q="${esc(x.name)}">${esc(x.name)} · 제3. ${esc(x.code)}</a></td></tr>`); }); }
    else { gjH = ["원료", "만들 수 있는 원재료", "하루 섭취량", "기능성 (도움을 줄 수 있음)"]; gjR = R.gj.map(x => `<tr><td><a data-go="spec" data-q="${esc(x.name)}"><b>${esc(x.name)}</b></a></td><td class="sm">${cutx(rawLs(x).join(", "), 90)}</td><td class="sm">${intakeLs(x.intake) || cutx(x.intake, 160)}</td><td class="sm">${cutx(fnShort(one(x.func)), 80)}</td></tr>`); }
    const ind = indGroup(R.ind).map(x => `<tr><td><a data-go="mat" data-q="${esc(x.n)}"><b>${esc(x.n)}</b></a></td><td class="sm">${cutx([...x.f].join(" / "), 80) || "-"}</td><td class="sm">${cutx([...x.d].join(" / "), 45) || "-"}</td><td class="sm">${cutx(x.nos.slice(0, 3).join(", "), 60)}${x.nos.length > 3 ? ` 외 ${x.nos.length - 3}건` : ""}</td></tr>`);
    const food = R.food.map(([c, t, r]) => `<tr><td><a data-go="mat" data-q="${esc(r.name)}"><b>${esc(r.name)}</b></a></td><td><span class="tag ${c}">${t}</span></td><td class="sm">${esc(dash(r.part) || "-")}</td><td class="sm">${cutx(dash(r.latin), 60)}</td><td class="sm">${cutx(dash(r.condition), 80) || "-"}</td></tr>`);
    const jump = [["k1", "건기식 고시형", gjR.length], ["k2", "건기식 개별인정", ind.length], ["k3", "일반식품", food.length], ["k4", "최근 수입", -1]].filter(x => x[2] && !(R.F && x[0] === "k4")); if (R.K && R.K.imp) jump.unshift(jump.pop()); const bad = R.A && R.A.hf[0] === "bad" ? R.A.hf : null;
    out.innerHTML = `<div class="kh" style="margin-top:16px">${esc(R.F ? R.F[0] + " 기능성 원료" : q + ", 어떤 종류를 쓸 수 있나요?")}</div>${bad ? `<div class="note red" style="margin:8px 0"><b>${esc(bad[2])}</b> ${esc(bad[3])}</div>` : ""}<div class="natf">${jump.map(x => `<button class="chip" data-kj="${x[0]}">${x[1]} <b>${x[2] < 0 ? "…" : x[2]}</b></button>`).join("")}</div>${pop || R.F || !R.A ? "" : '<div id="sx-abroad" style="margin-top:10px"></div>'}
      ${R.K && R.K.imp ? '<section class="ksec" id="k4"></section>' : ""}${T("k1", '<span class="tag green">건기식</span> 고시형', "공전 규격에 맞으면 어느 회사 원료든 쓸 수 있어요", gjH, gjR)}${T("k2", '<span class="tag amber">건기식</span> 개별인정', "인정받은 회사의 원료만 쓸 수 있어요", ["원료", "기능성 (도움을 줄 수 있음)", "하루 섭취량", "인정번호"], ind)}${T("k3", '<span class="tag green">일반식품</span> 식품공전 원료 목록', "적힌 부위만 쓸 수 있어요", ["원료", "사용", "부위", "학명", "조건"], food)}
      ${R.F || (R.K && R.K.imp) ? "" : '<section class="ksec" id="k4"></section>'}${!bad && !gjR.length && !ind.length && !food.length ? `<div class="none">식약처 원료 목록에 '${esc(q)}' 이름이 없어요.</div>` : ""}`;
    if (R.F) return; if (R.A && $("#sx-abroad")) abroadBox(q, R.A, $("#sx-abroad")); const el = $("#k4"); el.innerHTML = '<div class="kh">최근 3년 수입된 종류</div><div class="none">불러오는 중…</div>';
    loadImh(() => { if (my !== tok || !el.isConnected) return; const lim = new Date(Date.now() - 3 * 365 * 864e5).toISOString().slice(0, 10).replace(/-/g, ""), K = R.K, qs = R.A.qs, G = new Map(), P = new Map(), byOrg = K && K.imp, B = byOrg ? K.org : KFORM;
      const nm0 = r => r.ko + " | " + r.en, hit = byOrg ? r => { const n = nm0(r); return KPLANT.test(n) && !KANIM.test(n) ? 2 : K.imp.test(n) && !K.skip.test(n) ? 1 : 0; } : r => matchW(qs, nm0(r)) ? 1 : 0;
      for (const r of IMHR) { if (!r.rw || String(r.dt).replace(/-/g, "") < lim || /\(제\d{4}-/.test(r.itm)) continue; const h = hit(r); if (!h) continue; const M = h === 2 ? P : G, k = (r.en || r.ko).toUpperCase().replace(/\s+/g, " "), g = M.get(k); if (!g) M.set(k, { r, n: 1, mf: new Set([r.mf]) }); else { g.n++; g.mf.add(r.mf); if (r.dt > g.r.dt) g.r = r; } }
      const by = B.map(() => []); for (const g of G.values()) by[B.findIndex(o => o[1].test(nm0(g.r) + (byOrg ? " " + g.r.raw : "")))].push(g);
      const sec = B.map((b, i) => [b[0], by[i]]); if (byOrg) sec.push(["식물성 펩타이드 (비건용 대체)", [...P.values()]]); const S = sec.filter(x => x[1].length), n = S.reduce((a, x) => a + x[1].length, 0);
      const db = out.querySelector('[data-kj="k4"] b'); if (db) db.textContent = n;
      const br = byOrg ? KBRAND.map(([t, re]) => [t, [...G.values()].filter(g => re.test(nm0(g.r)))]) : [];
      el.innerHTML = n ? `<div class="kh">최근 3년 수입된 종류 <span class="tag gray">${n}</span><small>식품 원료로 수입신고된 이름이에요. 같은 이름이라도 서류 확인이 필요해요</small></div><div class="tw natw"><table class="t kt"><thead><tr><th>${byOrg ? "유래" : "형태"}</th><th>수</th><th>많이 들어온 이름</th><th></th></tr></thead><tbody>${S.map(([t, L], i) => { L.sort((a, b) => b.n - a.n); return `<tr><td><b>${esc(t)}</b></td><td>${L.length}종</td><td class="sm">${L.slice(0, 4).map(g => esc((g.r.ko || g.r.en).slice(0, 40))).join("<br>")}</td><td><button class="srcb" data-kall="${i}">모두 보기</button></td></tr><tr class="kall" hidden><td colspan="4"></td></tr>`; }).join("")}</tbody></table></div>`
        + (br.length ? `<div class="knote">상품명: ${br.map(([t, L]) => `${esc(t)} <span class="tag ${L.length ? "green" : "gray"}">${L.length ? "수입 기록 있음" : "그 이름의 기록 없음"}</span>`).join(" · ")}</div>` : "") : `<div class="kh">최근 3년 수입된 종류</div><div class="none">'${esc(q)}' 이름으로 수입된 식품 원료 기록이 없어요.</div>`;
      el.querySelectorAll("[data-kall]").forEach(b => b.onclick = () => { const tr = b.closest("tr").nextElementSibling, L = S[+b.dataset.kall][1]; tr.hidden = !tr.hidden; b.textContent = tr.hidden ? "모두 보기" : "접기"; if (!tr.hidden && !tr.dataset.on) { tr.dataset.on = 1; tr.firstElementChild.innerHTML = `<div class="tw" style="max-height:360px"><table class="t"><thead><tr><th>제품명</th><th>영문명</th><th>제조사</th><th>나라</th><th>횟수</th><th>최근</th></tr></thead><tbody>${L.slice(0, 300).map(g => `<tr><td>${esc(g.r.ko)}</td><td class="sm">${esc(g.r.en)}</td><td class="sm">${esc(g.r.mf)}${g.mf.size > 1 ? ` 외 ${g.mf.size - 1}` : ""}</td><td class="sm">${esc(g.r.mc)}</td><td>${g.n}</td><td class="sm">${esc(String(g.r.dt).replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3"))}</td></tr>`).join("")}</tbody></table></div>${L.length > 300 ? `<div class="knote">${L.length}종 중 많이 들어온 300종이에요.</div>` : ""}`; } }); });
  };
  out.addEventListener("click", e => { const m = e.target.closest("[data-kmo]"); if (m) { m.previousElementSibling.querySelectorAll(".kmo").forEach(x => x.hidden = false); m.remove(); return; } const j = e.target.closest("[data-kj]"); if (j) { const s = $("#" + j.dataset.kj); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); } });
  if (pop) return ask();
  $$("#view [data-kf]").forEach(b => b.onclick = () => { $("#kq").value = b.dataset.kf; $("#kq").dispatchEvent(new Event("input")); });
  bindSearch("kq", ask);
}
 
 
 
const ABEN = { "센나":"senna|cassia senna|cassia angustifolia|cassia acutifolia","카스카라":"cascara","프랑굴라":"frangula","난각막":"egg membrane|eggshell membrane|egg shell membrane","아르기닌":"l-arginine|arginine","시트룰린":"l-citrulline|citrulline","라이신":"l-lysine|lysine","류신":"l-leucine|leucine","이소류신":"l-isoleucine|isoleucine","발린":"l-valine|valine","메티오닌":"l-methionine|methionine","트립토판":"l-tryptophan|tryptophan","오르니틴":"l-ornithine|ornithine","테아닌":"l-theanine|theanine","알부민":"albumin","로열젤리":"royal jelly","화분":"bee pollen|pollen","실리마린":"silymarin","알파gpc":"l-alpha-glycerylphosphorylcholine|alpha-gpc|choline alfoscerate","시티콜린":"citicoline","폴리코사놀":"policosanol","파파인":"papain","후코이단":"fucoidan","맥주효모":"brewer's yeast|brewers yeast","유청단백":"whey protein","유청단백질":"whey protein","태반":"placenta","락토페린":"lactoferrin","피니톨":"pinitol|d-pinitol","타가토스":"tagatose|d-tagatose","유비퀴놀":"ubiquinol","락추로스":"lactulose","이소말토올리고당":"isomalto-oligosaccharide","자일로올리고당":"xylo-oligosaccharide|xylooligosaccharide","대두올리고당":"soybean oligosaccharide","프락토올리고당":"fructo-oligosaccharide|fructooligosaccharide","폴리감마글루탐산칼륨":"polyglutamic acid","낙산":"butyric acid", "홍국": "red yeast rice|red yeast|anka", "nmn": "nicotinamide mononucleotide|beta nicotinamide mononucleotide|nmn", "루테인": "lutein", "지아잔틴": "zeaxanthin", "아스타잔틴": "astaxanthin", "라이코펜": "lycopene", "베타카로틴": "beta-carotene|betacarotene", "커큐민": "curcumin", "콜라겐": "collagen", "젤라틴": "gelatin", "글루코사민": "glucosamine", "콘드로이친": "chondroitin", "히알루론산": "hyaluronic acid|sodium hyaluronate|hyaluronate", "엠에스엠": "dimethyl sulfone|methylsulfonylmethane", "msm": "dimethyl sulfone|methylsulfonylmethane", "코엔자임q10": "ubidecarenone|coenzyme q10|ubiquinone", "코큐텐": "ubidecarenone|coenzyme q10", "비타민a": "vitamin a|retinol|retinyl palmitate|retinyl acetate", "비타민b1": "thiamine", "비타민b2": "riboflavin", "비타민b6": "pyridoxine", "비타민b12": "cyanocobalamin|mecobalamin", "비타민c": "ascorbic acid", "비타민d": "colecalciferol|cholecalciferol|ergocalciferol|vitamin d", "비타민e": "tocopherol|tocopherols|vitamin e", "비타민k": "phytomenadione|phytonadione|menaquinone 7|vitamin k", "나이아신": "nicotinamide|nicotinic acid|niacin", "판토텐산": "calcium pantothenate|pantothenic acid", "엽산": "folic acid", "비오틴": "biotin", "칼슘": "calcium carbonate|calcium citrate", "마그네슘": "magnesium oxide|magnesium citrate", "아연": "zinc oxide|zinc gluconate|zinc sulfate", "철": "ferrous fumarate|ferrous sulfate|iron", "셀레늄": "selenomethionine|sodium selenite", "셀렌": "selenomethionine|sodium selenite", "크롬": "chromium picolinate|chromic chloride", "테아닌": "theanine|l-theanine", "타우린": "taurine", "카페인": "caffeine", "카르니틴": "levocarnitine|carnitine", "크레아틴": "creatine", "글루타치온": "glutathione", "레시틴": "lecithin", "포스파티딜세린": "phosphatidylserine", "이눌린": "inulin", "프락토올리고당": "fructooligosaccharides|oligofructose|fructo-oligosaccharide", "갈락토올리고당": "galacto-oligosaccharide|galactooligosaccharides", "폴리덱스트로스": "polydextrose", "난소화성말토덱스트린": "resistant dextrin|resistant maltodextrin|indigestible dextrin", "구아검": "guar gum", "구아검가수분해물": "partially hydrolyzed guar gum|hydrolyzed guar gum", "글루코만난": "glucomannan|konjac", "아라비아검": "acacia|gum arabic|arabic gum", "알로에": "aloe vera", "스피루리나": "spirulina", "클로렐라": "chlorella", "프로폴리스": "propolis", "로얄젤리": "royal jelly", "스쿠알렌": "squalene", "식물스테롤": "phytosterols|plant sterols", "오메가3": "fish oil|omega-3", "dha": "docosahexaenoic acid|dha", "epa": "eicosapentaenoic acid", "피쉬오일": "fish oil", "어유": "fish oil", "크릴오일": "krill oil", "감마리놀렌산": "gamma-linolenic acid|borage seed oil|evening primrose oil", "공액리놀레산": "conjugated linoleic acid", "멜라토닌": "melatonin", "퀘르세틴": "quercetin", "헤스페리딘": "hesperidin", "레스베라트롤": "resveratrol", "나토키나제": "nattokinase", "유청단백질": "whey protein", "분리대두단백": "soy protein isolate", "대두이소플라본": "soy isoflavones|isoflavones", "자일리톨": "xylitol", "에리스리톨": "erythritol", "알룰로스": "allulose|psicose|d-allulose", "스테비아": "steviol glycosides|stevia", "수크랄로스": "sucralose", "구연산": "citric acid", "이산화규소": "silicon dioxide|silica", "스테아린산마그네슘": "magnesium stearate", "결정셀룰로스": "microcrystalline cellulose|cellulose", "베타글루칸": "beta-glucan", "가바": "gamma-aminobutyric acid|gaba", "세라마이드": "ceramide|ceramides", "엘라스틴": "elastin", "이노시톨": "inositol", "콜린": "choline", "알파리포산": "alpha lipoic acid|lipoic acid|thioctic acid", "epa및dha": "fish oil|omega-3|docosahexaenoic acid", "알콕시글리세롤": "shark liver oil|alkylglycerol|alkylglycerols", "옥타코사놀": "octacosanol|policosanol", "nag": "acetylglucosamine|n-acetylglucosamine|n-acetyl-d-glucosamine", "뮤코다당": "chondroitin|chondroitin sulfate", "라피노스": "raffinose", "분말한천": "agar", "한천": "agar", "엽록소": "chlorophyll|chlorophyllin", "망간": "manganese sulfate|manganese gluconate", "몰리브덴": "sodium molybdate|molybdenum", "유단백가수분해물": "hydrolysed milk protein|hydrolyzed milk protein", "굴": "oyster", "헤마토코쿠스": "astaxanthin", "대두식이섬유": "soy fiber|soybean fiber", "옥수수겨": "corn bran" };
 
const ABLA = { "센나":"Senna alexandrina","센나엽":"Senna alexandrina","센나잎":"Senna alexandrina","카스카라":"Rhamnus purshiana","카스카라사그라다":"Rhamnus purshiana","프랑굴라":"Rhamnus frangula","아쉬와간다":"Withania somnifera","아쉬아간다":"Withania somnifera","밀크씨슬":"Silybum marianum","달맞이꽃종자유":"Oenothera biennis","달맞이꽃":"Oenothera biennis","보라지오일":"Borago officinalis","보라지":"Borago officinalis","통캇알리":"Eurycoma longifolia","무이라푸아마":"Ptychopetalum olacoides","새싹보리":"Hordeum vulgare","그린커피":"Coffea arabica|Coffea canephora","그린커피빈":"Coffea arabica|Coffea canephora","핑거루트":"Boesenbergia rotunda","천심련":"Andrographis paniculata","사프란":"Crocus sativus","블랙커민":"Nigella sativa","가자":"Terminalia chebula","타히보":"Handroanthus impetiginosus|Tabebuia impetiginosa","살라시아레티큘라타":"Salacia reticulata","아프리카망고":"Irvingia gabonensis","와일드망고":"Irvingia gabonensis","보이차":"Camellia sinensis","솔잎":"Pinus densiflora","녹용":"Cervus nippon|Cervus elaphus|Cervus canadensis","녹각":"Cervus nippon|Cervus elaphus|Cervus canadensis", "쏘팔메토": "Serenoa repens", "가르시니아": "Garcinia gummi-gutta|Garcinia cambogia", "바나바": "Lagerstroemia speciosa", "헤마토코쿠스": "Haematococcus pluvialis", "홍경천": "Rhodiola rosea|Rhodiola sachalinensis", "상황버섯": "Phellinus linteus", "콜레우스": "Coleus forskohlii|Coleus barbatus|Plectranthus barbatus", "차전자": "Plantago ovata|Plantago afra|Plantago psyllium", "호로파": "Trigonella foenum-graecum", "목이버섯": "Auricularia auricula", "보리식이섬유": "Hordeum vulgare", "옥수수겨": "Zea mays", "굴": "Crassostrea gigas|Ostrea gigas", "보스웰리아": "Boswellia serrata", "시서스": "Cissus quadrangularis", "마카": "Lepidium meyenii", "크랜베리": "Vaccinium macrocarpon", "피크노제놀": "Pinus pinaster", "프랑스해안송": "Pinus pinaster", "패션플라워": "Passiflora incarnata", "크릴": "Euphausia superba", "엘더베리": "Sambucus nigra", "에키네시아": "Echinacea purpurea|Echinacea angustifolia", "히비스커스": "Hibiscus sabdariffa", "세인트존스워트": "Hypericum perforatum", "아슈와간다": "Withania somnifera", "발레리안": "Valeriana officinalis", "레몬밤": "Melissa officinalis", "블랙코호시": "Cimicifuga racemosa|Actaea racemosa", "모링가": "Moringa oleifera", "아티초크": "Cynara scolymus|Cynara cardunculus", "동충하초": "Cordyceps sinensis|Cordyceps militaris" };
let ABK1 = null; const abKey = (O, ks, L) => { for (const k of ks) if (O.has(k)) return O.get(k); let b = ""; for (const k of ks) for (const x of O.keys()) if (x.length >= L && k.startsWith(x) && x.length > b.length) b = x; return b ? O.get(b) : ""; };
let ABP = null; const ABW = s => " " + String(s).toLowerCase().replace(/β/g, "beta").replace(/α/g, "alpha").replace(/γ/g, "gamma").replace(/johimb/g, "yohimb").replace(/[^a-z0-9]+/g, " ").trim() + " ";
const loadAbroad = () => ABP || (ABP = loadScript(DBU("해외.js")).then(() => { const D = window.ABR; const w = (L, f) => L.map(r => [ABW(f(r)), r]); D.W = { us: w(D.us, r => r[1]), gras: w(D.gras, r => r[1]), med: w(D.med, r => r[1]), add: w(D.add, r => r[0]), bad: w(D.bad, r => r[0] + " | " + r[1]), nov: w(D.nov, r => r[0]), ca: D.ca ? w(D.ca.ing, r => r[0]) : [], eu: (D.eu || []).map(r => [ABW(r[0] + " " + r[1]), new Set([r[0], ...r[2], ...(r[0] === "Curcuminoids" ? ["curcumin"] : [])].map(ABW)), r]), tw: (D.tw || []).map(r => [ABW(r[4]), new Set(r[3].split(/[,;/、；]/).map(ABW)), r]), cna: w(D.cna, r => r[1]) }; return D; }).catch(e => { ABP = null; throw e; }));
 
function abTerms(q, A) {
   
  const rows0 = [...new Set(Object.values(A.L).flat())], kn = new Set([q, A.base || "", stemOf(q)].map(norm).filter(Boolean)), ex = rows0.filter(r => kn.has(norm(r.name)) || String(dash(r.aliases)).split(/[,;/]/).some(x => /[가-힣]/.test(x) && kn.has(norm(x)))), rows = ex.length ? ex : rows0, use = rows.length > 15 ? rows.slice(0, 15) : rows, lat = new Set(), en = new Set(), ko = new Set([q, A.base || "", ...use.map(r => r.name)].map(norm).filter(Boolean));
  const NOTSP = /^(spp?|var|subsp|ssp|sect|and|the|for|from|with|extract|oil|et|ex|cv|hybrid)$/;
  for (const r of use) for (const m of String(dash(r.latin)).matchAll(/\b([A-Z][a-z]{2,})\s+(?:[x×]\s*)?([a-z][a-z-]{2,})/g)) if (!NOTSP.test(m[2])) lat.add(ABW(m[1] + " " + m[2]));
  const add = s => { const w = ABW(s); if (w.trim().length >= 3) en.add(w); };
  if (!ABK1) ABK1 = [ABEN, ABLA].map(o => new Map(Object.entries(o).map(([k, v]) => [norm(k), v])));
  const ks = [q, A.base || "", stemOf(q)].map(norm).filter(Boolean); { const e = abKey(ABK1[0], ks, 3), l = abKey(ABK1[1], ks, 2); if (e) e.split("|").forEach(add); if (l) l.split("|").forEach(x => lat.add(ABW(x))); }
  for (const n of [q, A.base || "", stemOf(q)]) { const k = norm(n); for (const e in EN2KO) if (norm(EN2KO[e]) === k) add(e); }
  if (!/[가-힣]/.test(q)) add(q);
   
  for (const r of use) if (!lat.size || ko.size <= 4) for (const t of String(dash(r.aliases)).split(/[,;/]/)) { const s = t.trim(); if (/^[A-Za-z][A-Za-z' -]{3,}$/.test(s)) add(s); }
  for (const x of A.add.slice(0, 6)) for (const m of String(x.n).matchAll(/[A-Za-z][A-Za-z0-9' -]{3,}/g)) add(m[0]);
  return { lat: [...lat], en: [...en], ko };
}
const ABAU = [[/homoeopathic/i, "동종요법 제품에만"], [/only for use in topical|topical (medicines|use|route)[^.]*only|limited to topical (medicines|routes?)/i, "바르는 제품에만"], [/only (for use )?as (a |an )?(flavour|flavor)|in combination with other permitted ingredients as a flavour/i, "향료로만"], [/in combination with other permitted ingredients as a fragrance/i, "향(착향)으로만"], [/only (for use )?as a colour/i, "부원료일 때는 색소로만"], [/pregnan/i, "임신 관련 조건 있음"], [/children|years of age/i, "어린이·나이 관련 조건 있음"], [/warning statement/i, "경고 문구 표시 필요"]];
const abAu = c => { const t = ABAU.filter(x => x[0].test(c)).map(x => x[1]); if (/maximum (recommended )?daily dose|concentration|no more than|must not (exceed|contain)/i.test(c)) t.unshift("함량·하루 섭취량 제한 있음"); return t; };
function abMatch(D, t) {
  const f = k => { const by = D.W[k].filter(([w]) => t.lat.some(l => w.includes(l))), e = D.W[k].filter(([w]) => t.en.some(l => (w.includes(l) || w.includes(l.trimEnd() + "s ")) && !(l === " oyster " && /mushroom|pleurotus/.test(w)))); return [...new Set([...by, ...e])].sort((a, b) => a[0].length - b[0].length).map(x => x[1]); };
  const lat1 = s => ABW(s), cn = D.cn.filter(r => r[2].some(l => t.lat.includes(lat1(l))) || r[3].some(k => t.ko.has(norm(k))) || r[4].some(e => t.en.includes(ABW(e))));
  const bad = D.W.bad.filter(([, r]) => { const s = ABW(r[0]); return t.lat.some(l => l === s || s.startsWith(l) || (/ spp? $/.test(s) && l.startsWith(s.replace(/ spp? $/, " ")))); }).map(x => x[1]);
  const eu = D.W.eu.filter(([w, n, r]) => t.lat.some(l => w.includes(l)) || (t.en.some(e => n.has(e)) && !(t.lat.length && /^[A-Z][a-z]+ [a-z-]{3,}/.test(r[0]) && !/extract|oil|powder|juice|tea|seed|acid|leaf|root|fruit|protein/i.test(r[0])))).map(x => x[2]);
  const twn = D.W.tw.filter(([w, n, r]) => t.lat.some(l => w.includes(l) || w.includes(" " + l.trim().split(" ")[0] + " spp ")) || (!t.lat.length || !w.trim()) && (t.en.some(e => n.has(e)) || !w.trim() && t.en.some(e => ABW(r[3]).includes(e)))).map(x => x[2]);
  return { eu, twn, us: f("us"), gras: f("gras"), med: f("med"), add: f("add"), nov: f("nov"), cna: f("cna"), bad, cn };
}
 
const ABNK = [["B12", "비타민 B12", /비타민b12|코발라민|cobalamin|vitaminb12/], ["B6", "비타민 B6", /비타민b6|피리독|pyridox|vitaminb6/], ["B1", "비타민 B1", /비타민b1(?!\d)|티아민|thiamin|vitaminb1(?!\d)/], ["B2", "비타민 B2", /비타민b2|리보플라빈|riboflavin|vitaminb2/], ["B5", "판토텐산", /판토텐|pantothen/], ["NAM", "니코틴산아미드", /니코틴산아미드|니코틴아미드$|나이아신아마이드|nicotinamide$|niacinamide/], ["NA", "니코틴산(나이아신)", /니코틴산$|^나이아신$|nicotinicacid|^niacin$/], ["FA", "엽산", /엽산|folicacid|folate/], ["BI", "비오틴", /비오틴|biotin/], ["C", "비타민 C", /비타민c|아스코르[빈브]|ascorb|vitaminc/], ["D", "비타민 D", /비타민d|칼시페롤|calciferol|vitamind/], ["E", "비타민 E", /비타민e|토코페[롤릴]|tocopher|vitamine/], ["K", "비타민 K", /비타민k|메나퀴논|vitamink/], ["BC", "베타카로틴", /베타카로[틴텐]|betacarotene/], ["A", "비타민 A", /비타민a|레티[놀닐]|retin[oy]l|vitamina$/],
  ["Zn", "아연", /아연|zinc/], ["Fe", "철", /^철$|철분|헴철|제[일이]철|피로인산철|구연산철|푸마르산|iron|ferr(ous|ic)/], ["Ca", "칼슘", /칼슘$|^calcium/], ["Mg", "마그네슘", /마그네슘$|^magnesium/], ["Cu", "구리", /구리|황산동|copper/], ["Mn", "망간", /망간|manganese/], ["Se", "셀레늄", /셀레늄|셀렌|selen/], ["Cr", "크롬", /크롬|chromium/], ["Mo", "몰리브덴", /몰리브덴|molybd/], ["P", "인", /^인$|phosphorus/], ["I", "요오드", /요오드|아이오딘|iod/], ["Ka", "칼륨", /칼륨$|^potassium/], ["Bo", "붕소", /붕소|boron/],
  ["GLN", "글루타민", /글루타민$|^lglutamine|^glutamine/], ["GSH", "글루타티온", /글루타티온|glutathione/], ["INO", "이노시톨", /이노시톨|inositol/], ["CAR", "카르니틴", /카르니틴|carnitine/], ["Q10", "코엔자임Q10", /코엔자임q10|coq10|coenzymeq10|유비퀴논/], ["CHO", "콜린", /^콜린|^choline/], ["ARG", "아르기닌", /아르기닌|arginine/], ["LEU", "류신", /^l?류신|^l?로이신|^l?leucine/], ["LYS", "라이신", /^l?라이신|^l?lysine/], ["CYS", "시스테인", /^l?시스테인|^l?cysteine/], ["TAU", "타우린", /타우린|taurine/], ["TYR", "티로신", /티로신|tyrosine/], ["CTS", "키토산", /키토산|chitosan/], ["GLU", "글루코사민", /글루코사민|glucosamine/]];
ABNK.forEach(x => { x[2] = new RegExp(soften(x[2].source)); });
const abNut = q => { const k = norm(q); return ABNK.filter(x => x[2].test(k) && !(x[0] === "NA" && new RegExp(soften("아미드")).test(k)) && !(x[0] === "A" && /vitaminc|vitamind/.test(k))); };
 
function abMore(q, t) {
  if (t.lat.length || t.en.length) return t; const lat = [...new Set((String(q).match(/\b[A-Z][a-z]{3,}\s+[a-z]{4,}/g) || []).map(ABW))]; if (lat.length) return { ...t, lat };
  if (/복합|혼합|함유/.test(q)) return t; let b = String(q).replace(/[(\[（].*$/, "").replace(/[®™Ⓡ]/g, "").trim(); const b0 = b.replace(/^[LD]-/i, ""); if (b0 !== b) { b = b0; const k = abFix(b, abTerms(b, analyzeMat(b))); if (k.lat.length || k.en.length) return { ...k, ko: new Set([...k.ko, ...t.ko]) }; }
  for (let i = 0; i < 6; i++) { const c = b.replace(/\s*(유산균)?(발효|농축|건조|정제|열처리|가수분해|효소분해|효소처리|주정|열수|저분자|고순도)?\s*(추출물?|농축액?|분말|배양물?|가수분해물|펩타이드|발효물|오일|종자유|정제어유|건조물)$/, "").replace(/^(저분자|발효|액상|열처리|증숙|정제|천연|유기농)\s*/, "").trim(); if (!c || c === b) break; b = c; const k = abFix(b, abTerms(b, analyzeMat(b))); if (k.lat.length || k.en.length) return { ...k, ko: new Set([...k.ko, ...t.ko]), via: b }; }
  return t;
}
 
const ABX = { "에르고티오네인": "ergothioneine|l ergothioneine", "알파gpc": "alpha gpc|alpha glycerylphosphorylcholine|l alpha glycerylphosphorylcholine|glycerophosphocholine|choline alfoscerate", "피롤로퀴놀린퀴논": "pqq|pyrroloquinoline quinone|pyrroloquinoline quinone disodium salt", nac: "nac|n acetyl cysteine|n acetyl l cysteine|acetylcysteine", gaba: "gaba|gamma aminobutyric acid", "가바": "gaba|gamma aminobutyric acid", "감마아미노부티르산": "gaba|gamma aminobutyric acid", cla: "cla|conjugated linoleic acid", nmn: "nmn|nicotinamide mononucleotide|beta nicotinamide mononucleotide", msm: "msm|dimethyl sulfone|methylsulfonylmethane", hmb: "hmb|beta hydroxy beta methylbutyrate|calcium hydroxymethylbutyrate", pqq: "pqq|pyrroloquinoline quinone|pyrroloquinoline quinone disodium salt", egcg: "egcg|epigallocatechin gallate|epigallocatechin 3 gallate", dha: "dha|docosahexaenoic acid", epa: "epa|eicosapentaenoic acid", nad: "nad|nicotinamide adenine dinucleotide", bcaa: "leucine|isoleucine|valine" };
const ABM = { "베르베린": "berberine", "공액리놀레": "conjugated linoleic acid|cla", "아세틸시스테인": "n acetyl cysteine|n acetyl l cysteine|acetylcysteine", "모나콜린": "red yeast rice|monacolin", "로바스타틴": "lovastatin", "멜라토닌": "melatonin", "에페드린": "ephedrine", "시네프린": "synephrine", "칸나비디올": "cannabidiol", "아연": "zinc", "칼슘": "calcium", "마그네슘": "magnesium", "구리": "copper", "망간": "manganese", "몰리브덴": "molybdenum", "붕소": "boron", "요오드": "iodine", "셀레늄": "selenium", "셀렌": "selenium", "크롬": "chromium", "비타민a": "vitamin a", "비타민b1": "vitamin b1", "비타민b2": "vitamin b2", "비타민b6": "vitamin b6", "비타민b12": "vitamin b12", "비타민c": "vitamin c", "비타민d": "vitamin d", "비타민e": "vitamin e", "비타민k": "vitamin k1|vitamin k2", "엽산": "folic acid", "비오틴": "biotin", "판토텐산": "vitamin b5|pantothenic acid" };
const ABSP = { "황련": "coptis chinensis;coptis", "카바": "piper methysticum;kava|kava kava", "카바카바": "piper methysticum;kava|kava kava", "대마씨유": "cannabis sativa;hemp seed oil|hemp seed", "대마종자유": "cannabis sativa;hemp seed oil|hemp seed", "햄프씨드오일": "cannabis sativa;hemp seed oil|hemp seed", "철": ";iron|ferrous|ferric", "철분": ";iron|ferrous|ferric" };
function abFix(q, t) {
  const k = String(q).toLowerCase().replace(/[\s-]/g, ""); if (ABSP[k]) { const [l, e] = ABSP[k].split(";"); return { ...t, lat: l ? [ABW(l)] : [], en: e.split("|").map(ABW), ko: new Set([norm(q)]) }; } const own = ABX[k] || (!/^비타민/.test(k) && ABM[k]); if (own) return { ...t, lat: [], en: [...new Set([...own.split("|").map(ABW), ...(ABX[k] ? [] : (ABEN[k] || "").split("|").filter(Boolean).map(ABW))])] };
  const more = []; for (const n in ABM) if (k === n || (n.length > 2 && !/^비타민/.test(n) && k.includes(n))) more.push(...ABM[n].split("|").map(ABW)); return more.length ? { ...t, en: [...new Set([...t.en, ...more])] } : t;
}
 
 
const ABSPLIT = [["락토바실러스"], ["비피더스"], ["latilactobacillus"], ["밀배유"], ["캡사이신"], ["capsiate"], ["알로에겔"], ["생두", "greencoffee"]].map(g => g.map(norm));
const ABD = new Map(), ABSYN = [["쏘팔메토", "saw palmetto"], ["홍차", "black tea"], ["크릴오일", "krill oil"], ["구기자", "goji berry", "wolfberry"], ["홍경천", "로디올라", "rhodiola", "rhodiola rosea"], ["커큐민", "쿠르쿠민", "curcumin"], ["크레아틴", "크레아틴모노하이드레이트", "크레아틴일수화물", "creatine", "creatine monohydrate"], ["테아닌", "엘테아닌", "l-theanine", "theanine"], ["코엔자임Q10", "코엔자임큐텐", "코큐텐", "코엔자임큐"], ["식물스테롤", "피토스테롤", "phytosterol", "plant sterol"], ["베르베린", "berberine"], ["피쉬콜라겐", "어류콜라겐", "생선콜라겐", "fish collagen"], ["중쇄지방산", "엠씨티", "mct", "medium chain triglycerides"], ["디메틸설폰", "식이유황", "msm"], ["아스타잔틴", "astaxanthin"], ["멜라토닌", "melatonin"], ["레스베라트롤", "resveratrol"], ["퀘르세틴", "케르세틴", "quercetin"], ["글루타치온", "글루타티온", "glutathione"], ["후코이단", "fucoidan"], ["프락토올리고당", "프럭토올리고당", "fructooligosaccharide"]].map(g => g.map(x => { const n = norm(x); if (/ /.test(x)) ABD.set(n, x); if (!DISP.has(n)) DISP.set(n, x); return n; }));
let ABEQ = null;
function abEq(q) {
  if (!ABEQ) { ABEQ = new Map(); for (const g0 of [...SYN, ...ABSYN]) { const parts = [], rest = g0.filter(x => { const s = ABSPLIT.find(p => p.includes(x)); if (s) { if (!parts.includes(s)) parts.push(s); return false; } return true; }); for (const g of [rest, ...parts]) for (const x of g) ABEQ.set(x, [...new Set([...(ABEQ.get(x) || []), ...g])]); } }
  const st = norm(stemOf(q)), g = ABEQ.get(norm(q)) || ABEQ.get(st); if (g) return g.map(x => ABD.get(x) || DISP.get(x) || x);
  return [];
}
const ABTC = new Map();
function abOne(q, A) { const k = String(q); if (ABTC.has(k)) return ABTC.get(k); const t = abMore(q, abFix(q, abTerms(q, A || analyzeMat(q)))); if (ABTC.size > 400) ABTC.clear(); ABTC.set(k, t); return t; }
function abAll(q, A) {
  const eq = abEq(q); let t = abOne(q, A);
  if (!eq.length && !t.lat.length && !t.en.length && /[가-힣]/.test(q)) for (const x of expand(q)) { if (x === norm(q) || !/[가-힣]/.test(x)) continue; const u = abOne(DISP.get(x) || x); if (u.lat.length || u.en.length) return { ...u, ko: new Set([...u.ko, ...t.ko]), via: DISP.get(x) || x, eq: [DISP.get(x) || x] }; }
  if (!eq.length) return { ...t, eq: [] };
  const L = [...eq.map(x => abOne(x)), t]; return { ...t, lat: [...new Set(L.flatMap(x => x.lat))], en: [...new Set(L.flatMap(x => x.en))], ko: new Set(L.flatMap(x => [...x.ko])), eq };
}
function abCalc(q, A, D) {
  const t = abAll(q, A), m = abMatch(D, t), tag = (c, s) => `<span class="tag ${c}">${s}</span>`, a = (u, s) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(s)}</a>`, CFR = r => a("https://www.ecfr.gov/current/title-21/section-" + r, "21 CFR " + r);
  const FD = id => "https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=FoodSubstances&id=" + encodeURIComponent(id), GR = n => "https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=GRASNotices&id=" + n, LG = id => `https://www.legislation.gov.au/${id}/latest/text`;
  const usD = (D.usd || []).filter(r => { const N = [r[0], ...r[1]], sp = N.filter(x => !/extract|liquid|parts/i.test(x)).map(x => x.match(/^([A-Z][a-z]{3,} [a-z]{4,})(?= |$)/)).filter(Boolean).map(x => ABW(x[1])); return N.some((x, i) => { const w = ABW(x); return t.en.includes(w) && (i === 0 || w.trim().length > 3 || w === ABW(q)); }) || t.lat.some(l => sp.includes(l)) || (/^Ephedrine alkaloids$/.test(r[0]) && t.lat.some(l => l.startsWith(" ephedra "))) || (/Concentrated Caffeine/.test(r[0]) && t.en.includes(" caffeine ")); }), usK = r => /^(N-acetyl-L-cysteine|Red yeast rice|Pure and Highly)/i.test(r[0]) ? "amber" : r[2].some(x => x >= 3 && x <= 6) ? "red" : r[2].some(x => x === 2 || x === 7) ? "amber" : "green";
  const usBad = m.us.filter(r => r[4] && (t.en.some(e => /cyclamate|lake/.test(e)) || !/CYCLAMATE|\bLAKE\b/i.test(JSON.stringify(r)))), usOk = m.us.filter(r => !r[4]), reg = usOk.filter(r => r[3]), gok = m.gras.filter(r => r[3] === "ok"), gno = m.gras.filter(r => r[3] === "no");
  const b24 = m.bad.filter(r => r[2] === 24), b23 = m.bad.filter(r => r[2] === 23), act = m.med.filter(r => r[2].includes("A")), cnk = k => m.cn.filter(r => r[0] === k);
  const R = [], U = [...Array(18)].map(() => []), row = (c, use, s, names, spec, src) => U[c].push([use, s]) && R[c].push(`<tr><td>${use}</td><td>${s}</td><td class="sm">${names}</td><td class="sm">${spec || "-"}</td><td class="sm">${src}</td></tr>`); R.push(...[...Array(18)].map(() => []));
  const cap = (L, f, n = 6) => L.slice(0, n).map(f).join("<br>") + (L.length > n ? `<br><span class="dim">외 ${L.length - n}건</span>` : "");
   
  if (usBad.length) row(0, "일반식품", tag("red", "금지 목록에 있음"), cap(usBad, r => a(FD(r[0]), r[1])), "", cap(usBad, r => (r[3].split(" ")[0] ? CFR(r[3].split(" ")[0]) : "FDA")));
  if (reg.length) row(0, "일반식품", tag("green", "규정 있음"), cap(reg, r => a(FD(r[0]), r[1])), [...new Set(reg.slice(0, 6).map(r => esc(r[2].toLowerCase().slice(0, 90) || "-")))].join("<br>"), cap(reg, r => r[3].split(" ").slice(0, 2).map(CFR).join(", ")));
  if (!reg.length && usOk.length) row(0, "일반식품", tag("amber", "이름만 있음"), cap(usOk, r => a(FD(r[0]), r[1])), "목록에 이름은 있지만 연결된 규정이 없어요", "FDA 식품 물질 목록");
  if (gok.length) row(0, "일반식품", tag("green", "GRAS 통지 이의 없음"), cap(gok, r => esc(r[1])), "통지한 회사의 원료와 용도·사용량에만 해당", cap(gok, r => a(GR(r[0]), "GRN " + r[0])));
  if (gno.length) row(0, "일반식품", tag("amber", "GRAS 근거 부족 판정"), cap(gno, r => esc(r[1])), "", cap(gno, r => a(GR(r[0]), "GRN " + r[0])));
  { const st = m.gras.filter(r => r[3] === "stop" || r[3] === "wait"); if (st.length && !gok.length) row(0, "일반식품", tag("gray", "GRAS 결론 없음"), cap(st, r => esc(r[1])), "검토 중이거나 회사 요청으로 검토를 멈춘 통지예요", cap(st, r => a(GR(r[0]), "GRN " + r[0]))); }
  if (!R[0].length) row(0, "일반식품", tag("gray", "목록에 없음"), "-", "", a("https://hfpappexternal.fda.gov/scripts/fdcc/index.cfm?set=FoodSubstances", "FDA 식품 물질 목록"));
  const eph = t.lat.some(l => l.startsWith(" ephedra ")); if (eph) row(0, "보충제(건기식)", tag("red", "금지"), "에페드린류(마황)가 든 보충제", "", CFR("119.1")); else
  { const UD = "https://www.fda.gov/food/dietary-supplements/information-select-dietary-supplement-ingredients-and-other-substances", KD = { 1: "건강강조표시 근거 있음", 2: "안전 주의 안내가 있음", 3: "보충제 원료에 해당하지 않는다고 봄", 4: "보충제에서 제외된다고 봄(의약품 성분 등)", 5: "안전 기준을 못 맞춘다고 봄", 6: "새 원료인데 안전 기준을 못 맞춘다고 봄", 7: "새 원료 통지가 필요한데 통지가 없다고 봄" };
    for (const r of usD) { const k = usK(r); row(0, "보충제(건기식)", tag(k, k === "red" ? "FDA: 보충제에 못 씀" : k === "amber" ? "FDA 주의 원료" : "건강강조표시 있음"), a(UD, r[0]), r[2].map(x => KD[x]).join("<br>") + (/^N-acetyl-L-cysteine$/i.test(r[0]) ? "<br>다만 2022년 8월 지침으로 단속은 미루고 있어요" : /^Red yeast rice$/i.test(r[0]) ? "<br>로바스타틴(모나콜린 K)이 든 홍국이 문제예요" : /Caffeine/.test(r[0]) ? "<br>순수·고농도 카페인을 소비자에게 바로 파는 제품이 문제예요" : ""), a(r[4], "FDA 조치 원문") + ' <span class="dim">(' + esc(r[3]) + ")</span>"); } }
  row(0, "보충제(건기식)", tag("gray", "허용 목록 없음"), "나라에서 정한 허용 목록이 없어요", "1994년 10월 15일 전에 팔리지 않은 새 원료는 대개 FDA에 미리 알려야 해요", a("https://www.fda.gov/food/dietary-supplements/new-dietary-ingredient-ndi-notification-process", "FDA 안내"));
   
  if (b23.length) row(1, "일반식품", tag("red", "금지 식물"), cap(b23, r => esc(r[0])), "", a(LG(D.au.idx[23]), "식품기준 별표 23"));
  if (b24.length) row(1, "일반식품", tag("red", "제한 식물"), cap(b24, r => esc(r[0])), "정해진 예외 말고는 쓸 수 없어요", a(LG(D.au.idx[24]), "식품기준 별표 24"));
  if (m.nov.length) row(1, "일반식품", tag("green", "신소재 식품 허가"), cap(m.nov, r => esc(r[0])), cap(m.nov, r => esc(r[1].slice(0, 200)), 3), a(LG(D.au.idx[25]), "식품기준 별표 25"));
  if (m.add.length) row(1, "일반식품", tag("green", "첨가물"), cap(m.add, r => esc(r[0] + " (" + r[1] + ")")), "식품 종류마다 사용 기준이 달라요", a(LG(D.au.idx[16]), "식품기준 별표 16"));
  if (!R[1].length) row(1, "일반식품", tag("gray", "목록에 없음"), "-", "흔히 먹는 식품은 목록에 따로 없을 수 있어요", a(LG(D.au.idx[25]), "식품기준"));
  if (m.med.length) { const L = act.length ? act : m.med; row(1, "보충제(건기식)", act.length ? tag("green", "주원료로 허용") : m.med.some(r => r[2].includes("E")) ? tag("amber", "부원료로만") : tag("amber", "동종요법만"), cap(L, r => esc(r[1])), L.slice(0, 4).map(r => { const k = abAu(r[3]); return r[3] ? `<details><summary style="cursor:pointer">${esc(r[1])}: ${esc(k.join(", ") || "조건 있음")} <span class="dim">(눌러서 원문)</span></summary><div class="dim" style="font-size:12px;white-space:pre-wrap">${esc(r[3])}${r[3].length >= 700 ? "…" : ""}</div></details>` : `<div>${esc(r[1])}: 따로 정한 조건 없음</div>`; }).join(""), a(LG(D.au.id), "TGA 허용 원료 목록")); }
  else row(1, "보충제(건기식)", tag("gray", "목록에 없음"), "-", "목록에 없는 원료는 신고형(Listed) 보충제에 바로 쓸 수 없어요", a(LG(D.au.id), "TGA 허용 원료 목록"));
   
  const CNU = { f: "https://zwfw.nhc.gov.cn/kzx/zcfg/xspylsp_237/200202/t20020228_1316.html", n: "https://sppt.cfsa.net.cn:8598/xspyl" }, nm = r => esc(r[1]) + (r[3].length || (r[0] === "n" && r[4].length) ? ` <span class="dim">(${esc(r[3][0] || r[4][0])})</span>` : "");
  const F0 = cnk("f"), H0 = cnk("h"), N0 = cnk("n"), B0 = cnk("b"), cnAll = r => !r[7] || (r[7] === 1 && (r[3].some(k => t.ko.has(norm(k))) || r[4].some(e => t.en.includes(ABW(e)))));
  if (F0.length) row(2, "일반식품 · 건기식", tag("green", "가능 (식품 겸 약재)"), cap(F0, nm), F0.map(r => esc(r[5])).filter(Boolean).join("<br>"), [...new Set(F0.map(r => r[6] || CNU.f))].map((u, i) => a(u, F0[i] && F0[i][6] ? "추가 공고 자료" : "2002년 목록")).join("<br>"));
  if (N0.length) row(2, "일반식품", tag(N0.some(cnAll) ? "green" : "amber", N0.some(cnAll) ? "신식품원료" : N0.every(r => r[7] === 2) ? "신식품원료 (균주 확인)" : "신식품원료 (일부 형태만)"), cap(N0, nm), cap(N0, r => (N0.length > 1 ? "<b>" + esc(r[3][0] || r[1]) + "</b>: " : "") + esc(r[5])), cap(N0, r => a(r[6] || CNU.n, (String(r[5]).match(/^\d{4}년 제\d+호/) || ["공고"])[0])) + "<br>" + a(CNU.n, "정부 조회 시스템"));
  if (H0.length) row(2, "건기식", tag("green", "건기식에 가능"), cap(H0, nm), F0.length || N0.length ? "" : "일반식품에는 원칙적으로 못 써요", a(CNU.f, "2002년 목록"));
  if (B0.length) row(2, "건기식", tag("red", "금지"), cap(B0, nm), "", a(CNU.f, "2002년 목록"));
  if (m.cna.length) row(2, "식품첨가물", tag("green", "첨가물"), cap(m.cna, r => a(`https://gb2760.cfsa.net.cn/addtives/faid/${r[4]}.html`, r[0] + " " + r[1])), "식품 종류별 최대 사용량은 이름을 눌러 확인", "GB 2760");
  if (!R[2].length) row(2, "일반식품 · 건기식", tag("gray", "목록에 없음"), "-", "흔히 먹는 식품은 목록에 따로 없을 수 있어요", a(CNU.f, "2002년 목록"));
   
  const E3 = "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02006R1925-20240717", ENF = "https://ec.europa.eu/food/food-feed-portal/screen/novel-food-catalogue/search", has = l => t.lat.some(x => x.startsWith(" " + l)), kos = [...t.ko].join("|");
  const EB = has("ephedra ") ? ["red", "금지", "마황(Ephedra)과 그 추출물", ""] : has("pausinystalia ") ? ["red", "금지", "요힘베 껍질과 그 추출물", ""]
    : has("monascus ") || /홍국/.test(kos) || /홍국/.test(q) ? (new Date().toISOString().slice(0, 10) >= "2026-12-29" ? ["red", "금지", "홍국의 모나콜린", "2026년 12월 29일 전에 합법으로 팔던 제품은 2027년 12월 29일까지 팔 수 있어요"] : ["red", "곧 금지", "홍국의 모나콜린", "지금은 하루 3 mg 미만만 되고, 2026년 12월 29일부터 금지예요. 그 전에 합법으로 팔던 제품은 2027년 12월 29일까지 팔 수 있어요"])
    : has("camellia sinensis") || has("thea sinensis") ? ["amber", "추출물은 제한", "EGCG가 든 녹차추출물", "하루 섭취량에 EGCG 800 mg 미만, 정해진 경고 문구 표시"]
    : has("senna alexandrina") || has("cassia senna") || has("cassia angustifolia") || has("cassia acutifolia") || has("rheum palmatum") || has("rheum officinale") || has("frangula ") || has("rhamnus frangula") || has("rhamnus purshiana") ? ["red", new Date().toISOString().slice(0, 10) >= "2027-01-06" ? "금지" : "곧 금지", "하이드록시안트라센 유도체가 든 센나(잎·열매), 대황(뿌리·뿌리줄기), 프랑굴라·카스카라(껍질) 제제", "2027년 1월 6일부터 금지예요. 그 전에 합법으로 팔던 제품은 2028년 1월 3일까지 팔 수 있어요"]
    : has("aloe ") ? ["amber", "일부 금지", "하이드록시안트라센 유도체가 든 알로에 잎 제제", "알로에에모딘·에모딘·단트론이 든 제제도 금지예요"] : null;
  if (EB) row(3, "일반식품 · 보충제", tag(EB[0], EB[1]), EB[2], EB[3], /홍국/.test(EB[2]) ? a("https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32026R2677", "규정 2026/2677") : /센나/.test(EB[2]) ? a("https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32026R2761", "규정 2026/2761") : a(E3, "규정 1925/2006 부속서 3"));
   
  const eA = (D.euActs || []).filter(x => { const w = ABW(x[0]); return t.lat.some(l => w.includes(l)) || t.en.some(e => e.trim().length > 2 && w.includes(e)); }), eDay = new Date().toISOString().slice(0, 10), eN = eA.find(x => x[4] === "new"), eK = d => d.replace(/^(d+)-0?(d+)-0?(d+)$/, "$1년 $2월 $3일");
  for (const x of eA) row(3, "신소재 식품", x[4] === "new" ? (x[3] && x[3] > eDay ? tag("amber", "곧 허가") : tag("green", "새로 허가됨")) : tag("amber", "조건 바뀜"), esc(x[0]), (x[4] === "new" ? (x[3] ? eK(x[3]) + "부터 허가. " : "허가 시작일은 원문 확인. ") : eK(x[2]) + " 규정으로 사용 조건이 바뀌었어요. ") + (x[5] ? "자료 보호 기간에는 신청 회사만 팔 수 있을 수 있어요. " : "") + "용도와 양은 원문 확인", a("https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:" + x[1], "규정 " + x[1].slice(1, 5) + "/" + +x[1].slice(6)));
  const EUK = { NOT_NOVEL_IN_FOOD: ["일반식품 · 보충제", "green", "신소재 아님"], NOT_NOVEL_IN_FOOD_SUPPLEMENTS: ["보충제(건기식)", "amber", "보충제에서만 신소재 아님"], AUTHORISED_NOVEL_FOOD: ["신소재 식품", "green", "신소재로 허가됨"], NOT_YET_AUTHORISED_NOVEL_FOOD: ["신소재 식품", "red", "허가받아야 함"], SUBJECT_TO_A_CONSULTATION_REQUEST: ["신소재 식품", "gray", "확인 중"] };
  for (const k in EUK) { const L = m.eu.flatMap(r => r[3].filter(x => x[1] === k).map(x => [r[0], x[0]])); if (L.length) row(3, EUK[k][0], tag(EUK[k][1], EUK[k][2]), cap(L, x => esc(x[0]) + (x[1] && !/^whole$/i.test(x[1]) ? ` <span class="dim">(${esc(x[1])})</span>` : "")), { NOT_NOVEL_IN_FOOD: "EU에서 예전부터 먹던 식품이라 신소재 허가는 필요 없어요. 나라별 규정은 따로 확인", NOT_NOVEL_IN_FOOD_SUPPLEMENTS: "보충제가 아닌 다른 식품에 쓰려면 신소재 허가가 필요할 수 있어요", AUTHORISED_NOVEL_FOOD: "허가된 용도·사용량·규격에 맞아야 해요", NOT_YET_AUTHORISED_NOVEL_FOOD: "허가 전에는 EU에서 팔 수 없어요", SUBJECT_TO_A_CONSULTATION_REQUEST: "신소재인지 확인 절차 중" }[k], a(ENF, "EU 신소재 식품 목록")); }
  if (!R[3].length) row(3, "일반식품 · 보충제", tag("gray", "목록에 없음"), "-", "흔히 먹는 식품은 목록에 따로 없을 수 있어요", a(ENF, "EU 신소재 식품 목록"));
  const eL = t.lat.length ? m.eu.filter(r => { const w = ABW(r[0] + " " + r[1]); return t.lat.some(l => w.includes(l)); }) : m.eu, eMain = !t.lat.length || eL.some(r => ABW(r[0] + " " + r[1]).includes(t.lat[0])), eS = new Set(eL.flatMap(r => r[3].map(x => x[1])));
   
  const TWU = "https://data.gov.tw/dataset/8452", tn = r => esc([r[2], r[3], r[4]].filter(Boolean).join(" · ")) + (r[5] ? ` <span class="dim">(${esc(r[5])})</span>` : ""), tG = m.twn.filter(r => r[0]), tB = m.twn.filter(r => !r[0]), tC = [...new Set(tG.map(r => r[6]).filter(Boolean))];
  if (tG.length) row(4, "식품 원료", tag("green", "쓸 수 있음"), cap(tG, tn), tC.length ? "<b>조건 원문</b><br>" + cap(tC, x => esc(x.length > 240 ? x.slice(0, 240) + "…" : x)) : "적힌 조건 없음", a(TWU, "대만 식품원료 자료"));
  if (tB.length) row(4, "식품 원료", tag("red", "아직 못 씀"), cap(tB, tn), "안전성이 확인되기 전에는 식품 원료로 쓸 수 없어요", a(TWU, "대만 식품원료 자료"));
  if (!m.twn.length) row(4, "식품 원료", tag("gray", "목록에 없음"), "-", "참고용 자료라 흔히 먹는 식품은 없을 수 있어요", a(TWU, "대만 식품원료 자료"));
   
  const AS = D.asia || { th: [], thb: [], sg: [], my: [] }, hit = (x, only) => { const w = ABW(x); return t.lat.some(l => w.includes(l) || w.includes(" " + l.trim().split(" ")[0] + " spp ")) || (!t.lat.length || only) && t.en.some(e => w.includes(e)); }, cut2 = x => esc(x.length > 240 ? x.slice(0, 240) + "…" : x);
  const thG = AS.th.filter(r => hit(r[0] + " " + r[1], !r[0])), thB = AS.thb.filter(x => hit(x)), thW = thB.some(x => /whole plant|whole body/i.test(x) && !/except/i.test(x));
  const THL = "https://food.fda.moph.go.th/media.php?id=509717771454652416&name=Advice_positiveList.pdf", THX = "https://exfood.fda.moph.go.th/law/data/announ_moph/P424_E.pdf";
  if (thB.length) row(5, "식품 금지 목록", thW ? tag("red", "금지") : tag("amber", "일부 부위 금지"), cap(thB, cut2, 3), "금지된 부위는 이름 뒤에 적혀 있어요", a(THX, "태국 고시 424호"));
  if (thG.length) row(5, "식품보충제", tag("green", "쓸 수 있음"), cap(thG, r => esc([r[0], r[1]].filter(Boolean).join(" · "))), cap([...new Set(thG.map(r => r[2]).filter(Boolean))], esc) || "부위와 추출 방법은 원문 확인", a(THL, "태국 보충제 원료 안내"));
  if (!thG.length && !thB.length) row(5, "식품보충제", tag("gray", "목록에 없음"), "-", "안내 목록에 없으면 신소재인지 먼저 확인해야 해요", a(THL, "태국 보충제 원료 안내"));
  const two = (i, L, use, src) => { const x = L.filter(r => r[0] === "x"), y = L.filter(r => r[0] === "r"), pt = x.length && x.every(r => /\((?=[^)]*(seed|bark|root|leaf|leaves|fruit|latex|stem|flower|rhizome|kernel))/i.test(r[1])), n = r => cut2(r[1]), c = L2 => cap([...new Set(L2.map(r => r[2]).filter(Boolean))], esc) || "-";
    if (x.length) row(i, use, pt ? tag("amber", "일부 부위 금지") : tag("red", "금지"), cap(x, n), c(x), src); if (y.length) row(i, use, tag("amber", "조건 있음"), cap(y, n), c(y), src);
    if (!L.length) row(i, use, tag("gray", "금지·제한 목록에 없음"), "-", "허용 목록이 아니라 금지·제한 목록이에요. 없다고 해서 허용이라는 뜻은 아니에요", src);
    return x.length ? (t.lat.length > 3 ? ["amber", "일부 종만 금지"] : pt ? ["amber", "일부 부위 금지"] : ["red", "금지"]) : y.length ? ["amber", "조건 있음"] : ["gray", "금지 목록에 없음"]; };
  const sgS = two(6, AS.sg.filter(r => hit(r[1], true)), "건강보조제", a("https://file.go.gov.sg/hsa-chp-prohibited-restricted-ing-guidelines.pdf", "싱가포르 HSA 목록"));
  const myS = two(7, AS.my.filter(r => hit(r[1], true)), "건강보조제", a("https://www.npra.gov.my/index.php/en/component/sppagebuilder/925-drug-registration-guidance-document-drgd.html", "말레이시아 등록 지침"));
  const S = [usBad.length || eph ? ["red", "금지 있음"] : usD.some(r => usK(r) === "red") ? ["red", "보충제에 못 씀(FDA)"] : usD.some(r => usK(r) === "amber") ? ["amber", "FDA 주의 원료"] : reg.length || gok.length ? ["green", "근거 있음"] : usOk.length || gno.length ? ["amber", "확인 필요"] : ["gray", "목록에 없음"],
    b23.length || b24.length ? ["red", "식품 금지·제한"] : act.length || m.nov.length || m.add.length ? ["green", "근거 있음"] : m.med.length ? ["amber", "일부만"] : ["gray", "목록에 없음"],
    B0.length ? ["red", "건기식 금지"] : F0.length || m.cna.length || N0.some(cnAll) ? ["green", "근거 있음"] : N0.length ? ["amber", N0.every(r => r[7] === 2) ? "균주 확인" : "일부 형태만"] : H0.length ? ["amber", "건기식만"] : ["gray", "목록에 없음"],
    EB && EB[0] === "red" ? ["red", EB[1]] : EB ? ["amber", EB[1]] : eN && eN[3] > eDay ? ["amber", "곧 허가"] : eN ? ["green", "새로 허가 · 조건 있음"] : !eL.length && m.eu.length ? ["amber", "성분만 목록에 있음"] : eL.length && !eMain ? ["amber", "비슷한 종만 목록에"] : eS.size > 1 ? ["amber", "종류·부위마다 다름"] : eS.has("NOT_NOVEL_IN_FOOD") ? ["green", "신소재 아님"] : eS.has("AUTHORISED_NOVEL_FOOD") ? ["green", "신소재로 허가됨"] : eS.has("NOT_NOVEL_IN_FOOD_SUPPLEMENTS") ? ["amber", "보충제만"] : eS.has("NOT_YET_AUTHORISED_NOVEL_FOOD") ? ["red", "허가 필요"] : eS.has("SUBJECT_TO_A_CONSULTATION_REQUEST") ? ["gray", "확인 중"] : ["gray", "목록에 없음"],
    tG.length && tB.length ? ["amber", "종류·부위마다 다름"] : tG.length ? (tC.length ? ["green", "가능 · 조건 있음"] : ["green", "쓸 수 있음"]) : tB.length ? (tB.every(x => x[2].includes("化學合成")) ? ["amber", "화학합성품은 못 씀"] : ["red", "아직 못 씀"]) : ["gray", "목록에 없음"],
    thB.length ? (thG.length ? ["amber", "부위마다 다름"] : thW ? ["red", "금지"] : ["amber", "일부 부위 금지"]) : thG.length ? ["green", thG.some(r => r[2]) ? "가능 · 최대량 있음" : "쓸 수 있음"] : ["gray", "목록에 없음"], sgS, myS];
  const C = ["미국", "호주", "중국", "EU", "대만", "태국", "싱가포르", "말레이시아"], at = [D.at.us, D.at.au, D.at.cn, D.at.eu, D.at.tw, AS.at, AS.at, AS.at], old = abOldK(q, A);
   
  const abNK = [...new Map([q, ...(t.eq || [])].flatMap(abNut).map(x => [x[0], x])).values()];
  const MO = D.more || { jp: [], jc: [], ru: [], id: [], vn: [], max: {} }, L18 = ["일본", "홍콩", "마카오", "인도네시아", "필리핀", "베트남", "캐나다", "영국", "뉴질랜드", "러시아"], ix = n => C.indexOf(n);
  { const T = AS.ats || {}; ["th", "sg", "my"].forEach((k, i) => { if (T[k]) at[5 + i] = T[k]; }); }
  for (const n of L18) { C.push(n); at.push(n === "영국" ? D.at.uk : n === "캐나다" && D.ca ? D.ca.at : (MO.ats || {})[{ "일본": "jp", "러시아": "ru", "인도네시아": "id", "베트남": "vn" }[n]] || MO.at); S.push(["gray", "목록에 없음"]); }
  const kq = [...t.ko].map(x => x.replace(/^l(?=[가-힣])/, "").replace(new RegExp(soften("(추출분말|추출물|분말|농축분말|농축액|농축물)$")), "")), LS = u => a(u[0], u[1]);
  const SRCX = { jp: ["https://www.mhlw.go.jp/hourei/doc/tsuchi/T260807I0020.pdf", "후생노동성 식약구분 목록"], hk: ["https://www.ppbhk.org.hk/eng/doc/guidelines_forms/Guide_on_PRClass_en.pdf", "홍콩 의약품 분류 지침"], id: ["https://standar-otskk.pom.go.id/regulasi/perbpom-no-19-tahun-2026", "BPOM 규정 19/2026"], ph: ["https://www.fda.gov.ph/wp-content/uploads/2025/01/FDA-Circular-No.-2025-001.pdf", "필리핀 FDA 회람 2025-001"], vn: ["https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2021/6/34025/36302-1-2021677-67810-2021-tt-byt.pdf", "베트남 시행규칙 10/2021"], ru: ["https://eec.eaeunion.org/upload/medialibrary/6ad/TR-TS-PishevayaProd.pdf", "ТР ТС 021/2011 부속서 7"], uk: ["https://data.food.gov.uk/regulated-products/id/novel-foods", "영국 신소재 식품 허가 목록"], uk3: ["https://www.legislation.gov.uk/eur/2006/1925/annex/III", "규정 1925/2006 부속서 III"], nz: ["https://www.legislation.govt.nz/regulation/public/1985/0208/latest/whole.html", "뉴질랜드 보충제 규정 제3조"], nz2: ["https://www.legislation.govt.nz/regulation/public/1984/0143/latest/whole.html", "뉴질랜드 의약품 규정 별표 1"], ca: ["https://health-products.canada.ca/lnhpd-bdpsnh/", "캐나다 허가 제품 자료(LNHPD)"], mo: [(NATU("마카오", "list") || "https://www.isaf.gov.mo/"), "마카오 기술지시 01/2003"], th: [NATU("태국", "list") || THL, "태국 고시 448호"], sg: ["https://www.hsa.gov.sg/health-supplements/overview/", "싱가포르 HSA 안내"], my: [NATU("말레이시아", "list") || "https://www.npra.gov.my/", "말레이시아 등록 지침 부록 6"] };
   
  const gen = (x, all) => { const w = ABW(x); return [...t.lat, ...t.lat.flatMap(l => / ganoderma lucidum/.test(l) ? [" ganoderma sichuanense "] : [])].some(l => { const g = l.trim().split(" ")[0]; return w.includes(l) || w.includes(" " + g + " spp ") || w.includes(" " + g + " sp ") || (all && all.test(x) && w.includes(" " + g + " ") && !new RegExp(" " + g + " (?!l )[a-z]{4,} ").test(w)); }); };
  const none = (n, use, txt, src, why) => row(ix(n), use, tag("gray", txt), "-", why, LS(src));
  {   const P = { "全草": "전초", "根": "뿌리", "根茎": "뿌리줄기", "茎": "줄기", "葉": "잎", "花": "꽃", "果実": "열매", "種子": "씨", "樹皮": "나무껍질", "根皮": "뿌리껍질", "果皮": "열매껍질", "塊茎": "덩이줄기", "塊根": "덩이뿌리", "鱗茎": "비늘줄기", "地上部": "땅 위 부분", "葉の液汁": "잎의 즙", "根・葉肉": "뿌리·잎살", "全体": "전체", "全藻": "조류 전체", "子実体": "자실체", "菌糸体": "균사체", "花粉": "꽃가루", "樹脂": "수지", "蕾": "꽃봉오리", "花蕾": "꽃봉오리" }, gl = r => { for (const w of r.split(/\s+/)) { const p = w.split(/[・･]/); if (p.every(z => P[z])) return " (" + p.map(z => P[z]).join("·") + ")"; } return ""; };
    const pl = MO.jp.filter(x => gen(x[2])), ch = MO.jc.filter(x => kq.includes(norm(x[0]))), nm = L => cap(L, x => x.length === 3 ? esc(x[1] + " · " + x[2].replace(/\(Syn\..*?\)|（Syn\..*?）/, "").slice(0, 150)) + `<b>${gl(x[2])}</b>` : esc(x[3]));
    const m0 = [...pl.filter(x => x[0] === "m"), ...ch.filter(x => x[1] === "m")], n0 = [...pl.filter(x => x[0] === "n"), ...ch.filter(x => x[1] === "n")], g4 = pl.some(x => /指定成分/.test(x[2])) || t.lat.some(l => /coleus forskohlii|plectranthus barbatus|actaea racemosa|cimicifuga racemosa|pueraria mirifica|chelidonium majus/.test(l));
    if (m0.length) row(ix("일본"), "식품", tag("red", n0.length ? "적힌 부위는 의약품" : "의약품 원료"), nm(m0), "식품에 쓸 수 없어요. 부위는 원문에 적힌 그대로예요", LS(SRCX.jp)); if (n0.length) row(ix("일본"), "식품", tag("green", "쓸 수 있음"), nm(n0), "효능을 내세우지 않으면 의약품으로 보지 않는 원료", LS(SRCX.jp));
    if (g4) row(ix("일본"), "지정성분", tag("amber", "특별 관리"), "콜레우스 포스콜리·도오우렌·푸에라리아 미리피카·블랙코호시", "건강 피해가 생기면 신고해야 하고, 표시 의무가 있어요", LS(SRCX.jp)); if (!m0.length && !n0.length) none("일본", "식품", "목록에 없음", SRCX.jp, "예시 목록이라 없다고 못 쓰는 것은 아니에요. 지방정부에 식품인지 물어볼 수 있어요");
    S[ix("일본")] = m0.length && n0.length ? ["amber", "부위마다 다름"] : m0.length ? ["red", "의약품 원료"] : n0.length ? (g4 ? ["amber", "지정성분 관리"] : ["green", "쓸 수 있음"]) : ["gray", "목록에 없음"]; }
  {   const G = [["Все виды", "모든 종"], ["все части", "모든 부위"], ["Все части", "모든 부위"], ["Надземная часть", "땅 위 부분"], ["надземная часть", "땅 위 부분"], ["Корневища", "뿌리줄기"], ["корневища", "뿌리줄기"], ["Корни", "뿌리"], ["корни", "뿌리"], ["корень", "뿌리"], ["Корень", "뿌리"], ["Семена", "씨"], ["семена", "씨"], ["Листья", "잎"], ["листья", "잎"], ["Кора", "껍질"], ["кора", "껍질"], ["Плоды", "열매"], ["плоды", "열매"], ["Цветки", "꽃"], ["цветки", "꽃"]], gl = s => { const o = [...new Set(G.filter(g => s.includes(g[0])).map(g => g[1]))]; return esc(s) + (o.length ? ` <b>(${o.join(", ")})</b>` : ""); };
    const M = MO.ru.filter(r => gen(r[1], /Все виды|все виды/) || (/Ginseng/.test(r[1]) && t.lat.some(l => l.startsWith(" panax ")))), x = M.filter(r => r[0] === "x"), y = M.filter(r => r[0] === "s"), part = x.length && x.every(r => !/все\s+части|все растение/i.test(r[1]));
    if (x.length) row(ix("러시아"), "보충제(БАД)", tag(part ? "amber" : "red", part ? "일부 부위 금지" : "금지"), cap(x, r => gl(r[1])), "적힌 부위와 그 가공품은 넣을 수 없어요", LS(SRCX.ru)); if (y.length) row(ix("러시아"), "보충제(БАД)", tag("amber", "단일 원료 제품 불가"), cap(y, r => gl(r[1])), "이 원료 하나만으로 된 제품은 안 돼요", LS(SRCX.ru));
    if (!M.length) none("러시아", "보충제(БАД)", "금지 목록에 없음", SRCX.ru, "식물 금지 목록만 찾아봤어요. 없다고 허용이라는 뜻은 아니에요"); S[ix("러시아")] = x.length ? (part ? ["amber", "일부 부위 금지"] : ["red", "금지"]) : y.length ? ["amber", "단일 원료 불가"] : ["gray", "금지 목록에 없음"]; }
  {   const x = MO.id.filter(r => gen(r)), mel = t.en.some(e => e === " melatonin ") || kq.includes(norm("멜라토닌")), P = [["Seluruh bagian", "모든 부위"], ["Biji", "씨"], ["Akar", "뿌리"], ["akar", "뿌리"], ["Rimpang", "뿌리줄기"], ["Daun", "잎"], ["Kulit", "껍질"], ["Buah", "열매"], ["Bunga", "꽃"], ["Getah", "수액"]], gl = s => { const o = [...new Set(P.filter(p => s.includes(p[0])).map(p => p[1]))]; return esc(s) + (o.length ? ` <b>(${o.join(", ")})</b>` : ""); }, part = x.length && x.every(r => !/Seluruh bagian/.test(r));
    if (x.length) row(ix("인도네시아"), "건강보조제", tag("red", part ? "적힌 부위 금지" : "금지"), cap(x, gl), "부속서 VIII 금지 식물 94종", LS(SRCX.id)); if (mel) row(ix("인도네시아"), "건강보조제", tag("amber", "제한"), "Melatonin", "하루 0.5 mg까지, 단일 성분, 7일까지, 시차 적응용만", LS(SRCX.id));
    if (!x.length && !mel) none("인도네시아", "건강보조제", "금지 목록에 없음", SRCX.id, "식물 금지 목록을 찾아봤어요. 없다고 허용이라는 뜻은 아니에요"); S[ix("인도네시아")] = x.length ? ["red", part ? "적힌 부위 금지" : "금지"] : mel ? ["amber", "하루 0.5 mg 제한"] : ["gray", "금지 목록에 없음"]; }
  {   const x = MO.vn.filter(r => { const w = ABW(r); return t.en.some(e => w.includes(e)); }), eph = t.lat.some(l => l.startsWith(" ephedra ")); if (x.length || eph) row(ix("베트남"), "건강보호식품", tag("red", "금지 물질"), x.length ? cap(x, esc) : "Ephedrine (마황의 성분)", "", LS(SRCX.vn)); else none("베트남", "건강보호식품", "금지 80종에 없음", SRCX.vn, "의약품·마약·독성 물질 목록은 따로 확인해야 해요"); S[ix("베트남")] = x.length || eph ? ["red", "금지 물질"] : ["gray", "금지 80종에 없음"]; }
  {   const N0 = (D.uk || []).filter(r => { const w = ABW(r[0]); return t.lat.some(l => w.includes(l)) || t.en.some(e => w.includes(e) && !(e.trim().length < 5 && !w.startsWith(e))); }), has = l => t.lat.some(x => x.startsWith(" " + l)), b = has("ephedra ") ? "마황" : has("pausinystalia ") ? "요힘베 껍질" : has("piper methysticum") ? "카바" : "";
    const ukx = !abNK.length && N0.some(r => { const w = ABW(r[0]); return !/ and |, /.test(r[0]) && (t.lat.some(l => w.startsWith(l)) || t.en.some(e => w === e || (e.trim().length > 6 && w.startsWith(e)))); });
    if (b) row(ix("영국"), "식품", tag("red", "금지"), b, b === "카바" ? "잉글랜드 규정으로 확인했어요" : "", LS(b === "카바" ? [NATU("영국", "ban", /kava/i) || SRCX.uk3[0], "카바 규정"] : SRCX.uk3)); if (N0.length) row(ix("영국"), "신소재 식품", tag(ukx ? "green" : "amber", ukx ? "허가됨" : "일부 형태만 허가"), cap(N0, r => esc(r[0]) + (r[2] ? ' <span class="dim">(신청 회사만 쓰는 기간이 있음)</span>' : "")), cap([...new Set(N0.flatMap(r => r[1]))], esc, 5) || "용도와 최대량은 원문 확인", LS(SRCX.uk));
    if (!b && !N0.length) none("영국", "신소재 식품", "신소재 목록에 없음", SRCX.uk, "예전부터 먹던 식품은 이 목록에 없어요. 신소재인지 먼저 확인해야 해요"); S[ix("영국")] = b ? ["red", "금지"] : N0.length ? (ukx ? ["green", "신소재로 허가됨"] : ["amber", "일부 형태만 허가"]) : ["gray", "신소재 목록에 없음"]; }
  {   const M = D.ca ? D.W.ca.filter(([w]) => t.lat.some(l => w.startsWith(l)) || t.en.some(e => w === e || w.startsWith(e) && e.trim().length > 6)).map(x => x[1]).sort((x, y) => y[1] - x[1] || y[2] - x[2]) : [], n = M.length ? M[0][1] : 0;
    if (M.length) row(ix("캐나다"), "천연건강제품", n ? tag("green", "허가 제품에 쓰임") : tag("amber", M.some(r => r[2]) ? "지금 허가된 제품 없음" : "동종요법 제품만"), cap(M, r => esc(r[0]) + ` <span class="dim">(${[r[1] ? `${D.ca.v ? "지금 허가된" : "허가된 적 있는"} 제품 ${r[1].toLocaleString()}개` : "", r[2] ? `허가 끝난 제품 ${r[2].toLocaleString()}개` : "", r[3] ? `동종요법 ${r[3].toLocaleString()}개` : ""].filter(Boolean).join(" · ")})</span>`), "쓸 수 있는 양과 조건은 정부 원료 자료(NHPID)에서 따로 확인해야 해요", LS(SRCX.ca)); else none("캐나다", "천연건강제품", D.ca ? "허가 제품 못 찾음" : "정부 사이트에서 확인", SRCX.ca, (D.ca ? "이름이 달라서 못 찾았을 수 있어요. " : "") + " 정부 원료 자료(NHPID)에서 확인해 주세요"); S[ix("캐나다")] = M.length ? n ? ["green", "허가 제품 있음"] : ["amber", M.some(r => r[2]) ? "지금 허가 제품 없음" : "동종요법만"] : ["gray", D.ca ? "허가 제품 못 찾음" : "정부 사이트에서 확인"]; }
  {   const OK = "cartilage|alanine|arginine|citrulline|cysteine|cystine|glycine|histidine|isoleucine|leucine|lysine|phenylalanine|serine|tyrosine|bee pollen|diosmin|hesperidin|quercetin|rutin|biotin|caffeine|lecithin|lutein|calcium|copper|iodine|iron|magnesium|zinc|phytosterols|phytosterol|plant sterol|kelp|squalene|wheat germ oil|whey protein|zeaxanthin|bilberry|blueberry|cranberry|echinacea|garcinia cambogia|psyllium|psyllium husk|rose hips|rose hip|saw palmetto|bifidobacterium|lactobacillus".split("|").map(ABW), ok = t.en.filter(e => OK.includes(e)), bad = t.lat.some(l => /^ (ephedra|atropa|pausinystalia|rhamnus purshiana|frangula purshiana|senna|cassia angustifolia|cassia acutifolia) ?/.test(l));
    if (bad) row(ix("홍콩"), "식품·건강제품", tag("red", "의약품으로 볼 수 있음"), "지침에서 예외로 든 원료(벨라도나·카스카라·마황·요힘베)나 센노사이드 원료", "의약품이면 등록해야 팔 수 있어요", LS(SRCX.hk)); else if (ok.length) row(ix("홍콩"), "식품·건강제품", tag("green", "보통 의약품 아님"), cap(ok, e => esc(e.trim())), "지침 부록 2의 예시예요. 양, 표시, 형태에 따라 달라질 수 있어요", LS(SRCX.hk)); else none("홍콩", "식품·건강제품", "예시에 없음", SRCX.hk, "제품마다 식품인지 의약품인지 판단해요"); S[ix("홍콩")] = bad ? ["red", "의약품일 수 있음"] : ok.length ? ["green", "보통 의약품 아님"] : ["gray", "제품마다 판단"]; }
  {   const L = t.lat.find(l => /^ (ephedra|aristolochia|pausinystalia|digitalis (lanata|purpurea)|rauwolfia (serpentina|vomitoria)|atropa belladonna|datura|hyoscyamus niger|aconitum|veratrum|strychnos|convallaria|lobelia inflata|gelsemium|croton tiglium|conium maculatum|areca catechu) /.test(l)), E = t.en.find(e => /^ (yohimbine|ephedrine|lovastatin|dhea|prasterone|levodopa|vincamine|galantamine|colchicine|arecoline) $/.test(e)), mel = t.en.includes(" melatonin ") || kq.includes(norm("멜라토닌")), trp = t.en.some(e => /^ (l )?tryptophan $/.test(e)), x = L || E;
    if (x) row(ix("뉴질랜드"), "보충제", tag("red", "의약품 성분"), "<i>" + esc(x.trim()) + "</i>", "의약품 규정 별표 1에 원료나 그 성분이 있어요. 예외 조건은 원문 확인", LS(SRCX.nz2)); else if (mel) row(ix("뉴질랜드"), "보충제", tag("red", "의약품 성분"), "Melatonin", "적은 양은 예외가 있지만 의약품으로 팔 때의 조건이에요", LS(SRCX.nz2)); else if (trp) row(ix("뉴질랜드"), "보충제", tag("amber", "하루 100 mg 넘으면 의약품"), "Tryptophan", "의약품 규정 별표 1", LS(SRCX.nz2));
    S[ix("뉴질랜드")] = x || mel ? ["red", "의약품 성분"] : trp ? ["amber", "양에 따라 의약품"] : ["gray", "목록으로 확인 못 함"]; }
  S[ix("마카오")] = ["gray", "제품마다 판단"]; S[ix("필리핀")] = ["gray", "등록 때 심사"];
  {   const K = abNK, SX = { "태국": "th", "싱가포르": "sg", "말레이시아": "my", "필리핀": "ph", "인도네시아": "id", "뉴질랜드": "nz", "마카오": "mo" };
    for (const n in SX) { const m = MO.max[n] || {}, L = K.filter(k => m[k[0]]), i = ix(n); if (!L.length) continue; const mo = n === "마카오", sh = m[L[0][0]].replace(/\s*[(·].*$/, "").replace(/^엽산.*/, "200 µg"); if (S[i][0] === "gray" || n === "태국" && S[i][0] === "green") { if (/\S/.test(R[i].join("")) && S[i][0] === "gray") { R[i].length = 0; U[i].length = 0; } S[i] = mo ? ["amber", sh === "양과 관계없이" ? "의약품" : sh + "부터 의약품"] : ["green", "하루 " + sh + "까지"]; }
      row(i, mo ? "먹는 제품" : "보충제", tag(mo ? "amber" : "green", mo ? "의약품 기준" : "하루 최대량"), L.map(k => esc(k[1])).join("<br>"), L.map(k => `<b>${esc(m[k[0]])}</b>` + (mo && !/양과/.test(m[k[0]]) ? " 이상이면 의약품" : "")).join("<br>"), LS(SRCX[SX[n]])); } }
  {   const FU = MO.fzu || "https://www.foodstandards.gov.au/business/novel/novelrecs", F = (MO.fz || []).filter(r => { if (/supplement drink|see ‘/i.test(r[0])) return false; const w = ABW(r[0]); if (/^deer (horn|velvet)/i.test(r[0]) && (t.ko.has("녹용") || t.lat.some(l => l.startsWith(" cervus ")))) return true; return t.lat.some(l => w.includes(l)) || t.en.some(e => e.trim().length > 4 && (w.startsWith(e) || ABW("l " + e).trim() === w.trim() || (r[0].match(/\((?:also known as |from )?([^)]+)/g) || []).some(x => ABW(x.replace(/^\((also known as |from )?/, "")).startsWith(e)))); });
    if (F.length) for (const n of ["호주", "뉴질랜드"]) { const i = ix(n), k = F.some(r => r[1] === "n"), o = F.some(r => r[1] === "o"), T0 = k && o ? "형태마다 다름" : k ? "신소재로 봄" : o ? "신소재 아님으로 봄" : "원문 확인";
      for (let z = R[i].length - 1; z >= 0; z--) if (/일반식품/.test(R[i][z]) && /목록에 없음/.test(R[i][z])) { R[i].splice(z, 1); U[i].splice(z, 1); }
      row(i, "일반식품", tag(k || !o ? "amber" : "green", T0), cap(F, r => "<b>" + ({ n: "신소재", o: "신소재 아님", c: "원문 확인" })[r[1]] + "</b> " + esc(r[0])), (k ? "신소재로 본 것은 허가 전에는 일반식품에 못 써요. 그 뒤 허가됐을 수도 있어요. " : "") + "적힌 형태와 양에만 해당하는 참고 의견이에요", a(FU, "판단 기록 원문"));
      if (S[i][0] === "gray") S[i] = ["amber", k && o ? "형태마다 다름" : k ? "일반식품은 신소재" : "형태·양 확인"]; } }
  for (const [n, use, why, src] of [["필리핀", "보충제", "허용·금지 원료 목록을 찾지 못했어요. 제품 등록 때 심사해요", SRCX.ph], ["마카오", "먹는 제품", "허용 원료 목록을 찾지 못했어요. 분류 신청으로 확인해요", SRCX.mo], ["뉴질랜드", "보충제", "허용 원료 목록을 찾지 못했어요. 의약품 성분인지는 따로 확인해야 해요", SRCX.nz]]) if (!R[ix(n)].length) none(n, use, "목록으로 확인 못 함", src, why);
   
  if (S.filter(x => x[0] === "red").length >= 3) S.forEach((x, i) => { if (x[0] === "gray") S[i] = ["gray", "의약품인지 확인"]; });
  {   const k = C.indexOf("캐나다"); if (S[k][0] === "green" && S.some((x, i) => i !== k && x[0] === "red")) S[k] = ["amber", "허가 제품 있음 · 조건 확인"]; }
  if (!t.lat.length && !t.en.length) S.forEach((x, i) => { if (x[0] === "gray") S[i] = ["gray", "확인 못 함"]; });
  return { S, R, U, C, at, old, eq: t.eq || [], blind: !t.lat.length && !t.en.length };
}
const abNote = c => ({ "호주": "일반식품의 비타민·미네랄 첨가 기준은 들어 있지 않아요.", "중국": "신식품원료는 정부 조회 시스템에서 매일 받아요. 비타민·미네랄 강화 기준은 들어 있지 않아요.", "EU": "참고용 목록이에요. 보충제 신고와 식물 원료 기준은 회원국마다 달라요.", "대만": "참고용 자료예요.", "캐나다": "허가 제품에 쓰인 이름을 센 것이고, 허용 목록이 아니에요.", "베트남": "이름이 다르면 못 찾을 수 있어요.", "뉴질랜드": "일반식품은 호주와 함께 쓰는 새 원료 판단 기록에서 매일 받아요. 보충제 허용 목록은 없어요." }[c] || "");
const ABAUTO = { "미국": "매일", "호주": "매일", "중국": "매일", "EU": "매일", "대만": "매일", "영국": "매일", "일본": "매일", "러시아": "매일", "인도네시아": "매일", "베트남": "매일", "태국": "매일", "싱가포르": "매일", "말레이시아": "매일", "캐나다": "매일" };
 
const natTt = t => { let x = t.replace(/\s+/g, " ").replace(/^(\d{1,2} [A-Z][a-z]+ 20\d\d\s+)+/, "").replace(/^Commission (?:Implementing |Delegated )?Regulation (\(EU\) [\d/]+) of \d+ \w+ \d+ /, "$1 ").replace(/ of the European Parliament and of the Council/g, "").replace(/authorising the placing on the market of (.+?) as a novel food.*/, "$1 신소재 허가"); return x.length > 110 ? x.slice(0, 110) + "…" : x; };
 
const natNew = (L, n) => { const lim = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), X = (L.NEW || {})[n]; return X ? X.L.filter(x => x[2] >= lim && !(L.done || []).includes(x[1])) : []; };
const natNews = (L, n) => { const X = (L.NEW || {})[n]; if (!X) return ""; const T = (L.RL || {})[n] || [], bad = T.find(x => x.err);
  return `<section class="natr2"><h5>최근 나온 법규</h5><div>${X.L.length ? `<ul class="newl">${X.L.slice(0, 8).map(x => `<li><span class="dim">${esc(x[2])}${x[3] ? "" : " 발견"}</span> <a href="${esc(x[1])}" data-law="${esc(x[1])}" title="${esc(x[0])}">${esc(natTt(x[0]))}</a>${(L.done || []).includes(x[1]) ? ' <span class="tag green">읽고 확인함</span>' : natNew(L, n).includes(x) ? ' <span class="tag red">새로 나옴 · 확인 필요</span>' : ""}</li>`).join("")}</ul>` : '<div class="dim">최근 120일 안에 찾은 새 법규가 없어요</div>'}<div class="knote">${X.at ? `정부 공지 페이지 ${X.all}곳을 매일 봐요. 마지막 확인 ${esc(X.at)}` : "정부 공지 페이지를 아직 확인하지 못했어요"}${X.ok < X.all ? ` (${X.all - X.ok}곳은 못 엶)` : ""}. 제목은 원문 그대로예요. <a href="${esc(X.see)}" data-law="${esc(X.see)}">공지 페이지 열기</a>${bad ? `<br><b>원료 목록을 새로 뽑지 못해 전에 것을 써요: ${esc(bad.err)}</b>` : ""}</div></div></section>`; };
 
async function abroadBox(q, A, at) {
  const el = at || $("#sx-abroad"); if (!el) return; const line = x => `<button class="sum1" data-go="nat" data-q="${esc(q)}"><b>나라별 기준</b>${x}<span class="go1">18개국 보기 ${ic("arrow-right")}</span></button>`;
  el.innerHTML = line('<span class="dim">확인 중…</span>');
  let D; try { D = await loadAbroad(); } catch (_) { if (el.isConnected) el.innerHTML = line('<span class="dim">자료를 불러오지 못했어요</span>'); return; }
  if (!el.isConnected) return; const r = abCalc(q, A, D), pick = c => r.C.filter((_, i) => r.S[i][0] === c);
  el.innerHTML = line([["red", "금지·불가"], ["amber", "조건 있음"], ["green", "가능"]].map(([c, t]) => { const L = pick(c); return L.length ? `<span class="c1"><span class="tag ${c}">${t} ${L.length}</span> ${L.slice(0, 4).join(", ")}${L.length > 4 ? " 외" : ""}</span>` : ""; }).join("") || '<span class="dim">목록에서 찾은 나라가 없어요</span>');
}
const NAT = {"at":"2026년 12월 23일","c":[{"n":"중국","s":["등록 또는 비안(신고)","원료 목록 있음","제품 등록으로 심사"],"name":["보건식품(保健食品). 식품안전법의 특수식품이에요","https://www.lintan.gov.cn/info/2296/37825.htm"],"pre":["제품마다 등록이나 비안(신고)이 필요해요. 처음 수입하는 제품은 등록이고, 비타민·미네랄 보충제는 비안이에요","https://www.lintan.gov.cn/info/2296/37825.htm"],"list":["보건식품 원료목록이 있어요. 영양소, 코엔자임Q10, 어유, 스피루리나, 멜라토닌, 인삼, 영지 등이고 사용량과 기능도 정해져 있어요. 목록에 없는 원료는 제품 등록으로 심사받아요",["https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/tssps/art/2023/art_dedd4b97c0cd4d6298203a559c56d3e9.html","https://www.samr.gov.cn/tssps/zcwj/art/2023/art_f22954c667fc400abddd0b7ece6155a6.html","https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/tssps/art/2023/art_3d6d45a948bb41aaa65ee9a453a1c622.html"]],"new":["보건식품은 제품 등록 때 심사해요. 일반식품에 쓸 새 원료는 신식품원료 안전성 심사를 따로 받아요",["https://www.lintan.gov.cn/info/2296/37825.htm","https://www.gov.cn/zhengce/2013-05/31/content_5713799.htm"]],"ban":["2002년에 나온 보건식품 금지 원료 목록이 있어요. 지금도 그대로 쓰이는지는 확인하지 못했어요","https://zwfw.nhc.gov.cn/kzx/zcfg/xspylsp_237/200202/t20020228_1316.html"],"claim":["정해진 기능만 표시할 수 있어요. '약을 대신할 수 없다'는 문구가 꼭 있어야 하고 광고는 미리 심사받아요",["https://www.lintan.gov.cn/info/2296/37825.htm","https://www.samr.gov.cn/xw/zj/art/2023/art_6c57c92cc5384cc29212199d907521ad.html"]],"g":"아시아"},{"n":"일본","s":["표시 종류에 따라 다름","의약품 원료를 구분","식품·의약품 판단 문의"],"name":["기능을 표시하는 식품이 세 가지예요: 특정보건용식품(FOSHU), 기능성표시식품, 영양기능식품","https://www.caa.go.jp/policies/policy/food_labeling/foods_with_nutrient_function_claims/"],"pre":["FOSHU는 제품마다 허가, 기능성표시식품은 팔기 60일 전(휴일 제외)까지 신고, 영양기능식품은 따로 신청하지 않아요",["https://www.caa.go.jp/policies/policy/food_labeling/foods_for_specified_health_uses/","https://www.caa.go.jp/policies/policy/food_labeling/foods_with_function_claims/notice/assets/food_labeling_cms205_251001_41.pdf"]],"list":["보충제 허용 목록은 찾지 못했어요. 대신 의약품으로만 쓰는 원료와, 효능을 내세우지 않으면 의약품으로 보지 않는 원료의 예시 목록이 있어요","https://www.mhlw.go.jp/hourei/doc/tsuchi/T260807I0020.pdf"],"new":["목록에 없는 원료는 지방정부를 거쳐 식품인지 의약품인지 판단을 받을 수 있어요","https://www.mhlw.go.jp/web/t_doc?dataId=00ta7775&dataType=1&pageNo=1"],"ban":["의약품으로만 쓰는 원료는 식품에 쓸 수 없어요. 콜레우스 포스콜리, 블랙코호시, 푸에라리아 미리피카, 도오우렌은 특별히 주의할 성분이에요(금지는 아님)",["https://www.mhlw.go.jp/hourei/doc/tsuchi/T260807I0020.pdf","https://www.mhlw.go.jp/content/10906000/001726259.pdf"]],"claim":["위 세 가지 방법에 맞춰 표시해요. 사실과 크게 다른 건강 효과 표시는 누구도 할 수 없어요","https://laws.e-gov.go.jp/api/1/lawdata/414AC0000000103"],"g":"아시아"},{"n":"대만","s":["기능 표시하면 허가","참고 목록","안전성 평가"],"name":["건강식품(健康食品)은 기능을 표시하는 제품만 쓰는 법정 이름이에요. 나머지는 일반식품이에요","https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0040012"],"pre":["건강식품은 만들거나 수입하기 전에 허가가 필요해요. 수입하는 정제·캡슐은 일반식품이어도 등록해야 한다고 안내해요",["https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0040012","https://www.mohw.gov.tw/cp-3161-26142-1.html"]],"list":["정부의 식품 원료 조회 자료가 있어요. 참고용이라 자료에 없다고 못 쓰는 것은 아니에요","https://data.gov.tw/dataset/8452"],"new":["대만에서 먹은 경험이 충분하지 않은 원료는 안전성 평가를 받아요. 새 기준이 2026년 1월 27일부터 적용돼요","https://www.fda.gov.tw/tc/includes/GetFile.ashx?id=f639051027182990730"],"ban":["정부 자료에 '안전성이 확인되지 않아 아직 쓸 수 없는 원료'가 따로 나와요",["https://data.gov.tw/dataset/8452","https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0040001"]],"claim":["허가받은 건강식품만 기능을 표시할 수 있어요. 의료 효과는 표시할 수 없어요","https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=L0040012"],"g":"아시아"},{"n":"홍콩","s":["식품인지 의약품인지 먼저 구분","허용 목록 못 찾음","별도 절차 못 찾음"],"name":["건기식을 따로 정한 법이 없어요. 원료·표시·형태에 따라 식품, 의약품, 중성약(중국 전통약) 중 하나로 나눠요","https://www.info.gov.hk/gia/general/202610/21/P2026102100260.htm"],"pre":["의약품이나 중성약에 해당하면 팔기 전에 등록해야 해요. 식품 수입·유통업체는 업체 등록이 필요해요. 식품으로 보는 제품에 따로 허가가 필요한지는 확인하지 못했어요",["https://www.info.gov.hk/gia/general/202610/21/P2026102100260.htm","https://www.cfs.gov.hk/english/whatsnew/whatsnew_fstr/FSO_registration.html"]],"list":["허용 원료 목록은 찾지 못했어요. 먹는 비타민은 양이 많으면 의약품으로 봐요. 예: 비타민 A 하루 10,000 IU 이상, 비타민 D 1,000 IU 초과, 니코틴산 200 mg 초과","https://www.ppbhk.org.hk/eng/doc/guidelines_forms/Guide_on_PRClass_en.pdf"],"new":["새 원료만 따로 허가받는 제도는 찾지 못했어요. 파는 식품은 모두 먹기에 안전해야 해요","https://www.cfs.gov.hk/english/whatsnew/whatsnew_fst/whatsnew_fst_Cultured_Meat.html"],"ban":["건기식용 금지 목록은 찾지 못했고, 의약품 성분으로 관리해요. 예: DMAA, 로바스타틴이 하루 약 10 mg 이상인 홍국","https://www.ppbhk.org.hk/eng/doc/guidelines_forms/Guide_on_PRClass_en.pdf"],"claim":["건강 유지·보조 표현은 보통 의약품으로 보지 않아요. 유방 멍울, 비뇨생식기, 내분비 관련 표시는 금지예요. 혈당·혈압·혈중 지질은 정해진 문장만 쓸 수 있어요",["https://www.ppbhk.org.hk/eng/doc/guidelines_forms/Guide_on_PRClass_en.pdf","https://www.drugoffice.gov.hk/eps/do/en/doc/guidelines_forms/umao_Annex_B_Supplementary_Guidelines.pdf"]],"g":"아시아"},{"n":"마카오","s":["분류 신청(의약품인지 확인)","비타민·미네랄 기준량","제품마다 판단"],"name":["건기식이라는 구분을 찾지 못했어요. 약무감독관리국(ISAF)이 의약품인지 아닌지를 분류해요","https://www.gov.mo/en/services/ps-1574/faqs"],"pre":["분류되지 않은 제품은 수입 신청 전에 분류를 먼저 신청하라고 안내해요(무료, 18일(근무일)). 의약품이 아닌 제품의 수입 절차는 확인하지 못했어요","https://www.gov.mo/en/services/ps-1574/faqs"],"list":["허용 원료 목록은 찾지 못했어요. 비타민·미네랄은 하루 양이 기준 이상이면 의약품이에요. 기준이 낮으니 주의하세요. 예: 비타민 D 400 IU, E 50 IU, 비오틴 0.1 mg, 비타민 K는 양과 관계없이","https://www.isaf.gov.mo/wp-content/uploads/2022/12/%E5%90%AB%E7%B6%AD%E7%94%9F%E7%B4%A0%EF%BC%8F%E6%88%96%E7%A4%A6%E7%89%A9%E8%B3%AA%E5%8F%A3%E6%9C%8D%E8%A3%BD%E5%8A%91%E7%9A%84%E5%88%86%E9%A1%9E%E6%A8%99%E6%BA%96.pdf"],"new":["기준표에 없는 성분이 든 영양 제품은 하나씩 따로 판단해요. 새 식품 원료 절차는 확인하지 못했어요","https://www.isaf.gov.mo/wp-content/uploads/2022/12/%E5%90%AB%E7%B6%AD%E7%94%9F%E7%B4%A0%EF%BC%8F%E6%88%96%E7%A4%A6%E7%89%A9%E8%B3%AA%E5%8F%A3%E6%9C%8D%E8%A3%BD%E5%8A%91%E7%9A%84%E5%88%86%E9%A1%9E%E6%A8%99%E6%BA%96.pdf"],"ban":["모든 식품에 금지된 물질 목록이 있어요(말라카이트그린, 멜라민, 붕산 등). 건기식 원료 금지 목록은 찾지 못했어요",["https://bo.dsaj.gov.mo/bo/i/2014/09/regadm06_cn.asp","https://bo.dsaj.gov.mo/bo/i/2016/06/regadm03_cn.asp"]],"claim":["건강 효과를 내세우는 광고는 미리 허가받아야 해요. 병을 치료·예방한다고 표시하면 의약품이 돼요",["https://www.gov.mo/en/services/ps-1573/","https://www.isaf.gov.mo/wp-content/uploads/2022/12/%E5%90%AB%E7%B6%AD%E7%94%9F%E7%B4%A0%EF%BC%8F%E6%88%96%E7%A4%A6%E7%89%A9%E8%B3%AA%E5%8F%A3%E6%9C%8D%E8%A3%BD%E5%8A%91%E7%9A%84%E5%88%86%E9%A1%9E%E6%A8%99%E6%BA%96.pdf"]],"g":"아시아"},{"n":"싱가포르","s":["허가 없음(자율 신고)","금지·제한 목록 있음","안전성 근거 갖추기"],"name":["Health supplement(건강보조제). 캡슐·정제 같은 적은 양의 제품은 HSA, 식품·음료·단백질 제품은 SFA가 맡아요",["https://file.go.gov.sg/hsa-hs-guidelines.pdf","https://file.go.gov.sg/hsa-food-health-product-class-tree.pdf"]],"pre":["수입·제조·판매 전에 HSA 허가를 받지 않아도 돼요. 신고는 자율이에요. 안전과 품질은 파는 회사 책임이에요. 제품 신고가 들어간 새 규정을 준비 중이에요(2026년 12월 9일 의견 수렴 결과 발표). 시행일은 아직 찾지 못했어요",["https://www.hsa.gov.sg/health-supplements/overview/","https://www.hsa.gov.sg/other-regulations/vns/","https://www.hsa.gov.sg/announcements/summary-of-responses-proposed-regulation-complementary-health-products/"]],"list":["꼭 지켜야 하는 허용 목록은 찾지 못했어요. 비타민·미네랄은 하루 최대량이 있어요. 예: 비타민 D 1,000 IU, C 1,000 mg, 아연 15 mg","https://file.go.gov.sg/hsa-hs-guidelines.pdf"],"new":["오래 써 온 경험이 없는 원료는 안전성 근거가 더 필요해요. 일반식품의 신소재는 SFA 허가를 받아야 해요(2025년 11월 28일부터 새 법)",["https://file.go.gov.sg/hsa-chp-ing-guidelines.pdf","https://www.sfa.gov.sg/regulatory-standards-frameworks-guidelines/novel-food-framework/overview-of-pre-market-approval-framework-for-novel-food"]],"ban":["금지·제한 원료 목록이 있어요. 금지: NAC, 카바, 요힘베, 마황 등. 제한: 코엔자임Q10 하루 150 mg까지, 홍국은 로바스타틴 1% 미만","https://file.go.gov.sg/hsa-chp-prohibited-restricted-ing-guidelines.pdf"],"claim":["일반 건강 표시와 기능 표시만 할 수 있고 근거가 있어야 해요. 병을 치료·예방한다는 표시는 안 돼요",["https://file.go.gov.sg/hsa-hs-guidelines.pdf","https://file.go.gov.sg/hsa-chp-claims-list.pdf"]],"g":"아시아"},{"n":"말레이시아","s":["등록(의약품청 NPRA)","비타민·미네랄 최대량","안전성 자료 추가 제출"],"name":["Health supplement(건강보조제). 등록하는 의약품류로 관리하고, 전통·허브 제품은 Natural product로 나눠요","https://www.npra.gov.my/easyarticles/images/users/1153/drgd_appendices/APPENDIX-6-Guideline-on-Registration-of-Health-Supplements.pdf"],"pre":["수입품을 포함해 모두 등록해야 팔 수 있어요. 수입품은 자유판매증명서와 GMP 증명서가 필요해요",["https://www.npra.gov.my/easyarticles/images/users/1153/drgd_appendices/APPENDIX-6-Guideline-on-Registration-of-Health-Supplements.pdf","https://www.npra.gov.my/index.php/en/component/sppagebuilder/925-drug-registration-guidance-document-drgd.html"]],"list":["정해진 허용 목록은 없고, 이미 등록된 성분은 NPRA 누리집에서 찾아봐요. 비타민·미네랄은 하루 최대량이 있어요","https://www.npra.gov.my/easyarticles/images/users/1153/drgd_appendices/APPENDIX-6-Guideline-on-Registration-of-Health-Supplements.pdf"],"new":["새 성분은 외국 허가 현황, 임상·독성 자료 등을 더 내야 해요","https://www.npra.gov.my/easyarticles/images/users/1153/drgd_appendices/APPENDIX-6-Guideline-on-Registration-of-Health-Supplements.pdf"],"ban":["금지 성분 목록이 있어요. 다른 나라에서 흔한 원료도 들어 있으니 주의하세요: CLA, GABA, 베르베린, 바실러스 코아귤란스 등. 글루코사민은 건강보조제로 등록할 수 없고 일반의약품만 돼요",["https://www.npra.gov.my/easyarticles/images/users/1153/drgd_appendices/APPENDIX-18-List-of-Permitted-Prohibited-and-Restricted-Substances.pdf","https://www.npra.gov.my/easyarticles/images/users/1153/drgd_appendices/APPENDIX-6-Guideline-on-Registration-of-Health-Supplements.pdf"]],"claim":["일반, 기능, 질병 위험 감소 표시 세 가지예요. 원료별로 정해진 문구가 있고 치료 표현은 안 돼요","https://www.npra.gov.my/easyarticles/images/users/1153/drgd_appendices/APPENDIX-6-Guideline-on-Registration-of-Health-Supplements.pdf"],"g":"아시아"},{"n":"태국","s":["식품번호 등록","참고 목록·최대량 있음","안전성 평가 후 허가"],"name":["Food supplement(식품보충제). 식품법으로 관리해요","https://food.fda.moph.go.th/media.php?id=509334618084876288&name=No.293-48+Food+Supplement.pdf"],"pre":["팔기 전에 태국 식약청의 식품번호를 받아야 해요. 수입은 태국에 있는 업체가 수입 허가를 받아야 해요","https://en.fda.moph.go.th/entrepreneurs-food/category/how-to-apply-for-permission-on-food/"],"list":["보충제에 쓸 수 있는 원료 444가지의 안내 목록이 있어요(부위, 추출법, 하루 최대량). 비타민·미네랄 최대량은 2024년 7월 2일에 바뀌었고, 비타민 B6는 하루 2 mg까지예요",["https://food.fda.moph.go.th/media.php?id=509717771454652416&name=Advice_positiveList.pdf","https://food.fda.moph.go.th/media.php?id=585712733077512192&name=P448_EN.pdf"]],"new":["사람이 먹은 경험이 15년이 안 되는 원료는 안전성 평가를 받은 뒤 식약청 허가를 받아요","https://food.fda.moph.go.th/media.php?id=509390438113878016&name=No.376_Re_Novel_food.pdf"],"ban":["식품에 금지된 식물·동물 80가지가 있어요. 예: 마황, 요힘베 껍질, 크라톰. 2021년 목록 기준이고, 그 뒤에 바뀐 내용은 확인하지 못했어요","https://exfood.fda.moph.go.th/law/data/announ_moph/P424_E.pdf"],"claim":["정해진 문구는 쓸 수 있고, 다른 문구는 평가와 허가를 받아야 해요. 병을 치료·예방하는 효과가 없다는 문구도 적어야 해요",["https://food.fda.moph.go.th/media.php?id=607838556769099776&name=P447_EN.pdf","https://food.fda.moph.go.th/media.php?id=509426160384483328&name=P411_E.pdf"]],"g":"아시아"},{"n":"인도네시아","s":["등록(BPOM)","하루 최대량 있음","BPOM 원료 평가"],"name":["Suplemen Kesehatan(건강보조제). 의약품, 전통 약, 일반식품과 따로 관리해요","https://standar-otskk.pom.go.id/regulasi/perbpom-no-19-tahun-2026"],"pre":["팔기 전에 BPOM에 등록해 판매 허가(Izin Edar)를 받아야 해요. 2026년 새 규정(19/2026)이 나왔는데 시행일은 확인하지 못했어요. 건강보조제 할랄 인증 의무는 2028년 10월 17일까지 미뤄졌어요. 수입품 날짜가 다른지는 확인하지 못했어요",["https://standar-otskk.pom.go.id/regulasi/perbpom-no-19-tahun-2026","https://bpjph.halal.go.id/read/penyesuaian-penahapan-kewajiban-sertifikasi-halal-diatur-dalam-pp-40-tahun-2026-begini-rinciannya"]],"list":["정해진 허용 목록은 찾지 못했어요. 비타민·미네랄과 일부 성분은 하루 최대량이 있어요. 허용된 유산균 균주 목록(102개)도 있어요",["https://standar-otskk.pom.go.id/regulasi/perbpom-no-19-tahun-2026","https://standar-otskk.pom.go.id/otskk-db/kategori/daftar-strain-probiotik-yang-telah-diizinkan"]],"new":["BPOM 등록 시스템에 없는 원료는 원료 평가를 먼저 받아야 해요","https://standar-otskk.pom.go.id/publikasi/pedoman-pengkajian"],"ban":["금지 원료 목록이 있어요(식물 94가지 등). 다른 나라에서 흔한 원료도 들어 있으니 주의하세요: 블랙코호시, 세인트존스워트, 발레리안 뿌리, 카바, 요힘베, 후박, 태반 등","https://standar-otskk.pom.go.id/regulasi/perbpom-no-19-tahun-2026"],"claim":["일반, 기능, 질병 위험 감소 표시 세 가지예요. 병을 예방·치료한다는 표시는 안 돼요",["https://standar-otskk.pom.go.id/regulasi/perbpom-no-19-tahun-2026","https://standar-otskk.pom.go.id/regulasi/perbpom-no-19-tahun-2022-tentang-pedoman-klaim-suplemen-kesehatan"]],"g":"아시아"},{"n":"필리핀","s":["제품 등록(FDA)","비타민·미네랄 최대량","안전성 자료 제출"],"name":["Food/Dietary Supplement(식이보충제). 가공식품으로 관리해요","https://www.fda.gov.ph/wp-content/uploads/2025/01/FDA-Circular-No.-2025-001.pdf"],"pre":["수입품을 포함해 모두 FDA 제품 등록증(CPR)이 있어야 팔 수 있어요. 업체도 영업 허가가 필요해요",["https://faolex.fao.org/docs/pdf/phi174226.pdf","https://www.fda.gov.ph/fda-circular-no-2026-0002/"]],"list":["허용 원료 목록은 찾지 못했어요. 비타민·미네랄은 하루 최대량을 넘으면 등록이 안 돼요. 예: 비타민 C 1,000 mg, D 25 µg, 아연 15 mg","https://www.fda.gov.ph/wp-content/uploads/2025/01/FDA-Circular-No.-2025-001.pdf"],"new":["새 원료만 따로 정한 법은 찾지 못했어요. 새로운 제품은 고위험으로 나눠 심사하고, 공인된 약전이나 GRAS 목록에 없는 허브는 독성 자료를 내야 해요",["https://www.fda.gov.ph/fda-circular-no-2026-0002/","https://faolex.fao.org/docs/pdf/phi174226.pdf"]],"ban":["한곳에 모은 금지 목록은 찾지 못했어요. 비타민·미네랄 말고는 의약품 성분을 넣을 수 없어요","https://www.fda.gov.ph/wp-content/uploads/2025/01/FDA-Circular-No.-2025-001.pdf"],"claim":["병을 치료한다는 표시나 치료 효과 표시는 안 돼요","https://faolex.fao.org/docs/pdf/phi174226.pdf"],"g":"아시아"},{"n":"베트남","s":["보건부 등록","허용 목록 못 찾음","별도 절차 못 찾음"],"name":["건강보호식품(Thực phẩm bảo vệ sức khỏe)","https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2018/2/25858/21320-1-2018375-37615-2018-nd-cp.pdf"],"pre":["보건부에 제품 공표를 등록해야 해요. 수입 제품은 자유판매증명서 같은 서류와 GMP도 필요해요","https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2018/2/25858/21320-1-2018375-37615-2018-nd-cp.pdf"],"list":["허용 원료 목록은 찾지 못했어요. 비타민·미네랄은 최대량이 정해져 있어요","https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2023/11/41245/48821-1-2024301-30211-vbhn-byt.pdf"],"new":["원료만 따로 허가받는 절차는 찾지 못했어요. 아직 허용되지 않은 새 성분이 든 제품은 사람 대상 시험이 필요해요","https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2023/11/41245/48821-1-2024301-30211-vbhn-byt.pdf"],"ban":["금지 물질 80가지가 정해져 있고, 의약품·마약·독성 물질 목록도 함께 봐야 해요. 2021년 이후 바뀐 것은 확인하지 못했어요","https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2021/6/34025/36302-1-2021677-67810-2021-tt-byt.pdf"],"claim":["과학적 근거가 필요해요. 광고는 미리 등록하고 '약이 아니다'라는 문구를 넣어요. 식품안전법을 고치는 중이라 바뀔 수 있어요",["https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2018/2/25858/21320-1-2018375-37615-2018-nd-cp.pdf","https://chinhphu.vn/?classid=1&docid=217667&pageid=27160"]],"g":"아시아"},{"n":"미국","s":["제품 허가 없음","허용 목록 없음","팔기 75일 전 신고"],"name":["Dietary supplement(식이보충제). 1994년 법(DSHEA)으로 정해요","https://www.fda.gov/food/information-consumers-using-dietary-supplements/questions-and-answers-dietary-supplements"],"pre":["FDA가 제품을 미리 허가하지 않아요. 제조 시설은 등록해야 해요","https://www.fda.gov/food/information-consumers-using-dietary-supplements/questions-and-answers-dietary-supplements"],"list":["정해진 허용 목록이 없어요. 1994년 10월 15일 전에 팔리던 원료인지 회사가 직접 확인하고 근거를 갖춰야 해요","https://www.fda.gov/food/new-dietary-ingredient-ndi-notification-process/new-dietary-ingredients-dietary-supplements-background-industry"],"new":["1994년 10월 15일 전에 보충제로 팔리지 않은 원료는 팔기 75일 전까지 FDA에 신고해요(NDI). 이미 식품으로 쓰였고 화학적으로 바꾸지 않은 원료는 예외예요","https://www.fda.gov/food/new-dietary-ingredient-ndi-notification-process/new-dietary-ingredients-dietary-supplements-background-industry"],"ban":["금지 원료를 다 모은 목록은 없고, FDA가 문제 원료를 따로 안내해요. 예: 에페드린이 든 보충제는 금지",["https://www.fda.gov/food/dietary-supplements/information-select-dietary-supplement-ingredients-and-other-substances","https://www.fda.gov/regulatory-information/search-fda-guidance-documents/small-entity-compliance-guide-final-rule-declaring-dietary-supplements-containing-ephedrine"]],"claim":["몸의 구조·기능에 대한 표시는 허가 없이 할 수 있어요. 근거와 면책 문구가 있어야 하고, 판매 뒤 30일 안에 FDA에 알려요","https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/structurefunction-claims"],"g":"북미"},{"n":"캐나다","s":["제품 허가(NPN)","참고 목록","원료 등록 요청부터"],"name":["Natural health product(천연건강제품)","https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-non-prescription/regulation.html"],"pre":["제품마다 허가번호(NPN)를 받아야 팔 수 있어요. 회사도 시설 허가가 필요해요",["https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-health-products/legislation-guidelines/guidance-documents/management-product-licence-applications-attestations/preparing-submitting-application.html","https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-non-prescription/regulation.html"]],"list":["정부 원료 자료(NHPID)를 기준으로 봐요. 자료에 없다고 해서 꼭 못 쓰는 것은 아니에요","https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-health-products/legislation-guidelines/guidance-documents/management-product-licence-applications-attestations/appendices-glossary-acronyms.html"],"new":["원료 자료(NHPID)에 없으면 먼저 추가를 요청한 뒤 제품 허가를 신청해요","https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-health-products/legislation-guidelines/guidance-documents/management-product-licence-applications-attestations/pre-submission-process.html"],"ban":["법의 별표 2에 있는 물질은 쓸 수 없어요","https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-health-products/legislation-guidelines/guidance-documents/management-product-licence-applications-attestations/appendices-glossary-acronyms.html"],"claim":["허가받은 문구 그대로만 써요. 정해진 중대한 질병을 치료한다는 표시는 할 수 없어요","https://www.canada.ca/en/health-canada/services/drugs-health-products/natural-non-prescription/legislation-guidelines/guidance-documents/labelling.html"],"g":"북미"},{"n":"EU","s":["나라마다 신고 여부 다름","비타민·미네랄만 목록","신소재 식품 허가"],"name":["Food supplement(식품보충제). 지침 2002/46/EC","https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02002L0046-20240717"],"pre":["EU 전체의 제품 허가는 없어요. 팔기 전에 신고해야 하는지는 나라마다 달라요","https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02002L0046-20240717"],"list":["비타민과 미네랄은 정해진 목록에 있는 것만 써요. 식물 원료 등은 나라별 규정을 따라요. EU 공통 최대 함량은 아직 없어요",["https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02002L0046-20240717","https://food.ec.europa.eu/food-safety/labelling-and-nutrition/food-supplements_en"]],"new":["1997년 5월 15일 전에 EU에서 많이 먹지 않던 원료는 신소재 식품(Novel food)이라 허가받아야 팔 수 있어요","https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02015R2283-20210327"],"ban":["금지: 마황, 요힘베 껍질, 알로에에모딘 등. 제한: EGCG가 든 녹차추출물(하루 800 mg 미만). 홍국의 모나콜린은 2026년 12월 29일부터 금지예요. 센나, 대황 뿌리, 프랑굴라·카스카라 껍질 제제는 2027년 1월 6일부터 금지예요",["https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02006R1925-20240717","https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32026R2677","https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32026R2761"]],"claim":["허가 목록에 있는 건강 표시만 할 수 있어요. 심사가 끝나지 않은 식물 원료 표시는 따로 확인해야 해요",["https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02006R1924-20141213","https://food.ec.europa.eu/food-safety/labelling-and-nutrition/nutrition-and-health-claims_en"]],"g":"유럽"},{"n":"영국","s":["제품 허가 없음","비타민·미네랄 목록만","신소재 허가"],"name":["Food supplement(식품보충제). 식품으로 관리해요","https://www.legislation.gov.uk/uksi/2003/1387"],"pre":["제품을 따로 등록하거나 허가받지 않아요. 파는 업체는 지방 당국에 식품업체로 등록하고, 안전과 표시는 수입업체 책임이에요. 북아일랜드는 규정이 달라요","https://www.gov.uk/government/publications/food-supplements-guidance-for-businesses/food-supplements"],"list":["비타민·미네랄은 목록에 있는 종류와 형태만 쓸 수 있어요. 허브 같은 다른 원료의 허용 목록은 찾지 못했어요","https://www.legislation.gov.uk/uksi/2019/651/schedules"],"new":["신소재(Novel food)는 먼저 허가받아야 해요. 2028년 3월 1일부터 EU 목록을 따를 예정이라, 지금 영국 허가는 대부분 효력이 없어질 수 있어요",["https://www.legislation.gov.uk/eur/2015/2283/article/6","https://www.gov.uk/guidance/food-and-drink-changes-preparing-your-businesses"]],"ban":["마황과 요힘베 껍질은 식품에 쓸 수 없어요. 카바가 든 식품도 팔 수 없어요(잉글랜드 규정 확인)",["https://www.legislation.gov.uk/eur/2006/1925/annex/III","https://www.legislation.gov.uk/uksi/2002/3169"]],"claim":["영국 등록부에 허가된 건강 표시만 쓸 수 있어요. 병을 치료·예방한다는 표시는 안 돼요","https://www.gov.uk/government/publications/great-britain-nutrition-and-health-claims-nhc-register"],"g":"유럽"},{"n":"호주","s":["등록(의약품으로 관리)","허용 목록 있음","목록에 추가 신청"],"name":["건기식 같은 제품을 등록 의약품(Listed medicine)으로 관리해요. 식품인지 의약품인지 나누는 기준은 이번에 확인하지 못했어요","https://www.legislation.gov.au/C2004A03952/latest/text"],"pre":["팔기 전에 등록부(ARTG)에 올려야 해요. 회사가 기준에 맞다고 증명하고, 등록할 때 정부가 그 내용을 하나하나 심사하지는 않아요","https://www.legislation.gov.au/C2004A03952/latest/text"],"list":["허용 원료 목록이 있고, 목록에 있는 원료만 쓸 수 있어요. 원료마다 용도와 조건이 정해져 있어요","https://www.legislation.gov.au/F2026L01382/latest/text"],"new":["목록에 없는 원료는 넣어 달라고 신청해야 해요(수수료 있음)","https://www.legislation.gov.au/C2004A03952/latest/text"],"ban":["목록에 없으면 등록 의약품에 쓸 수 없어요. 독성 물질 기준(Poisons Standard)도 함께 봐야 해요","https://www.legislation.gov.au/F2026L01327/latest/text"],"claim":["정해진 허용 표시 목록에서만 고를 수 있고 근거가 있어야 해요","https://www.legislation.gov.au/F2025L00450/latest/text"],"g":"오세아니아"},{"n":"뉴질랜드","s":["사전 승인 없음","비타민·미네랄 최대량","별도 절차 못 찾음"],"name":["Dietary supplement(식이보충제). 1985년 규정으로 관리하고 Medsafe가 맡아요. 일부 정부 페이지에는 2026년 3월에 없어진다고 적혀 있지만, 법령 사이트에는 시행 중으로 나와요",["https://www.legislation.govt.nz/regulation/public/1985/0208/latest/whole.html","https://www.medsafe.govt.nz/regulatory/DietarySupplements/Regulation.asp"]],"pre":["제품 사전 승인은 없어요. 등록된 식품 수입업체를 통해 들여와야 해요","https://www.medsafe.govt.nz/regulatory/DietarySupplements/Regulation.asp"],"list":["허용 원료 목록은 찾지 못했어요. 비타민·미네랄은 하루 최대량이 있어요. 예: 비타민 D 25 µg, B12 50 µg, 아연 15 mg, 셀레늄 150 µg","https://www.legislation.govt.nz/regulation/public/1985/0208/latest/whole.html"],"new":["새 원료를 승인하는 절차는 찾지 못했어요. 안전하고 의약품 성분이 아닌지 파는 회사가 확인해야 해요",["https://www.legislation.govt.nz/regulation/public/1985/0208/latest/whole.html","https://www.medsafe.govt.nz/regulatory/DietarySupplements/Regulation.asp"]],"ban":["건기식용 금지 목록은 찾지 못했어요. 의약품으로 정해진 성분은 쓸 수 없어요. 예: 요힘빈, 멜라토닌, 아리스톨로키아",["https://www.legislation.govt.nz/regulation/public/1984/0143/latest/whole.html","https://www.medsafe.govt.nz/regulatory/DietarySupplements/Regulation.asp"]],"claim":["치료 표시는 안 돼요. 병을 치료·예방하거나 체형·체중을 바꾼다는 표시도 안 돼요. 새 제도를 검토 중이에요",["https://www.legislation.govt.nz/regulation/public/1985/0208/latest/whole.html","https://www.health.govt.nz/regulation-legislation/medicines-legislation/regulating-medicines-medical-devices-and-natural-health-products/natural-health-products/current-work-and-engagement"]],"g":"오세아니아"},{"n":"러시아","s":["국가 등록","하루 기준량·상한","새 식품도 국가 등록"],"name":["БАД(생물활성 식품보충제). 의약품이 아니라 특수식품으로 관리하고, 유라시아경제연합(EAEU) 공통 규정을 따라요","https://eec.eaeunion.org/upload/medialibrary/6ad/TR-TS-PishevayaProd.pdf"],"pre":["수입품은 들여오기 전에 국가 등록을 해야 해요. 2027년 12월 31일까지 '비우호국' 소매 포장 보충제에 35% 관세가 있어요. 한국은 2022년 비우호국 목록에 있었고, 지금도 그런지는 확인이 필요해요",["https://eec.eaeunion.org/upload/medialibrary/6ad/TR-TS-PishevayaProd.pdf","http://publication.pravo.gov.ru/file/pdf?eoNumber=0001202609250044","http://government.ru/docs/44745/"]],"list":["비타민·미네랄은 쓸 수 있는 형태가 정해져 있어요. 성분마다 하루 기준량과 상한이 있어요","https://eec.eaeunion.org/upload/files/depsanmer/P2_299/%D1%80%D0%B0%D0%B7%D0%B4%D0%B5%D0%BB%201%20%D0%95%D0%A1%D0%A2.pdf"],"new":["유라시아경제연합에서 먹은 적이 없는 새 식품은 국가 등록을 해야 해요","https://eec.eaeunion.org/upload/medialibrary/6ad/TR-TS-PishevayaProd.pdf"],"ban":["금지 원료 목록이 있어요. 마황, 카바, 트리불루스와 바실러스 코아귤란스·서브틸리스도 금지예요. 인삼, 은행잎, 발레리안, 홍경천 등은 그 원료 하나만으로 된 제품은 안 돼요","https://eec.eaeunion.org/upload/medialibrary/6ad/TR-TS-PishevayaProd.pdf"],"claim":["'의약품이 아님'이라고 표시해야 해요. 치료 효과가 있는 것처럼 광고하면 안 돼요",["https://eec.eaeunion.org/upload/files/depsanmer/P2_299/%D1%80%D0%B0%D0%B7%D0%B4%D0%B5%D0%BB%201%20%D0%95%D0%A1%D0%A2.pdf","https://www.consultant.ru/document/cons_doc_LAW_58968/6147d77ef3ebff43fadce8d43d23f5e36cd7aa20/"]],"g":"러시아"}]};
const NATQ = [["name", "제품 구분"], ["pre", "판매 전 허가·신고"], ["list", "쓸 수 있는 원료"], ["new", "새 원료"], ["ban", "금지 원료"], ["claim", "효능 문구"]];
const NATU = (n, k, re) => { const c = NAT.c.find(x => x.n === n), L = c ? [].concat(c[k][1] || []) : []; return (re && L.find(u => re.test(u))) || L[0] || ""; };
let LAWP = null; const loadLaws = () => LAWP || (LAWP = loadScript(DBU("법규근거.js")).then(() => window.LAWS).catch(() => ({ D: {}, Q: [], SITE: {}, rev: "" })));
 
function lawOpen(u, q, pg) {
  const D = (window.LAWS || { D: {} }).D[u] || {}, pdf = D.pdf || /\.pdf($|\?)/i.test(u); let h = "";
  if (pdf) h = "#page=" + Math.max(1, +pg || 1); else if (q) h = "#:~:text=" + encodeURIComponent(q.split("…")[0].trim()).replace(/-/g, "%2D");
  const w = Math.min(1100, screen.availWidth - 80), H = Math.min(900, screen.availHeight - 80), p = window.open("about:blank", "_blank", `popup,width=${w},height=${H},left=${(screen.availWidth - w) / 2},top=${(screen.availHeight - H) / 2}`);
  if (!p) { window.open(u + h, "_blank", "noopener"); return; } p.opener = null; p.location.href = u + h;
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-law]"); if (!b) return; e.preventDefault(); e.stopPropagation(); lawOpen(b.dataset.law, b.dataset.lq || "", b.dataset.lp); }, true);
 
const natCond = h => { const b = document.createElement("table"); b.innerHTML = String(h || "").replace(/<br\s*\/?>/g, " / "); const c = b.querySelectorAll("td"), x = c[3] ? c[3].textContent.replace(/\s+/g, " ").trim() : ""; return x === "-" ? "" : x.length > 46 ? x.slice(0, 46) + "…" : x; };
const natSent = s => { const o = []; for (const x of String(s).split(/(?<=[요다])\.\s+|(?<=\))\.\s+/)) if (x.trim()) o.push(x.trim().replace(/\.$/, "")); return o; };
 
function lawRefs(L, n, k, urls) {
  const qs = L.Q.filter(x => x[0] === n && x[1] === k), used = new Set(qs.map(x => x[2]));
  const state = (u, s) => { const d = L.D[u] || {}; if (d.chg && d.chg > L.rev) return `<span class="tag red">${esc(d.chg)} 원문이 바뀜 · 설명 다시 확인 필요</span>`; if (s === 0) return '<span class="tag red">원문에서 문장을 못 찾음</span>'; if (s === -2) return `<span class="tag green">직접 열어 확인 · ${esc(d.man || "")}</span>`; if (s > 0) return `<span class="tag green">원문과 일치 · ${esc(d.at)}</span>`; return '<span class="tag gray">자동 확인 안 됨 · 원문 창에서 확인</span>'; };
  const ttl = u => { const d = L.D[u] || {}; return esc(d.t || "근거 원문") + (d.eff ? ` <span class="dim">${esc(d.eff)}</span>` : ""); };
  return qs.map(x => `<div class="lawq"><blockquote>${esc(x[4])}</blockquote><div><b>${ttl(x[2])}</b>${x[3] ? " · " + esc(x[3]) : ""}</div><div class="lawb">${state(x[2], x[5])}<button class="abtn" data-law="${esc(x[2])}" data-lq="${esc(x[4])}" data-lp="${x[5] > 0 ? x[5] : 1}">${ic("external-link")}원문 창</button></div></div>`).join("")
    + urls.filter(u => !used.has(u)).map(u => `<div class="lawq"><div><b>${ttl(u)}</b></div><div class="lawb">${L.D[u] && L.D[u].at ? `<span class="tag gray">열림 확인 · ${esc(L.D[u].at)}</span>` : '<span class="tag gray">자동 확인 안 됨</span>'}<button class="abtn" data-law="${esc(u)}">${ic("external-link")}원문 창</button></div></div>`).join("");
}
let natDlg = null;
async function natOpen(n, q, r) {
  const L = await loadLaws(), c = NAT.c.find(x => x.n === n), i = r ? r.C.indexOf(n) : -1, site = L.SITE[n];
  if (!natDlg) { natDlg = document.createElement("dialog"); natDlg.className = "natdlg"; document.body.appendChild(natDlg); natDlg.addEventListener("click", e => { if (e.target === natDlg || e.target.closest("[data-x]")) return natDlg.close(); const t = e.target.closest("[data-nt]"); if (t) { natDlg.querySelectorAll("[data-nt]").forEach(b => b.setAttribute("aria-selected", b === t)); natDlg.querySelectorAll("[data-np]").forEach(p => p.hidden = p.dataset.np !== t.dataset.nt); natDlg.querySelector(".natdb").scrollTop = 0; } if (e.target.closest("[data-go2]")) return natDlg.querySelector('[data-nt="l"]').click(); const s = e.target.closest("[data-src]"); if (s) { const b = s.nextElementSibling; b.hidden = !b.hidden; s.setAttribute("aria-expanded", !b.hidden); } }); }
  const W = { green: "쓸 수 있는 근거가 있어요", amber: "조건을 확인해야 해요", red: "못 쓰거나 의약품으로 봐요", gray: "정부 목록만으로는 알 수 없어요" }, rows = i < 0 ? [] : r.R[i].map(h => { const b = document.createElement("table"); b.innerHTML = h; return [...b.querySelectorAll("td")].map(x => x.innerHTML); });
  const one = k => { const s = natSent(c[k][0]); return esc(s[0] || "") + (s.length > 1 ? ` <button class="srcb in" data-go2>더 보기</button>` : ""); };
  const mat = i >= 0 ? `<div data-np="m"><div class="nv ${r.S[i][0]}"><b>${n === "캐나다" && r.S[i][0] === "green" ? "이미 허가된 제품에 쓰이고 있어요" : W[r.S[i][0]]}</b><span>${esc(r.S[i][1])}${r.S[i][0] === "gray" ? " · 금지라는 뜻은 아니에요" : ""}</span></div>
    <h5 class="nvh">용도별 결과</h5>${rows.map(d => { const N = d[2] === "-" || /[요다]$/.test(d[2].replace(/<[^>]*>/g, "")) ? [] : d[2].split(/<br\s*\/?>/); return `<div class="nvc"><div class="nvt"><b>${d[0]}</b>${d[1]}<span class="nvs">${d[4]}</span></div>${d[3] && d[3] !== "-" ? `<p>${d[3]}</p>` : ""}${N.length ? `<div class="nvn"><small>목록에 적힌 이름</small>${N.slice(0, 3).map(x => `<span>${x}</span>`).join("")}${N.length > 3 ? `<details><summary>이름 더 보기</summary>${N.slice(3).map(x => `<span>${x}</span>`).join("")}</details>` : ""}</div>` : ""}</div>`; }).join("")}
    <h5 class="nvh">제품 기획 전에 확인할 것</h5><dl class="nvd"><dt>판매 전 절차</dt><dd>${one("pre")}</dd><dt>효능 문구</dt><dd>${one("claim")}</dd><dt>원료 규격</dt><dd>하루 섭취량, 추출 용매, 사용 부위, 균주가 위 조건과 같은지 원문과 성적서로 확인해 주세요</dd></dl>
    ${r.old.length && ABROAD.c[n] ? '<details class="abold"><summary>사용량 · 규격 더 보기 (12월 22일 정리)</summary><div></div></details>' : ""}<div class="knote">${r.eq && r.eq.length > 1 ? `같은 원료로 함께 찾은 이름: ${esc(r.eq.slice(0, 8).join(", "))}<br>` : ""}${ABAUTO[n] && !(n === "캐나다" && !((window.ABR || {}).ca || {}).v) ? `${esc(r.at[i])}에 받은 정부 자료 (매일 갱신).` : `${esc(r.at[i])}에 확인한 정부 문서.`} ${abNote(n)}</div></div>` : "";
  const law = `<div data-np="l"${mat ? " hidden" : ""}>${natNew(L, n).length ? natNews(L, n) : ""}${NATQ.map(([k, t]) => { const us = [].concat(c[k][1] || []), m = L.Q.filter(x => x[0] === n && x[1] === k).length, cnt = new Set([...us, ...L.Q.filter(x => x[0] === n && x[1] === k).map(x => x[2])]).size; return `<section class="natr2"><h5>${t}</h5><div><ul>${natSent(c[k][0]).map(x => `<li>${esc(x)}</li>`).join("")}</ul>${cnt ? `<button class="srcb" data-src aria-expanded="false">근거 원문 ${m || cnt}개 ${ic("chevron-down")}</button><div class="srcl" hidden>${lawRefs(L, n, k, us)}</div>` : ""}</div></section>`; }).join("")}${natNew(L, n).length ? "" : natNews(L, n)}</div>`;
  natDlg.innerHTML = `<div class="natdh"><h3>${esc(n)}</h3>${i >= 0 ? `<span class="dim">${esc(q)}</span>` : ""}${site ? `<button class="abtn" data-law="${esc(site[1])}">${ic("external-link")}${esc(site[0])}</button>` : ""}<button class="abtn" data-x aria-label="닫기">닫기</button></div>${mat ? `<div class="tabs"><button data-nt="m" aria-selected="true">이 원료</button><button data-nt="l" aria-selected="false">제도와 법규 원문</button></div>` : ""}<div class="natdb">${mat}${law}</div>`;
  natDlg.querySelectorAll(".natdb a[href^='http']").forEach(a => { a.dataset.law = a.href; });
  const o = natDlg.querySelector(".abold"); if (o) o.ontoggle = () => { if (o.open) abOld(o.querySelector("div"), r.old, n); };
  natDlg.showModal();
}
 
const NATG = [["green", "가능", "정부 목록이나 허가 제품에서 근거를 찾았어요"], ["amber", "조건 있음", "양, 부위, 형태, 절차를 확인해야 해요"], ["red", "금지·불가", "금지 목록에 있거나 의약품으로 봐요"], ["gray", "확인 필요", "정부 목록에서 못 찾았어요. 금지라는 뜻은 아니에요"]];
const natTd = h => { const b = document.createElement("table"); b.innerHTML = h; return [...b.querySelectorAll("td")]; };
function natSecs(r, L) {
  const cut = (s, n) => s.length > n ? `<span title="${esc(s)}">${esc(s.slice(0, n))}…</span>` : esc(s), tx = (e, sep) => { const e2 = e.cloneNode(true); e2.querySelectorAll("details").forEach(d => { const s = d.querySelector("summary"); d.replaceWith((s ? s.textContent.replace(/\s*\(눌러서 원문\)/, "") : "") + " ¦ "); }); const b = document.createElement("div"); b.innerHTML = e2.innerHTML.replace(/<br\s*\/?>|<\/(div|p|li)>/g, sep); return b.textContent.replace(/\s+/g, " ").trim(); };
  const G = r.S.filter(s => s[0] === "red").length >= 3 ? [NATG[2], NATG[1], NATG[0], NATG[3]] : NATG;
  return G.map(([k, t, note]) => { const X = NAT.c.filter(c => r.S[r.C.indexOf(c.n)][0] === k); if (!X.length) return "";
    return `<section class="ksec" id="ng-${k}"><div class="kh"><span class="tag ${k}">${t}</span> ${X.length}개 나라<small>${note}</small></div><div class="tw natw"><table class="t kt natt ng"><thead><tr><th>나라</th><th>판정</th><th>조건 · 하루 섭취량</th><th>목록에 적힌 이름</th><th>판매 전 허가·신고</th><th></th></tr></thead><tbody>${X.map(c => { const i = r.C.indexOf(c.n), D = r.R[i].map(natTd).filter(d => d.length > 4), same = D.filter(d => d[1].querySelector(".tag." + k)), M = same.length ? same : D;
      const use = [...new Set(M.map(d => tx(d[0], " ")))].join(", "), con = [...new Set(M.map(d => tx(d[3], " / ")).filter(x => x && x !== "-"))].join(" / ").replace(/(\s*[¦\/]\s*){2,}|\s*¦\s*/g, " / ").replace(/조건 원문 \/ /g, "원문: ").replace(/[\s\/]+$/, "").replace(/^(?:[^:\/]+: 따로 정한 조건 없음(?: \/ |$))+$/, "따로 정한 조건 없음"), nm = [...new Set(M.flatMap(d => d[2].innerHTML.split(/<br\s*\/?>/)).map(x => { const b = document.createElement("div"); b.innerHTML = x; return b.textContent.replace(/\s+/g, " ").trim(); }).filter(x => x && x !== "-" && !/[요다]$/.test(x) && !/^외 \d+건$/.test(x)))];
      return `<tr data-nc="${esc(c.n)}" tabindex="0"><td><b>${esc(c.n)}</b>${natNew(L, c.n).length ? '<br><span class="tag red">새 법규</span>' : ""}</td><td><b class="v ${k}">${esc(r.S[i][1])}</b><br><span class="dim">${esc(use)}</span></td><td class="sm">${cut(con, 100) || "-"}</td><td class="sm">${nm.slice(0, 2).map(x => cut(x, 42)).join("<br>") || "-"}${nm.length > 2 ? `<br><span class="dim">외 ${nm.length - 2}개</span>` : ""}</td><td class="sm">${esc(c.s[0])}</td><td class="natgo">근거 ${ic("arrow-right")}</td></tr>`; }).join("")}</tbody></table></div></section>`; }).join("");
}
function vNat(v, q) {
  v.innerHTML = head(modOf("nat")) + `<div class="panel">${searchBox("nq", "원료명 · 영문명 · 학명 (비워 두면 나라별 제도)", q, null)}<div id="nout" style="margin-top:12px"></div></div>`;
  let tok = 0, flt = "", r = null, qq = "";
  const out = $("#nout"), G = [...new Set(NAT.c.map(x => x.g))], ORD = { red: 0, amber: 1, green: 2, gray: 3 }, FL = [["", "전체"], ["green", "가능"], ["amber", "조건 있음"], ["red", "금지·불가"], ["gray", "확인 필요"]];
  const draw = L => {
    const st = c => r ? r.S[r.C.indexOf(c.n)] : null, list = NAT.c.filter(c => !flt || !r || st(c)[0] === flt), us = Object.values(L.D), chg = Object.entries(L.D).filter(([, d]) => d.chg && d.chg > L.rev);
    out.innerHTML = (r ? `<div class="natf"><b>${esc(qq)}</b>${NATG.map(([k, t]) => [k, t, r.S.filter(s => s[0] === k).length]).filter(x => x[2]).map(([k, t, n]) => `<button class="chip" data-nj="${k}">${t} <b>${n}</b></button>`).join("")}<button class="abtn" id="natcp">${ic("copy")}표 복사</button></div>${r.blind ? '<div class="note amber" style="margin:8px 0">영문명이나 학명을 찾지 못했어요. 영문명이나 학명으로 다시 검색해 주세요.</div>' : ""}` : `<div class="natf"><span class="dim">예시</span>${["홍삼", "강황", "녹차", "마황", "비타민 D", "아쉬와간다"].map(x => `<button class="chip" data-go="nat" data-q="${x}">${x}</button>`).join("")}</div>`)
      + (chg.length ? `<div class="note red" style="margin:8px 0">원문이 바뀐 법규 ${chg.length}건: ${chg.slice(0, 6).map(([u, d]) => `<a data-law="${esc(u)}" href="${esc(u)}">${esc(d.t)} (${esc(d.chg)})</a>`).join(", ")}</div>` : "")
      + (r ? natSecs(r, L) : `<div class="tw natw"><table class="t natt"><thead><tr><th>나라</th>${"<th>판매 전 허가·신고</th><th>원료 목록</th><th>새 원료</th>"}<th></th></tr></thead><tbody>${G.map(g => { const X = list.filter(c => c.g === g); if (!X.length) return ""; if (r) X.sort((a, b) => ORD[st(a)[0]] - ORD[st(b)[0]]); return `<tr class="natgr"><td colspan="5">${esc(g)}</td></tr>` + X.map(c => { const i = r ? r.C.indexOf(c.n) : -1; return `<tr data-nc="${esc(c.n)}" tabindex="0"><td><b>${esc(c.n)}</b>${natNew(L, c.n).length ? ' <span class="tag red">새 법규</span>' : ""}</td>${r ? `<td><span class="tag ${r.S[i][0]}">${esc(r.S[i][1])}</span></td><td class="natu">${(m => m.length > 1 ? m.join("") : r.S[i][0] === "gray" ? "" : (x => r.S[i][1].includes(x) ? "" : esc(x))(natCond(r.R[i][0])))([...new Map(r.U[i].map(([u, t]) => [u + t, `<span>${esc(u)} ${t}</span>`])).values()])}</td><td class="sm">${esc(c.s[0])}</td>` : c.s.map(x => `<td class="sm">${esc(x)}</td>`).join("")}<td class="natgo">근거 ${ic("arrow-right")}</td></tr>`; }).join(""); }).join("")}</tbody></table></div>`) + `
      <div class="knote">나라를 누르면 조건, 법규 조항, 원문이 나와요.${us.length ? ` 정부 원문 ${us.length}곳 중 ${us.filter(d => d.at).length}곳을 ${esc(L.asOf || "")} 기준으로 자동 확인했어요.` : ""} 수출 전 최종 판단은 원문으로 해 주세요.</div>`;
    out.querySelectorAll("[data-nj]").forEach(b => b.onclick = () => { const s = $("#ng-" + b.dataset.nj); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); });
    out.querySelectorAll("[data-nc]").forEach(b => { b.onclick = () => natOpen(b.dataset.nc, qq, r); b.onkeydown = e => { if (e.key === "Enter") b.onclick(); }; });
    const cp = $("#natcp"); if (cp) cp.onclick = () => { const tx = h => { const d = document.createElement("div"); d.innerHTML = String(h).replace(/<br\s*\/?>/g, " / "); return d.textContent.replace(/\s+/g, " ").trim(); }, rows = [["원료", "나라", "판정", "용도", "용도별 판정", "목록에 적힌 이름", "조건", "근거", "판매 전 허가·신고", "자료 기준일"].join("\t")]; r.C.forEach((n, i) => { const c = NAT.c.find(x => x.n === n); for (const h of r.R[i]) { const tb = document.createElement("table"); tb.innerHTML = h; const td = [...tb.querySelectorAll("td")].map(x => tx(x.innerHTML)), a = tb.querySelector("a"); rows.push([qq, n, r.S[i][1], td[0], td[1], td[2], td[3], a ? a.href : "", c ? c.s[0] : "", r.at[i]].join("\t")); } }); copyText(rows.join("\n")); cp.textContent = "복사했어요 · 엑셀에 붙여 넣으세요"; };
  };
  const ask = async () => {
    qq = $("#nq").value.trim(); const my = ++tok; if (!out.innerHTML) out.innerHTML = '<div class="none">불러오는 중…</div>';
    let D = null; const L = await loadLaws(); if (qq) try { D = await loadAbroad(); } catch (_) { out.innerHTML = '<div class="none">나라별 자료를 불러오지 못했어요. 새로고침해 주세요.</div>'; return; }
    if (my !== tok || !out.isConnected) return; r = qq ? abCalc(qq, analyzeMat(qq), D) : null; draw(L);
  };
  bindSearch("nq", ask);
}
 
 
function lkNames(q0) {
  const o = /^\d{8}$/.test(q0) && OURM.length ? OURM.find(x => String(x.code) === q0) : null, q = o ? findRawName(o.name) || (codeName(q0) || {}).nm || q0 : q0;
  const bare = s => String(s || "").replace(/[(（][^)）]*[)）]/g, "").split("/")[0].replace(/\s+/g, " ").trim(), cut = s => stemOf(bare(s)), kr = s => /[가-힣]/.test(s), b = bare(q) || q;
  const n = norm(b), st = norm(cut(b)), en = !kr(b), G = SYN.filter(g => g.some(t => t === n || t === st)), same = new Set([n, st, ...G.flat()]);
  const enKo = en ? { "ginkgo": "은행잎", "ginkgo biloba": "은행잎" }[String(cut(b)).toLowerCase()] || EN2KO[b.toLowerCase()] || EN2KO[String(cut(b)).toLowerCase()] || "" : ""; if (enKo) { same.add(norm(enKo)); SYN.filter(g => g.includes(norm(enKo))).flat().forEach(t => same.add(t)); }
  const A = analyzeMat(q), L = [...A.L.a1, ...A.L.a2, ...A.L.a3].filter(r => [r.name, r.aliases, r.latin].map(dash).join("|").split(/[|,;/()（）]/).map(norm).some(t => t && (same.has(t) || (en && /^[a-z]+ [a-z]+$/i.test(b) && t.startsWith(n))))).map(r => bare(r.name)).filter(x => !/나무$/.test(x));
  const g3 = A.g3.filter(x => matchW([...same].filter(t => t.length > 1), x.name)).map(x => x.name), syn = [...same].filter(t => t !== n && t !== st && kr(t)).map(t => DISP.get(t) || t).filter(t => !/인정/.test(t) && t.length > 2);
  const own = [b, b.replace(/\s+/g, ""), cut(b)], ko = [enKo, ...syn, ...g3.flatMap(x => [bare(x), cut(x)]), ...(en && !enKo && !syn.length ? [...L, ...L.map(cut)] : [])], C = en ? [...ko, ...own] : [...own, ...ko];
  const R = [...new Set(C.map(x => String(x || "").trim()).filter(x => x && (x.length > 1 || x === b)))]; R.ko = en ? R.filter(kr).length : 0; return R;
}
let lkTok = 0;
async function lkPick(m, q) {
  const C = lkNames(q), F = s => String(s || "").replace(/\s+/g, "").toLowerCase(), K = C.map(x => m === "imp" ? x.toLowerCase() : F(x)), first = lists => { const hit = K.map(() => 0); for (const L of lists) for (const x of L || []) { const t = m === "imp" ? String(x[2]).toLowerCase() + "|" + String(x[3] || "").toLowerCase() : F(Array.isArray(x) ? x[0] : x.n); for (let i = 0; i < K.length; i++) if ((C.ko || !hit[i]) && t.includes(K[i])) { hit[i]++; if (!i && !C.ko) return 0; } } const k = hit.slice(0, C.ko), mx = Math.max(0, ...k); return mx ? k.indexOf(mx) : hit.findIndex(n => n > 0); };
  let i = -1, span = "";
  if (m === "imp") {
    await loadImIdx(); if (!window.IMIDX) return { q: C[0] }; const d = new Date(); d.setMonth(d.getMonth() - 3); const day = +d.toISOString().slice(0, 10).replace(/-/g, ""), ms = IMIDX.months.map(x => x[0]).filter(x => x >= String(day).slice(0, 6));
    await Promise.all(ms.filter(x => !IMMC[x]).map(x => loadImMonth(x))); i = first(ms.map(x => (IMMC[x] || []).filter(r => r[0] >= day)));
    if (i < 0) { await new Promise(r => loadImh(r)); i = first([IMHR.map(r => [0, 0, r.ko, r.en])]); span = i < 0 ? "" : "3"; if (i < 0) span = "all"; }
  } else {
    const P = new Promise(r => loadProd(r)); await loadDomYears([]); const Y = DOMIDX ? DOMIDX.years.map(x => x[0]).sort((a, b) => b - a) : []; await Promise.all([P, loadDomYears(Y.slice(0, 2))]);
    if (m === "prod") { const d = new Date(); d.setFullYear(d.getFullYear() - 1); const day = d.toISOString().slice(0, 10).replace(/-/g, ""), D = x => String(x.dt).replace(/\D/g, "") >= day; i = first([...Y.slice(0, 2).map(y => (DOMY[y] || []).filter(D)), (PRODR || []).filter(D)]); if (i < 0) span = "all"; }
    if (i < 0) i = first([...Y.slice(0, 2).map(y => DOMY[y]), PRODR]);
    if (i < 0) { await loadDomYears(Y); i = first([...Y.map(y => DOMY[y]), PRODR]); }
  }
  return { q: C[Math.max(0, i)], span };
}
async function lkGo(g) {
  const m = g.dataset.go, q = (g.dataset.q || "").trim(), my = ++lkTok, h = location.hash, t0 = g.innerHTML; g.innerHTML = "찾는 중…";
  let r; try { r = await lkPick(m, q); } catch (e) { r = { q }; }
  if (g.isConnected) g.innerHTML = t0; if (my !== lkTok || location.hash !== h || !g.isConnected) return;
  if (popDlg && popDlg.open) popDlg.close(); go(m, r.q);
  const s = r.span && $(m === "imp" ? "#ispan" : m === "prod" ? "#prspan" : "#none"); if (s) { s.value = r.span; s.dispatchEvent(new Event("change", { bubbles: true })); }
}
 
let popDlg = null, popQ = [];
 
const popName = q => { q = String(q || "").trim(); if (!/[(（/®™]/.test(q)) return q; const it = ITEMS.find(x => x.name === q), k = indKey(q), iv = INDIV.filter(x => indKey(x.n) === k); if (!it && !iv.length) return q;
  const ok = n => { const A = analyzeMat(n); return it ? A.g3.includes(it) : A.ind.some(x => iv.includes(x)); }, b = q.replace(/\([^)]*\)/g, "").replace(/[®™Ⓡⓡ]/g, "").trim();
  return [b, ...b.split("/"), ...[...q.matchAll(/\(([^)]*)\)/g)].flatMap(m => m[1].split(","))].map(x => x.trim()).filter(x => x.length > 1 && !(it && x.includes("/"))).find(ok) || q; };
const popWant = g => g.tagName === "A" && /^(mat|spec|card)$/.test(g.dataset.go) && !g.dataset.sub && (g.dataset.q || "").trim() && !!g.closest("td") && !(popDlg && popDlg.open && popQ[popQ.length - 1] === popName(g.dataset.q));
function matPop(q, back) {
  q = popName(q); if (!q) return;
  if (!popDlg) { popDlg = document.createElement("dialog"); popDlg.className = "natdlg popdlg"; document.body.appendChild(popDlg);
    popDlg.addEventListener("click", e => { if (e.target === popDlg || e.target.closest("[data-x]")) return popDlg.close(); if (e.target.closest("[data-pb]")) { popQ.pop(); return matPop(popQ.pop()); } const j = e.target.closest("[data-pj]"); if (j) { const s = popDlg.querySelector(j.dataset.pj); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); } });
    popDlg.addEventListener("close", () => { popDlg.innerHTML = ""; popQ = []; }); addEventListener("popstate", () => { if (popDlg.open) popDlg.close(); }); }
  popQ.push(q);
  popDlg.innerHTML = `<div class="natdh"><h3>${esc(q)}</h3>${popQ.length > 1 ? `<button class="abtn" data-pb>${ic("arrow-left")}${esc(popQ[popQ.length - 2])}</button>` : ""}<button class="abtn" data-go="card" data-q="${esc(q)}">전체 화면으로</button><button class="abtn" data-x aria-label="닫기">닫기</button></div><div class="natf popj">${[["#sx-top", "판정"], ["#sx-kind", "종류 · 섭취량"], ["#sx-abroad", "나라별 기준"], [".sxg", "규격 · 업체 · 수입 · 제품"]].map(x => `<button class="chip" data-pj="${x[0]}">${x[1]}</button>`).join("")}</div><div class="natdb"><div id="sx-top"></div></div>`;
  const v = popDlg.querySelector("#sx-top"); if (!popDlg.open) popDlg.showModal(); popDlg.querySelector(".natdb").scrollTop = 0;
  vCard(v, q, true); vKind(v.querySelector("#sx-kind"), q, true);
  const el = v.querySelector("#sx-abroad"); el.innerHTML = '<div class="kh">나라별 기준</div><div class="none">불러오는 중…</div>';
  Promise.all([loadLaws(), loadAbroad()]).then(([L, D]) => { if (!el.isConnected) return; const r = abCalc(q, analyzeMat(q), D);
    el.innerHTML = `<div class="kh">나라별 기준</div>${r.blind ? '<div class="note amber" style="margin:8px 0">영문명이나 학명을 찾지 못해서 확인하지 못했어요. 영문명이나 학명으로 다시 검색해 주세요.</div>' : natSecs(r, L) + '<div class="knote">나라를 누르면 근거와 법규 원문이 나와요. 수출 전 최종 판단은 원문으로 해 주세요.</div>'}`;
    const g = el.querySelector("#ng-gray"); if (g) { const d = document.createElement("details"); d.className = "popg"; d.innerHTML = `<summary>확인 필요 ${r.S.filter(s => s[0] === "gray").length}개 나라 보기 <small>정부 목록에서 못 찾았어요. 금지라는 뜻은 아니에요</small></summary>`; g.replaceWith(d); d.appendChild(g); }
    el.querySelectorAll("[data-nc]").forEach(b => { b.onclick = () => natOpen(b.dataset.nc, q, r); b.onkeydown = e => { if (e.key === "Enter") b.onclick(); }; }); })
    .catch(() => { if (el.isConnected) el.innerHTML = '<div class="kh">나라별 기준</div><div class="none">나라별 자료를 불러오지 못했어요. 새로고침해 주세요.</div>'; });
}
async function vCard(v, q, pop) {
  if (!q) return go("home"); const $ = s => v.querySelector(s);
  const A = analyzeMat(q), T = expand(q);
  const BAS = basisOf(A, q);
  const fT = BAS.warn && A.food[0] !== "bad" ? "부위 확인 필요" : A.food[0] === "ok" ? "사용 가능" : A.food[0] === "warn" ? "제한적 사용 (부위·조건 확인)" : "목록에 없음";
  const hT = A.hf[0] === "bad" ? "제조에 쓸 수 없음" : A.g3.length ? "고시형 — 규격 맞추면 사용" : A.ind.length ? "개별인정 — 인정받은 업체·규격만" : "기능성 원료 아님";
  const ok = A.hf[0] === "bad" ? "bad" : BAS.warn ? "warn" : (A.food[0] === "ok" || A.g3.length) ? "ok" : "warn";
  v.innerHTML = `<div class="sx"><div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2>${esc(q)}</h2><div style="display:flex;gap:6px">${basketBtn(q)}${pop ? "" : `<button class="abtn" data-go="home">${ic("arrow-left")}처음으로</button>`}</div></div>
    <div class="chips">${T.slice(0, 10).map(t => `<span>${esc(t === norm(q) ? q : (DISP.get(t) || t))}</span>`).join("")}</div>
    <div class="verdict ${ok}">${ic(ok === "ok" ? "circle-check" : ok === "bad" ? "ban" : "alert-circle")}<div><div class="big">식품원료 <b>${fT}</b> &nbsp;·&nbsp; 건기식 <b>${hT}</b></div><div class="why">${A.base ? `<b>${esc(A.base)}</b> 기준으로 판단 · ` : ""}${esc([A.food[3], A.hf[3]].filter(Boolean).join(" · "))}</div>${(() => { const B = BAS; return (B.line ? `<div class="why" style="margin-top:4px">근거: ${B.line}</div>` : "") + (B.warn ? `<div class="why" style="margin-top:6px;color:#9a6700;font-weight:600">${ic("alert-triangle")} ${B.warn}</div>` : ""); })()}</div></div>${A.g3.length ? gjInline(A.g3[0]) : ""}${A.add.length ? addInline(A.add) : ""}
    <div id="sx-kind"></div>
    <div id="sx-abroad" style="margin:8px 0 12px"></div>
    <div class="sxg">
      <div class="sxb"><div class="sxt">기준 · 규격<a data-go="${A.g3.length ? "spec" : "mat"}" data-q="${esc(A.base || q)}">자세히</a></div>${A.g3.length ? `<div class="sxl"><span>${esc(A.g3[0].code)} 기능성분(지표성분)</span></div><div style="font-size:13.5px">${esc(String(A.g3[0].content || "").slice(0, 120))}</div>` : ""}${peDet(A)}<div class="sxl"><span>중금속 (건기식 공통)</span><span>납 1.0 · 카드뮴 0.3 mg/kg</span></div>${A.g3.some(x => x.delay) ? `<div class="sxl"><span class="tag amber">개정 예정</span><span>${esc(A.g3.find(x => x.delay).delay.when)}</span></div>` : ""}</div>
      <div class="sxb" id="sx-ours"></div>
      <div class="sxb" id="sx-dom"><div class="sxt">국내 제조업체<a data-go="dom" data-lk data-q="${esc(q)}">전체 보기</a></div><div class="none">불러오는 중…</div></div>
      <div class="sxb" id="sx-imp"><div class="sxt">수입 실적 (해외 제조사 → 수입사)<a data-go="imp" data-lk data-q="${esc(q)}">전체 보기</a></div><div class="none">불러오는 중…</div></div>
      <div class="sxb" id="sx-alt" style="display:none;grid-column:1/-1"></div>
      <div class="sxb" id="sx-impchk"></div>
      <div class="sxb" id="sx-safe"></div>
      <div class="sxb" id="sx-prod"><div class="sxt">이 원료 쓴 건기식 제품<a data-go="prod" data-lk data-q="${esc(q)}">전체 보기</a></div><div class="none">불러오는 중…</div></div>
    </div>
    <div class="acts"><button class="p" id="sxspec">${ic("list-check")}공급사 스펙 확인 항목 (엑셀)</button><button data-go="mat" data-q="${esc(q)}">${ic("list-search")}등재 목록 자세히</button></div>
  </div></div>`;
  if (!pop) { kindBox(q, $("#sx-kind")); abroadBox(q, A, $("#sx-abroad")); }
  $("#sxspec").onclick = () => specChecklist(q, A);
  if (window._fromCode && window._fromCode.q === q) { $(".sx h2").parentElement.insertAdjacentHTML("afterend", `<div style="font-size:12.5px;color:var(--ink-3);margin:-4px 0 6px">자재 ${esc(window._fromCode.code)} · ${esc(window._fromCode.name)}</div>`); window._fromCode = null; }
  
  $(".sx h2").nextElementSibling.insertAdjacentHTML("afterbegin", `<button class="abtn" id="sxlink">${ic("link")}링크 복사</button>`);
  $("#sxlink").onclick = () => { const u = pop ? location.href.split("#")[0] + "#card/" + encodeURIComponent(q) : location.href, done = () => { $("#sxlink").innerHTML = ic("check") + "복사됨"; };
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(done, () => { const t = document.createElement("textarea"); t.value = u; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); done(); }); };
  
  $(".sx .sxg").insertAdjacentHTML("afterend", `<div class="srcl">${ic("book-2")}근거 원문 ${srcLinks(["hf", "food", ...(A.ind.length ? ["ind"] : []), "add", "dom"])}</div>`);
  
  const MK = mixKind(q);
  if (MK && (MK.k === "flavor" || MK.k === "color" || (!A.g3.length && !A.ind.length && A.hf[0] !== "bad" && A.food[0] !== "ok"))) { const [big, why, gm, gq] = MIXTXT[MK.k], vd = $(".sx .verdict"); vd.className = "verdict warn"; vd.innerHTML = `${ic("stack-2")}<div><div class="big"><b>${esc(big)}</b></div><div class="why">${esc(why)}${gq ? ` · <a data-go="${gm}" data-q="${esc(gq)}" style="color:inherit;text-decoration:underline;cursor:pointer">${esc(gq)} 기준 보기</a>` : ""}</div></div>`; }
  
  const g1 = $(".sx .sxg .sxb");
  const revs = A.g3.filter(x => x.delay).map(x => [x, revDiff(x.code)]).filter(([, d]) => d.length);
  if (revs.length) g1.insertAdjacentHTML("afterend", `<div class="sxb" style="grid-column:1/-1;border-color:var(--amber)"><div class="sxt">${ic("calendar-event")}규격이 바뀌어요 · ${esc(revs[0][0].delay.when)}<a data-go="rev">전체 개정 보기</a></div>${revs.map(([x, d]) => d.map(z => `<div class="revr"><div><span>지금</span>${esc(z.before)}</div><div><span>바뀜</span><b>${esc(z.after)}</b></div></div>`).join("")).join("")}</div>`);
  
  const indCo = [...new Map((A.ind || []).filter(x => x.co).map(x => [x.co + "|" + x.no, x])).values()].sort((a, b) => String(b.dt).localeCompare(String(a.dt)));
  if (indCo.length) g1.insertAdjacentHTML("afterend", `<div class="sxb"><div class="sxt">개별인정 받은 곳<a data-go="mat" data-q="${esc(A.base || q)}">자세히</a></div>${indCo.slice(0, 5).map(x => `<div class="sxl"><span>${esc(x.co)}</span><span>제${esc(x.no)}호${x.dt ? " · " + esc(String(x.dt).slice(0, 4)) : ""}</span></div>${indDet(x)}`).join("")}${indCo.length > 5 ? `<details class="upd"><summary>나머지 ${indCo.length - 5}곳</summary>${indCo.slice(5).map(x => `<div>${esc(x.co)} · 제${esc(x.no)}호 · ${esc(x.n)}</div>`).join("")}</details>` : ""}<div style="font-size:12px;color:var(--ink-3);margin-top:4px">개별인정 원료는 인정받은 업체(또는 그 업체에서 공급받는 곳)의 원료만 쓸 수 있어요</div></div>`);
  
  const ALT = { q, ours: A.ours || [], dom: null, imp: null };
  const ours = A.ours || [], mats = new Set(ours.map(o => String(o.code))), openPo = PO.filter(r => mats.has(String(r.mat)) && r.d >= "2026-01-01" && r.open > 0);
  if (!OURM.length && RDB) { const L = rdbMatch(expand(q), q), cnt = new Map(); for (const r of L) if (r[12]) { const c = cnt.get(r[12]) || [0, 0]; c[0]++; if (r[1]) c[1]++; cnt.set(r[12], c); } const sups = [...cnt.keys()].sort((a, b) => cnt.get(b)[1] - cnt.get(a)[1] || cnt.get(b)[0] - cnt.get(a)[0]);   $("#sx-ours").innerHTML = `<div class="sxt">${TT("rdb_title", "원료DB")}<a data-go="mat" data-q="${esc(q)}">전체 보기</a></div>` + (L.length ? `<div class="sxl"><span>${L.length.toLocaleString()}건 · 공급사 ${sups.length}곳</span><span>${esc(RDB.asOf.slice(0, 10))}</span></div>` + sups.slice(0, 3).map(n => `<div class="sxl"><span>${rdbCo(n)}</span><span>${cnt.get(n)[0]}건${cnt.get(n)[1] ? " · SAP 등록" : ""}</span></div>`).join("") + (sups.length > 3 ? `<div class="sxl"><span style="color:var(--ink-3)">외 ${sups.length - 3}곳</span></div>` : "") : `<div class="none">원료DB에 없는 원료예요</div>`); } else
  $("#sx-ours").innerHTML = `<div class="sxt">우리 자재${PO.length ? " · 발주" : ""}<a data-go="mat" data-sub="ours" data-q="${esc(q)}">전체 보기</a></div>` + (ours.length ? ours.slice(0, 3).map(o => `<div class="sxl"><span>${esc(o.name)}</span><span>${o.imp ? "수입" : "내자"} ${esc(o.code)}</span></div>`).join("") + (ours.length > 3 ? `<div class="sxl"><span style="color:var(--ink-3)">외 ${ours.length - 3}종</span></div>` : "") +  (PO.length ? `<div class="sxl" style="margin-top:4px"><span>진행 중 발주</span><span>${openPo.length ? `있음 · ${esc(vname(openPo[0].v || ""))}` : "없음"}</span></div>` : "") : `<div class="none">우리 자재에 없는 원료예요 — 신규 원료</div>`);
  if (!OURM.length && !RDB && !PO.length) $("#sx-ours").style.display = "none"; 
  
  { const imr = IMP && IMP.rows ? IMP.rows.filter(x => hitAny(norm(x[2]), T)) : [], byK = {}; imr.forEach(x => { (byK[x[5]] = byK[x[5]] || new Set()).add(x[0]); });
    const nm = (A.base || q) + " " + q, pts = [];
    if (/소고기|우골|우피|소간|돼지|돈피|닭|계육|오리|우유|유청|카제인|초유|버터|치즈|콜라겐|젤라틴|연골|녹용|태반|계란|난황|난백|프로테오글리칸|엘라스틴|밀크(?!씨슬|시슬|티슬)|whey|casein|bovine|porcine|gelatin|collagen/i.test(nm)) pts.push(["동물성(축산물) 원료", "수출국 위생증명서, 소·반추동물 유래면 BSE(광우병) 관련 국가·부위 확인"]);
    if (/어유|오메가|크릴|굴추출|굴분말|^굴|oyster|홍합|조개|새우|게껍질|홍게|대게|상어|연어|참치|멸치|오징어|해삼|전복|키토산|글루코사민|콘드로이친|fish|krill/i.test(nm)) pts.push(["수산물 유래 원료", "수출국 위생증명(해당 국가), 중금속(수은·카드뮴), 알레르기(갑각류·조개류) 표시"]);
    if (/다시마|미역|^김$|김분말|톳|해조|후코이단|알긴산|스피루리나|클로렐라|켈프|kelp|seaweed/i.test(nm)) pts.push(["해조류", "요오드·비소(무기비소) 함량, 중금속"]);
    if (/대두|콩|옥수수|카놀라|유채|면실|사탕무|알팔파|감자|레시틴|이소플라본|덱스트린|올리고당|전분/.test(nm) && !/콩나물/.test(nm)) pts.push(["GMO 대상 작물 유래 가능", "구분유통증명서(IP) 또는 GMO 표시 대상 여부"]);
    if (/유산균|프로바이오틱스|락토|비피도|바실루스|효모|균/.test(nm)) pts.push(["미생물 원료", "균주명·기탁번호, 생균수 규격, 유전자변형 여부"]);
    if (A.pe.length || /잎|뿌리|열매|씨|껍질|추출물|분말/.test(nm)) pts.push(["농산물 유래", "잔류농약(원료별 기준 있으면 그 기준), 원산지 증명"]);
    pts.push(["일본산이면", "방사능 검사 성적, 생산지 증명(수입 제한 지역 확인)"]);
    $("#sx-impchk").innerHTML = `<div class="sxt">수입할 때 확인<a data-go="imp" data-sub="cty" data-q="${esc(q)}">원산국별 보기</a></div>`
      + (Object.keys(byK).length ? Object.entries(byK).map(([k, s]) => `<div class="sxl"><span>${esc(k.replace(/\(.*\)/, ""))}</span><span>${esc([...s].slice(0, 5).join(", "))}${s.size > 5 ? " 외" : ""}</span></div>`).join("") : `<div class="sxl"><span style="color:var(--ink-3)">국가별 수입허용·정밀검사 생략 목록에 따로 없음</span></div>`)
      + pts.map(([a, b]) => `<div class="sxl"><span><b>${esc(a)}</b></span></div><div style="font-size:12px;color:var(--ink-3);margin:-2px 0 4px">${esc(b)}</div>`).join("")
      + `<div style="font-size:11.5px;color:var(--ink-3);margin-top:4px">원료 이름으로 고른 확인 포인트예요. 최종 판단은 수입식품정보마루·관할 지방청</div>`; }
  
  const sf = [...SAFE.recall.map(r => ["회수", r]), ...SAFE.fail.map(r => ["부적합", r])].filter(([k, r]) => safeRaw(k, r, T)).sort((a, b) => String(b[1][0]).localeCompare(String(a[1][0])));
  $("#sx-safe").innerHTML = `<div class="sxt">회수 · 부적합 이력<a data-go="prod" data-sub="recall" data-q="${esc(q)}">전체 보기</a></div>` + (sf.length ? sf.slice(0, 3).map(([k, r]) => `<div class="sxl"><span><span class="tag red">${k}</span> ${esc(r[1])} · ${esc(r[2])}</span><span>${fmtDate(r[0])}</span></div>`).join("") : `<div class="none">최근 이력 없음</div>`);
  
  
  loadForec().then(ok => { if (!ok || !$("#sx-safe")) return; const TE = [...new Set([q, A.base, ...T.map(t => DISP.get(t) || t)].filter(Boolean))]; const hit = [], seen = new Set(); for (let i = 0; i < FOREC.length && hit.length < 30; i++) if (foreHit(i, TE)) { const k = FOREC[i][1] + "|" + FOREC[i][3]; if (!seen.has(k)) { seen.add(k); hit.push(FOREC[i]); } }
    if (hit.length) { const box = $("#sx-safe"); box.querySelector(".none")?.remove(); box.insertAdjacentHTML("beforeend", hit.slice(0, 3).map(x => `<div class="sxl"><span><span class="tag amber">해외 회수</span> ${esc(x[1])} · ${esc(x[3].slice(0, 70))}</span><span>${fmtDate(x[0])}</span></div>`).join("") + (hit.length > 3 ? `<div class="sxl"><span style="color:var(--ink-3)">해외 회수 외 ${hit.length - 3}건</span></div>` : "")); } });
  
  loadForec().then(() => loadImh(() => { if (!IMHN) IMHN = IMHR.map(r => ({ a: norm(`${r.itm}|${r.ko}|${r.en}|${r.raw}`), b: norm(`${r.mc}|${r.xc}|${r.mf}|${r.im}`) }));
    const G = new Map(); for (let i = 0; i < IMHR.length; i++) if (IMHR[i].rw && hitAny(IMHN[i].a, T)) { const r = IMHR[i], k = r.mf + "|" + r.im, g = G.get(k); if (!g || r.dt > g.dt) G.set(k, r); }
    const gs = [...G.values()].sort((a, b) => String(b.dt).localeCompare(String(a.dt))); ALT.imp = gs; renderAlt(ALT, $("#sx-alt"));
    if ($("#sx-imp")) $("#sx-imp").innerHTML = `<div class="sxt">수입 실적 (해외 제조사 → 수입사)<a data-go="imp" data-lk data-q="${esc(q)}">전체 보기</a></div>` + (gs.length ? gs.slice(0, 4).map(r => `<div class="sxl"><span><b>${esc(r.mf)}</b>${foreTag(r.mf)} (${esc(r.mc)}) → ${esc(r.im)}</span><span>${fmtDate(r.dt)}</span></div>`).join("") : `<div class="none">최근 수입 실적 없음</div>`); }));
  
  loadProd(() => { if (!PRODN) PRODN = PRODR.map(r => ({ raw: norm(r.raw), n: norm(r.n), co: norm(r.co) }));
    const idx = []; for (let i = 0; i < PRODR.length; i++) if (hitAny(PRODN[i].raw, T)) idx.push(i);
    if ($("#sx-prod")) $("#sx-prod").innerHTML = `<div class="sxt">이 원료 쓴 건기식 제품<a data-go="prod" data-lk data-q="${esc(q)}">전체 보기</a></div>` + (idx.length ? `<div class="sxl"><span>신고 제품</span><span>업체 ${new Set(idx.map(i => PRODR[i].co)).size}곳</span></div>` + idx.slice(0, 2).map(i => `<div class="sxl"><span>${esc(PRODR[i].n)}</span><span>${esc(PRODR[i].co)}${coLine(PRODR[i].co)}</span></div>`).join("") : `<div class="none">신고 제품 없음</div>`); });
  
  if (await loadDomYears([]) && await loadDomMk()) { await loadDomCo();
    const TK = T.some(t => /[가-힣]/.test(t)) ? T.filter(t => /[가-힣]/.test(t)) : T; 
    const fq = formOf(q), G = new Map(); for (let i = 0; i < DOMMK.length; i++) if (hitAny(DOMMK.N[i], TK)) { const x = DOMMK[i], co = DOMIDX.cos[x[1]], fr = formRank(fq, x[0]), g = G.get(co) || { co, n: x[0], dt: "", live: false, fr: 9 }; if (fr < g.fr || (fr === g.fr && x[2] > g.dt)) { g.dt = x[2]; g.n = x[0]; g.fr = fr; } if (!x[4]) g.live = true; G.set(co, g); }
    const gs = [...G.values()].sort((a, b) => (a.fr - b.fr) || (b.live - a.live) || b.dt.localeCompare(a.dt));
    ALT.dom = gs; renderAlt(ALT, $("#sx-alt"));
    if ($("#sx-dom")) $("#sx-dom").innerHTML = `<div class="sxt">국내 제조업체<a data-go="dom" data-lk data-q="${esc(q)}">전체 보기</a></div>` + (gs.length ? [...gs].sort((a, b) => isOurSup(b.co) - isOurSup(a.co)).slice(0, 4).map(g => `<div class="sxl"><span><b>${coN(g.co, esc(g.co))}</b> ${esc(g.n)}${coLine(g.co)}</span><span>${fmtDate(g.dt)}</span></div>`).join("") : `<div class="none">원료로 보고한 국내 업체 없음${DOMIDX.partial ? ` (자료 받는 중 · ${domProgT()})` : ""}</div>`);
  } else if ($("#sx-dom")) $("#sx-dom").innerHTML = `<div class="sxt">국내 제조업체</div><div class="none">국내식품 자료 받는 중</div>`;
}

function specChecklist(q, A) {
  const rows = [], add = (g, item, std, src) => rows.push([g, item, std, src, "", "", ""]);
  add("사용 가부", "식품원료", A.food[2], A.food[3]); add("사용 가부", "건강기능식품 원료", A.hf[2], A.hf[3]);
  A.g3.forEach(x => { add("고시형 규격", "기능성분(지표성분) 함량", one(x.content || ""), `건기식 공전 제3. ${x.code}`); String(x.spraw || "").split(/\n|(?=\(\d+\))/).map(s => s.trim()).filter(Boolean).forEach(s => add("고시형 규격 (원료성 제품)", s.split(/[:：—]/)[0].trim(), s, `건기식 공전 제3. ${x.code}`)); if (x.intake) add("고시형 규격", "일일섭취량", one(x.intake), `건기식 공전 제3. ${x.code}`); if (x.delay) add("개정 예정", "시행 예정 개정", `${x.delay.no} ${x.delay.when}`, "건기식 공전"); });
  A.ind.slice(0, 5).forEach(r => add("개별인정", r.n, `인정번호 ${r.no}${r.co ? " · " + r.co : ""}`, "기능성 원료 인정현황"));
  add("공통 규격", "납", "1.0 mg/kg 이하 (개별 규격 없을 때)", "건기식 공전 제2. 공통 기준"); add("공통 규격", "카드뮴", "0.3 mg/kg 이하 (개별 규격 없을 때)", "건기식 공전 제2. 공통 기준");
  A.pe.slice(0, 60).forEach(r => add("잔류농약", `${r.ko}${r.en ? " (" + r.en + ")" : ""}`, `${r.v} mg/kg (${r.food})`, "식품공전 [별표 4]"));
  if (!A.pe.length) add("잔류농약", "농약 잔류", "원료별 기준 없음 — 식품 일반 기준(0.01 mg/kg 일률기준 등) 적용", "식품공전");
  add("서류", "COA (시험성적서)", "로트별", ""); add("서류", "원산지·제조원 확인", "", ""); add("서류", "알레르기 유발물질", "", "");
  saveBlob(`공급사스펙확인_${q}_${localYMD()}.xlsx`, makeXlsx([{ name: "스펙 확인", head: ["구분", "항목", "공전 기준", "근거", "공급사 스펙", "COA 값", "적합 여부"], rows }]));
}

function homePreview(scope, q) {
  const box = $("#hpv"); if (!box) return;
  q = String(q || "").trim(); if (!q || (q.length < 2 && !/[가-힣]/.test(q))) { box.innerHTML = ""; fitUp(); return; }
  const more = (n, lab) => `<button class="pvgo" data-pvgo="1">${lab} ${ic("arrow-right")}</button>`;
  const list = (rows, lab) => { box.innerHTML = rows.length ? `<div class="hpv">${rows.slice(0, 5).map(r => `<div class="pvr">${r}</div>`).join("")}${more(rows.length, `${lab} ${rows.length > 5 ? "전체 " + rows.length.toLocaleString() + "건 " : ""}보기`)}</div>` : `<div class="hpv"><div class="pvr" style="color:var(--ink-3)">찾은 게 없어요 — 다른 이름(영문·학명)으로 쳐 보세요</div></div>`; fitUp(); };
  if (scope === "card" || scope === "mat" || scope === "spec" || scope === "add" || scope === "pest") {
    if (/^\d{8}$/.test(q)) { box.innerHTML = `<div class="hpv"><div class="pvr">자재코드 ${esc(q)} — Enter로 이 자재의 통합 결과를 열어요</div></div>`; return; }
    const A = analyzeMat(q);
    if (scope === "card") {
      const BAS = basisOf(A, q), ours = (A.ours || []).filter(o => !o.end).length;
      const food = BAS.warn && A.food[0] !== "bad" ? ["amber", "부위 확인 필요"] : A.food[0] === "ok" ? ["green", "사용 가능"] : A.food[0] === "warn" ? ["amber", "제한적 사용 — 부위·조건 확인"] : A.food[0] === "info" ? ["violet", "식품첨가물 — 첨가물 기준대로"] : A.food[0] === "bad" ? ["red", "사용 불가"] : ["gray", "식품원료 목록에 없음"];
      const hf = A.hf[0] === "bad" ? ["red", "제조에 쓸 수 없음"] : A.g3.length ? ["green", `고시형 (제3. ${A.g3[0].code}) — 규격 맞추면 사용`] : A.ind.length ? ["amber", `개별인정 — 인정받은 업체·규격만 (${A.ind.length}건)`] : ["gray", "기능성 원료 아님"];
      const T = A.qs || [], since = new Date(Date.now() - 365 * 86400e3).toISOString().slice(0, 10);
      const safeN = window.SAFE ? [...SAFE.recall, ...SAFE.fail].filter(x => x[0] >= since && T.some(t => t.length >= 2 && norm(x[1]).includes(t))).length : 0;
      const rev = A.g3.find(x => x.delay);
      const ext = [ours ? `우리 자재 ${ours}` : "", rev ? `<b style="color:var(--amber)">${esc(rev.delay.when.replace(/부터 시행/, ""))}부터 규격 바뀜</b>` : "", safeN ? `<b style="color:var(--red)">최근 1년 회수·부적합 ${safeN}건</b>` : ""].filter(Boolean);
      const om = (A.ours || []).filter(o => !o.end);
      const hfS = A.hf[0] === "bad" ? ["red", "건기식 제조 불가"] : A.g3.length ? ["green", "건기식 고시형 " + A.g3[0].code] : A.ind.length ? ["amber", "건기식 개별인정 " + A.ind.length + "건"] : ["gray", "건기식 기능성 원료 아님"];
      box.innerHTML = `<div class="hpv"><div class="pvt"><b>${esc(q)}</b><span class="tag ${food[0]}">국내 식품 ${esc(food[1])}</span><span class="tag ${hfS[0]}">${esc(hfS[1])}</span><button class="pvgo" data-pvgo="1" style="margin:0 0 0 auto">통합 결과 ${ic("arrow-right")}</button></div>
        ${BAS.warn ? `<div class="pvr" style="color:var(--amber);white-space:normal">${BAS.warn}</div>` : ""}
        ${BAS.line ? `<div class="pvr m">근거 · ${BAS.line}</div>` : ""}
        ${om.length ? `<div class="pvr"><span class="m">우리 자재</span> ${om.slice(0, 8).map(o => `<span class="code" title="${esc(o.name)}">${esc(o.code)}</span>`).join(" · ")}${om.length > 8 ? ` <span class="m">외 ${om.length - 8}</span>` : ""}</div>` : ""}
        ${ext.filter(x => !/^우리 자재/.test(x)).length ? `<div class="pvr">${ext.filter(x => !/^우리 자재/.test(x)).join(" · ")}</div>` : ""}</div>`; fitUp(); return;
    }
    if (scope === "mat") return list(Object.values(A.L).flat().map(r => `<b>${esc(r.name)}</b> <span class="m">${esc(r.latin || "")}${r.part ? " · " + esc(r.part) : ""}</span>`), "등재 확인");
    if (scope === "spec") return list(A.g3.map(x => `<b>${esc(x.name)}</b> <span class="m">제3. ${esc(x.code)}${x.intake ? " · " + esc(String(x.intake).slice(0, 40)) : ""}</span>`), "규격");
    if (scope === "add") return list(A.add.map(x => `<b>${esc(x.n)}</b> <span class="m">${esc(x.cat || "")}</span>`), "첨가물");
    if (scope === "pest") { const fs = [...new Set(A.pe.map(r => r.food))]; return list(fs.map(f => `<b>${esc(f)}</b> <span class="m">농약 ${A.pe.filter(r => r.food === f).length}종 기준</span>`), "잔류농약"); }
  }
  const lab = { dom: "국내식품", prod: "건기식 제품", imp: "수입", law: "원문" }[scope] || "";
  box.innerHTML = `<div class="hpv"><div class="pvr">Enter를 누르면 ${esc(lab)}에서 "${esc(q)}"을(를) 찾아요</div></div>`; fitUp();
}

function fitUp() {
  
  const hero = $(".t-hero"), tile = $(".t-up"), L = $(".uplist"), um = $("#upmore"); if (!hero || !tile || !L || L.classList.contains("open")) return;
  tile.style.minHeight = ""; const rows = [...L.querySelectorAll(".row")]; rows.forEach(x => x.style.display = "none"); if (um) um.style.display = "";
  const H = hero.offsetHeight; let k = 0;
  while (k < rows.length) { rows[k].style.display = "flex"; if (k === rows.length - 1 && um) um.style.display = "none"; if (tile.scrollHeight > H + 1) { rows[k].style.display = "none"; if (um) um.style.display = ""; break; } k++; }
  if (um) um.innerHTML = `${ic("chevron-down")}나머지 ${rows.length - k}개 더 보기`;
  tile.style.minHeight = H + "px";
}
if (!window._fitUpR) { window._fitUpR = 1; window.addEventListener("resize", deb(() => fitUp(), 150)); }
function vHomeOld(v) {
  const ups = ITEMS.filter(x => x.delay);
  const upRow = x => `<button class="row" data-go="rev" data-q="${esc(x.code)}" title="지금과 바뀔 내용 보기"><span class="c">${esc(x.code)}</span><span class="n">${esc(x.name)}</span><span class="d">${esc(x.delay.when.replace(/일부터 시행/, "").replace(/(\d{4})년\s*(\d+)월\s*(\d+)/, "$1.$2.$3"))}~</span></button>`;
  const upHtml = ups.length ? `<div class="uplist">${ups.map(upRow).join("")}</div>${ups.length > 4 ? `<button class="upmore" id="upmore">${ic("chevron-down")}나머지 ${ups.length - 4}개 더 보기</button>` : ""}` : `<div style="font-size:14px">시행 전인 개정 조항이 없어요.</div>`;
  let scope = store.get("pg_scope2") || "card"; if (!SCOPES.some(s => s[0] === scope)) scope = "card";
  const rc = getRecent();
  const L = window.LATEST || {};
  const latestTile = (cls, icon, title, sub, rows, go, empty) => `<section class="tile t-new ${cls}"><h3>${ic(icon)}${title}<small>${sub}</small><button class="all" data-go="${go}">${ic("arrow-right")}</button></h3>${rows.length ? rows.join("") : `<div class="e">${empty}</div>`}</section>`;
  const domRows = (L.dommk || []).slice(0, 6).map(r => `<button class="nrow" data-go="dom" data-q="${esc(r[0])}"><span class="n">${esc(r[0])}</span><span class="m">${coN(r[1], esc(r[1]))} · ${esc(r[3] || "")}</span><span class="d">${fmtDate(r[2])}</span></button>`);
  const prodRows = (L.prod || []).map(r => `<button class="nrow" data-go="prod" data-sub="n" data-q="${esc(r[0])}"><span class="n">${esc(r[0])}</span><span class="m">${esc(r[1])} · ${esc(r[3] || "")}</span><span class="d">${fmtDate(r[2])}</span></button>`);
  const imhRows = (L.imh || []).map(r => `<button class="nrow" data-go="imp" data-q="${esc(r[2])}"><span class="n">${esc(r[2])}<em class="tag ${r[0] === "건기식" ? "green" : r[0] === "첨가물" ? "violet" : "sky"}">${esc(r[0])}</em></span><span class="m">${esc(r[3])} · ${esc(r[5] || "")}</span><span class="d">${fmtDate(r[1])}</span></button>`);
  v.innerHTML = `<div class="bento">
    <section class="tile t-hero"><h2 class="htitle">무엇을 찾을까요?</h2>
      <div class="scopes" id="hscope">${SCOPES.map(([k, n]) => `<button data-k="${k}" aria-selected="${k === scope}">${n}</button>`).join("")}</div>
      <form id="hf">${ic("search")}<input id="hbig" placeholder="${esc(({ card: "원료명 · 영문명 · 학명 · 자재코드" })[scope] || "원료명 · 영문명 · 학명")}" autocomplete="off"><button type="submit">조회</button></form><div id="hpv"></div>
      ${rc.length ? `<div class="hrecent"><span>${ic("history")}최근</span>${rc.slice(0, 10).map(q => `<button data-go="mat" data-q="${esc(q)}" title="${esc(q)}">${esc(q)}</button>`).join("")}</div>` : ""}</section>
    <section class="tile t-up"><h3 class="h3go" data-go="rev" title="지금과 바뀔 내용 전체 보기">${ic("calendar-event")}곧 시행되는 개정<small>${ups.length}개 원료</small>${ic("chevron-right")}</h3>${upHtml}<div class="foot2">시행일 전까지는 종전 규정 · <button class="lnk2" data-go="law" data-sub="rev">개정 이력</button></div></section>
    ${latestTile("rose", "building-factory-2", "최근 나온 국내 원료 제품", "추출물·농축액·분말 · 품목제조보고", domRows, "dom", "국내식품 데이터가 아직 없어요.")}
    ${latestTile("sky", "truck-delivery", "최근 수입된 원료", L.asOfImh ? `수입 실적 원료성 · ${esc(L.asOfImh)} 기준` : "", imhRows, "imp", "수입이력 데이터가 아직 없어요.")}
    ${mineTile()}
  </div>
  <div class="foot">원문을 찾아 보여주는 페이지예요 · 최종 판단 전 국가법령정보센터·식품안전나라 원문 확인${TT("contact", "")}</div>`;
  const PH = { card: "원료명 · 영문명 · 학명 · 자재코드", mat: "원료명 · 영문명 · 학명", spec: "고시형 원료명 · 성분", dom: "제품명 · 업체명", prod: "원재료명 · 제품명 · 업체명", imp: "원료명 · 제품명", pest: "식품명 (홍삼, 녹차…)", add: "첨가물명", law: "원문에서 찾을 말" };
  const setScope = k => { scope = k; store.set("pg_scope2", k); $$("#hscope button").forEach(b => b.setAttribute("aria-selected", b.dataset.k === k)); $("#hbig").placeholder = PH[k]; $("#hbig").focus(); };
  $$("#hscope button").forEach(b => b.onclick = () => { setScope(b.dataset.k); homePreview(scope, $("#hbig").value); });
  $("#hbig").addEventListener("input", deb(() => { const h = $("#hbig"); if (h) homePreview(scope, h.value); }, 300)); requestAnimationFrame(() => fitUp());
  $("#hpv").addEventListener("click", e => { if (e.target.closest("[data-pvgo]")) $("#hf").requestSubmit(); });
  $("#hbig").placeholder = PH[scope];
  $("#hf").onsubmit = e => { e.preventDefault(); const q = $("#hbig").value.trim(); if (!q) return; if (scope === "card" || scope === "mat") pushRecent(q); scope === "law" ? go("law", q, "search") : go(scope === "card" ? "mat" : scope, q); };  
  const um = $("#upmore"); if (um) um.onclick = () => { const l = $(".uplist"); l.classList.toggle("open"); if (l.classList.contains("open")) { l.querySelectorAll(".row").forEach(x => x.style.display = "flex"); um.innerHTML = `${ic("chevron-up")}접기`; } else fitUp(); };
  setTimeout(() => $("#hbig")?.focus(), 0);
}



const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), d = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(d);
    const lh = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, d.length, 4], [22, d.length, 4], [26, nm.length, 2], [28, 0, 2]].forEach(([o, v, s]) => s === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true));
    parts.push(new Uint8Array(lh.buffer), nm, d);
    const ch = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, d.length, 4], [24, d.length, 4], [28, nm.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, s]) => s === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true));
    central.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + d.length;
  }
  const cs = central.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function makeXlsx(sheets) {
  const x = s => String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const col = i => { let s = ""; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const used = new Set(), sname = n => { let b = String(n).replace(/[\[\]:*?\/\\]/g, " ").slice(0, 31) || "Sheet", s = b, k = 2; while (used.has(s)) s = b.slice(0, 28) + " " + k++; used.add(s); return s; };
  const sh = sheets.map((s, i) => ({ ...s, nm: sname(s.name), id: i + 1 }));
  const sheetXml = s => {
    const all = [s.head, ...s.rows];
    const w = s.head.map((h, ci) => Math.min(55, Math.max(10, ...all.slice(0, 200).map(r => Math.max(...String(r[ci] ?? "").split(/\n/).map(l => [...l].reduce((a, c) => a + (/[가-힣ㄱ-ㅎ]/.test(c) ? 1.8 : 1.05), 0))) + 2))));
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((v, i) => `<col min="${i + 1}" max="${i + 1}" width="${v.toFixed(1)}" customWidth="1"/>`).join("")}</cols><sheetData>${all.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => `<c r="${col(ci)}${ri + 1}" t="inlineStr" s="${ri === 0 ? 1 : 2}"><is><t xml:space="preserve">${x(v)}</t></is></c>`).join("")}</row>`).join("")}</sheetData>${s.rows.length ? `<autoFilter ref="A1:${col(s.head.length - 1)}${s.rows.length + 1}"/>` : ""}</worksheet>`;
  };
  return zipStore([
    { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sh.map(s => `<Override PartName="/xl/worksheets/sheet${s.id}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
    { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: "xl/workbook.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sh.map(s => `<sheet name="${x(s.nm)}" sheetId="${s.id}" r:id="rId${s.id}"/>`).join("")}</sheets></workbook>` },
    { name: "xl/_rels/workbook.xml.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sh.map(s => `<Relationship Id="rId${s.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${s.id}.xml"/>`).join("")}<Relationship Id="rId${sh.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: "xl/styles.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="맑은 고딕"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F3B30"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>` },
    ...sh.map(s => ({ name: `xl/worksheets/sheet${s.id}.xml`, data: sheetXml(s) }))
  ]);
}
function saveBlob(name, blob) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }


document.addEventListener("click", async e => { const a = e.target.closest && e.target.closest(".fskno"); if (!a) return; e.preventDefault(); const no = a.dataset.no;
  try { await navigator.clipboard.writeText(no); } catch (x) { const ta = document.createElement("textarea"); ta.value = no; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (y) {} ta.remove(); }
  window.open("https://www.foodsafetykorea.go.kr/portal/specialinfo/searchInfoProduct.do?menu_grp=MENU_NEW04&menu_no=2815", "_blank", "noopener");
  let t = document.getElementById("fsktoast"); if (!t) { t = document.createElement("div"); t.id = "fsktoast"; t.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#16302a;color:#fff;padding:10px 16px;border-radius:10px;font-size:13.5px;z-index:9999;box-shadow:0 6px 20px rgba(0,0,0,.2)"; document.body.appendChild(t); }
  t.innerHTML = "품목보고번호 <b>" + no + "</b> 복사했어요 — 식품안전나라 <b>품목보고번호</b> 칸에 붙여넣고 검색하세요"; t.style.display = "block"; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = "none", 6000); });

document.addEventListener("click", async e => {
  const tr = e.target.closest && e.target.closest("tr.dmrow"); if (!tr || e.target.closest(".fskno, a, button, input, select")) return;
  const nx = tr.nextElementSibling; if (nx && nx.classList.contains("dmdet")) { nx.remove(); tr.classList.remove("open"); return; }
  const no = tr.dataset.no, dt = String(tr.dataset.dt || ""), src = tr.dataset.src, y = dt.slice(0, 4), cols = tr.children.length;
  const det = document.createElement("tr"); det.className = "dmdet"; det.innerHTML = `<td colspan="${cols}" style="background:var(--bg-2,#f7f8f7)"><div style="padding:6px 4px;font-size:13px;color:var(--ink-3)">불러오는 중…</div></td>`; tr.after(det); tr.classList.add("open");
  const rows = []; let co = "";
  if (src === "건기") {
    await new Promise(res => loadProd(res)); const p = PRODR.find(x => String(x.no) === no);
    if (p) { co = p.co; rows.push(["제품명", p.n], ["분류", "건강기능식품"], ["제형", p.shp], ["신고일", fmtDate(p.dt)], ["원재료", p.raw], ["기능성", p.f]); }
  } else {
    const A = DOMY[y]; const i = A ? A.findIndex(o => String(o.no) === no) : -1; const o = i >= 0 ? A[i] : null;
    let raw = "";
    if (o && (DOMIDX.rawYears || []).includes(y)) { await loadDomRaw([y]); raw = A.raw ? A.raw[i] || "" : ""; }
    if (o) { co = o.co; rows.push(["제품명", o.n], ["품목유형", o.t], ["보고일", fmtDate(o.dt)], ["소비기한", o.life], ["생산 종료", o.end ? "예 (생산 종료)" : "아니오"], ["용도", o.use],
      ["원재료", raw ? raw + (raw.length >= 199 ? " …(앞부분)" : "") : ((DOMIDX.rawYears || []).includes(y) ? "원재료 자료에 없음" : "원재료는 최근 10년 보고분만 있어요")]); }
  }
  const ci = co ? coInfo(co) : null;
  if (co) rows.push(["업체", co + (ci ? ` — ${ci[0] || ""}` : "")], ["업종 · 허가일", ci ? [ci[1], ci[2] ? fmtDate(ci[2]) + " 허가" : ""].filter(Boolean).join(" · ") : ""]);
  const pen = co ? coPen(co) : null;
  det.firstElementChild.innerHTML = `<div style="padding:6px 4px 10px"><div class="rows">${rows.filter(r => r[1] && String(r[1]).trim()).map(([k, v]) => `<div class="r"><div class="k">${esc(k)}</div><div class="v" style="white-space:pre-wrap">${esc(v)}</div></div>`).join("")}
    ${pen ? `<div class="r"><div class="k">행정처분</div><div class="v">${pen.map(x => esc(fmtDate(x[0]) + " " + x[1] + " — " + x[2])).join("<br>")}</div></div>` : ""}</div>
    <div style="font-size:12.5px;color:var(--ink-3);margin-top:6px">품목보고번호 <a class="fskno" data-no="${esc(no)}">${esc(no)}</a> — 누르면 복사하고 식품안전나라를 열어요 · 식품안전나라 ${src === "건기" ? "건강기능식품 품목제조신고(C003)" : "식품(첨가물)품목제조보고(I1250·C002)"} 자료</div></div>`;
});
async function copyText(t, btn) {
  try { await navigator.clipboard.writeText(t); } catch (e) { const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e2) {} ta.remove(); }
  if (btn) { const o = btn.innerHTML; btn.innerHTML = `${ic("check")}복사됨`; btn.classList.add("on"); setTimeout(() => { btn.innerHTML = o; btn.classList.remove("on"); }, 1200); }
}
const COPY = {}; let copySeq = 0;
const copyBtn = t => "";  

const OURM = window.OURMAT ? window.OURMAT.rows.map(r => ({ code: r[0], name: r[1], co: r[2], imp: r[3], end: r[4], hay: r[5], en: r[6] || "", sap: r[7] || "", type: r[8] || "", made: r[9] || "" })) : [];
let OURN = null;
let OURW = null;
 
const codeName = q => { if (!/^\d{8}$/.test(q) || !OURM.length) return null; const o = OURM.find(x => String(x.code) === q); if (!o) return null; const nm = String(o.name).replace(/^\s*\([^)]*\)\s*/, "").split(/[\/+=]/)[0].replace(/\([^)]*\)|\[[^\]]*\]/g, "").trim(); return { o, nm: nm || o.name }; };
let SUPBYC = null; 
 
const supSMOf = c => { supOfCode(c); return SUPSM.get(String(c)) || { s: [], m: [] }; }; let SUPSM = new Map();
const supOfCode = c => { if (!window.SUPM) return []; if (!SUPBYC) { SUPBYC = new Map(); for (const r of SUPM.rows) for (const [mc] of (r[5] || [])) { const L = SUPBYC.get(mc) || []; L.push(`${r[1]}${vcode(r[0])} · ${r[2]}`); SUPBYC.set(mc, L); const x = SUPSM.get(mc) || { s: [], m: [] }, nm = `${r[1]}${vcode(r[0])}`; if (/공급/.test(r[2]) && !x.s.includes(nm)) x.s.push(nm); if (/제조/.test(r[2]) && !x.m.includes(nm)) x.m.push(nm); SUPSM.set(mc, x); } } return SUPBYC.get(String(c)) || []; };
 
let OURL_OPEN = ""; document.addEventListener("toggle", e => { const d = e.target; if (d.classList && d.classList.contains("ourl")) OURL_OPEN = d.open ? d.dataset.k : ""; }, true);
const ourLine = (q, cn, flat) => { if (!OURM.length && RDB && !cn) return rdbLine(q);   const L = cn ? [cn.o] : ourMatch(expand(q)).filter(o => !o.end); if (!L.length) return "";
  const sup = !!window.SUPM, one = s => esc(String(s || "—").replace(/\s+/g, " ").trim());
  const TB = () => `<div class="tw"><table class="t ourt"><thead><tr><th>원료코드</th><th>자재명</th><th>구분</th><th>원산국</th>${sup ? "<th>공급업체</th><th>제조업체</th>" : ""}<th>등록일</th></tr></thead><tbody>${L.map(o => { const S = sup ? supSMOf(o.code) : null, co = L2 => L2.length ? L2.map(x => `<div class="oco">${esc(x)}</div>`).join("") : "—"; return `<tr class="clk" data-go="mat" data-q="${esc(matQuery(o.name))}"><td class="code">${esc(o.code)}</td><td title="${esc(o.name)}">${one(o.name)}</td><td>${o.imp ? "수입" : "내자"}</td><td>${one(o.co)}</td>${sup ? `<td>${co(S.s)}</td><td>${co(S.m)}</td>` : ""}<td>${one(o.made)}</td></tr>`; }).join("")}</tbody></table></div>`;
  if (flat) return `<div class="ourl ourflat"><div class="ofh">${ic("package")}<b>우리 자재 ${L.length}</b><small>SAP ${esc(window.OURMAT.asOf || "")} 기준 · 단종 제외</small></div>${TB()}</div>`;
  return `<details class="ourl" data-k="${esc(q)}"${OURL_OPEN === q ? " open" : ""}><summary>${ic("package")}<b>${cn ? `원료코드 ${esc(q)} → ${esc(cn.nm)}` : `우리 자재 ${L.length}`}</b><span class="ois">${L.map(o => `<span class="mcode" title="${esc(o.name)}">${esc(o.code)}</span>`).join("")}</span><span class="oiv">자세히 ${ic("chevron-down")}</span></summary>
    <div class="tw"><table class="t ourt"><thead><tr><th>원료코드</th><th>자재명</th><th>구분</th><th>원산국</th>${sup ? "<th>공급업체</th><th>제조업체</th>" : ""}<th>등록일</th></tr></thead><tbody>${L.map(o => { const S = sup ? supSMOf(o.code) : null, co = L2 => L2.length ? L2.map(x => `<div class="oco">${esc(x)}</div>`).join("") : "—"; return `<tr class="clk" data-go="mat" data-q="${esc(matQuery(o.name))}"><td class="code">${esc(o.code)}</td><td title="${esc(o.name)}">${one(o.name)}</td><td>${o.imp ? "수입" : "내자"}</td><td>${one(o.co)}</td>${sup ? `<td>${co(S.s)}</td><td>${co(S.m)}</td>` : ""}<td>${one(o.made)}</td></tr>`; }).join("")}</tbody></table></div></details>`; };
function ourMatch(qs) {
  if (!OURM.length) return [];
  if (!OURN) OURN = OURM.map(o => norm(o.hay));
  const ts = qs.filter(t => t.length >= 2);
  if (!OURW) OURW = OURM.map(o => " " + String(o.hay || "").toLowerCase().replace(/[^a-z0-9가-힣]+/g, " ") + " ");
  const short = t => /^[a-z0-9]+$/.test(t) && t.length < 5; 
  const one = qs.filter(t => /^[가-힣]$/.test(t)); 
   
  const lat = t => /^[a-z0-9][a-z0-9 .\-]*$/i.test(t), lw = t => " " + t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const hit = OURM.filter((o, i) => ts.some(t => short(t) ? OURW[i].includes(" " + t + " ") : lat(t) ? OURW[i].includes(lw(t)) : OURN[i].includes(t)) || one.some(t => OURW[i].includes(" " + t)));
  return hit.sort((a, b) => (a.end - b.end) || (b.imp - a.imp) || a.name.localeCompare(b.name));
}

const RDB = window.RDB || null; let RDBN = null, RDBW = null;
 
function rdbMatch(qs, q0) {
  if (!RDB) return [];
  const c = String(q0 || "").trim().toUpperCase();
  if (/^K?\d{8}$/.test(c)) return RDB.rows.filter(r => r[0].toUpperCase() === c || r[1] === c.replace(/^K/, ""));
  if (!RDBN) RDBN = RDB.rows.map(r => norm(r[3] + "|" + r[4]));
  if (!RDBW) RDBW = RDB.rows.map(r => " " + (r[3] + " " + r[4]).toLowerCase().replace(/[^a-z0-9가-힣]+/g, " ") + " ");
  const ts = qs.filter(t => t.length >= 2), one = qs.filter(t => /^[가-힣]$/.test(t));
  const short = t => /^[a-z0-9]+$/.test(t) && t.length < 5, lat = t => /^[a-z0-9][a-z0-9 .\-]*$/i.test(t), lw = t => " " + t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const hit = RDB.rows.filter((r, i) => ts.some(t => short(t) ? RDBW[i].includes(" " + t + " ") : lat(t) ? RDBW[i].includes(lw(t)) : RDBN[i].includes(t)) || one.some(t => RDBW[i].includes(" " + t)));
  return hit.sort((a, b) => String(b[24] || "").localeCompare(String(a[24] || "")) || a[3].localeCompare(b[3]));  
}
const rdbSame = (a, b) => { a = norm(a); b = norm(b); return !!a && !!b && (a === b || (Math.min(a.length, b.length) >= 5 && (a.includes(b) || b.includes(a)))); };
const rdbBlack = n => RDB && n ? RDB.black.filter(x => rdbSame(x[1], n)) : [];
const rdbCo = n => n ? `<button class="rdbco" data-rdbco="${esc(n)}" title="연락처 보기">${esc(n)}</button>${rdbBlack(n).length ? '<span class="rdbbl" title="원료DB 블랙리스트에 있는 업체">주의</span>' : ""}` : "—";
const rdbAt = w => { if (!RDB || !window.SUPM || SUPM.src !== "rdb" || !w) return ""; const n = String(Array.isArray(w) ? w[0] : w).split("\n")[0].split(" · ")[0].replace(/\s*\([^)]*\)\s*$/, "").trim();   return n ? ` data-rdbco="${esc(n)}" style="cursor:pointer"` : ""; };  
const rdbCp = v => v ? `<span class="rdbcp" data-cp="${esc(v)}" title="누르면 복사">${esc(v)}</span>` : "";  
const RDBTH = '<th>K코드</th><th>원료명(국문)</th><th>단가</th><th>Incoterms</th><th>MOQ</th><th class="rdbsort" data-rdbsort title="누르면 최신순 ↔ 오래된순">견적일 <span>▼</span></th><th>공급사</th><th>제조사</th>';
const rdbTr = (r, co) => `<tr data-d="${esc(r[24] || "")}"><td class="code">${r[0] ? rdbCp(r[0]) : "—"}${r[1] ? `<div class="rdbsap">SAP ${rdbCp(r[1])}</div>` : ""}</td><td><b>${esc(r[3])}</b>${r[6] ? `<div class="rdben">${esc(r[6])}</div>` : ""}</td><td>${r[22] ? `${esc(r[21] || "")} ${esc(r[22])}` : "—"}</td><td>${esc(r[23] || "—")}</td><td>${esc(r[9] || "—")}</td><td>${esc(r[24] || "—")}</td><td>${co(r[12])}</td><td>${co(r[13])}</td></tr>`;
const rdbLine = (q, q0) => { if (!RDB) return ""; const L = rdbMatch(expand(q), q0 || q); if (!L.length) return ""; const MAX = 150, sups = new Set(L.map(r => r[12]).filter(Boolean));
  return `<details class="ourl rdb" data-k="${esc(q)}"${OURL_OPEN === q ? " open" : ""}><summary>${ic("database")}<b>원료DB ${L.length.toLocaleString()}건 · 공급사 ${sups.size}곳</b><span class="ois">${[...new Set(L.map(r => r[0]).filter(Boolean))].slice(0, 12).map(k => `<span class="mcode">${esc(k)}</span>`).join("")}</span><span class="oiv">자세히 ${ic("chevron-down")}</span></summary>
    <div class="rdbsub">${TT("rdb_src", "원료DB · ")}${esc(RDB.asOf)} 저장본 · 업체명을 누르면 연락처</div><div class="tw"><table class="t ourt rdbt"><thead><tr>${RDBTH}</tr></thead><tbody>${L.slice(0, MAX).map(r => rdbTr(r, rdbCo)).join("")}</tbody></table></div>${L.length > MAX ? `<div class="note gray" style="margin-top:6px">앞 ${MAX}건만 보여요. 원료명을 더 자세히 넣어 보세요.</div>` : ""}</details>`; };
let rdbD = null;
function rdbContact(name) {
  const mine = RDB.rows.filter(r => rdbSame(r[12], name) || rdbSame(r[13], name)), ppl = new Map();
  const mine2 = [...mine].sort((a, b) => String(b[24] || "").localeCompare(String(a[24] || "")));  
  for (const r of mine2) if (rdbSame(r[12], name) && (r[14] || r[15] || r[16])) { const em = String(r[16] || "").replace(/[<>\s]/g, "").toLowerCase(), k = em || String(r[14]).toLowerCase(); const x = ppl.get(k) || { pic: r[14], tel: r[15], mail: em, own: new Set(), mats: new Set() }; if (String(r[14]).length > String(x.pic).length) x.pic = r[14]; if (!x.tel && r[15]) x.tel = r[15]; if (r[18]) x.own.add(r[18]); x.mats.add(r[3]); if (!x.d) x.d = r[24]; ppl.set(k, x); }
  const pfM = RDB.prof.filter(p => rdbSame(p[0], name)), pfV = RDB.prof.filter(p => !rdbSame(p[0], name) && rdbSame(p[10], name)), pf = [...pfM, ...pfV], bl = rdbBlack(name), mats = [...new Set(mine.map(r => r[3]))];
  const mail = m => m ? `${rdbCp(m)} <a href="mailto:${esc(m)}" title="메일 쓰기">✉</a>` : "", line = (a, b, c) => [a ? esc(a) : "", rdbCp(b), mail(c)].filter(Boolean).join(" · ") || "—";
  const h = `<div class="rdbdh"><b>${esc(name)}</b><button class="abtn" data-x>닫기</button></div>
    ${bl.map(x => `<div class="note red" style="margin:8px 0">${ic("alert-triangle")}<div><b>블랙리스트</b> · ${esc(x[2])} ${x[3] ? "(" + esc(x[3]) + ")" : ""}<br>${esc(x[4])}<br>${esc(x[5])}</div></div>`).join("")}
    ${ppl.size ? (() => { const x = [...ppl.values()][0]; return `<h4>최근 컨택 포인트</h4><div class="rdbp"><div>${line(x.pic, x.tel, x.mail)}</div><small>${x.d ? "최근 견적 " + esc(x.d) + " · " : ""}${x.own.size ? TT("rdb_owner", "담당 ") + esc([...x.own][0]) : ""}</small></div>`; })() : ""}
    ${!ppl.size && pfV.length ? (() => { const vc = new Map(); for (const p of pfV) { const em = String(p[15] || "").replace(/[<>\s]/g, "").toLowerCase(), k = em || String(p[13]).toLowerCase(); if (k && !vc.has(k)) vc.set(k, [p[13], p[14], em]); } return `<h4>공급사로 등록된 업체 프로파일 · ${esc(pfV[0][9] || "")}</h4><div class="rdbp">${[...vc.values()].map(v => `<div>${line(...v)}</div>`).join("") || "<div>—</div>"}<small>대리하는 제조사 ${pfV.length}곳: ${esc(pfV.map(p => p[0] + (p[1] ? " (" + p[1] + ")" : "")).join(", "))}</small></div>`; })() : ""}
    ${(ppl.size ? [] : pfM).map(p => `<h4>업체 프로파일 ${p[9] ? "· " + esc(p[9]) : ""}</h4><div class="rdbp"><div><b>제조사</b> ${esc(p[0] || "—")}${p[1] ? " (" + esc(p[1]) + ")" : ""}${p[3] ? " · 브랜드 " + esc(p[3]) : ""}</div><div>${line(p[5], p[6], p[7])}</div>${p[10] ? `<div style="margin-top:4px"><b>공급사</b> ${esc(p[10])}${p[11] ? " · 독점 " + esc(p[11]) : ""}</div><div>${line(p[13], p[14], p[15])}</div>` : ""}${p[4] ? `<small>${esc(p[4])}</small>` : ""}${p[8] ? `<small>전시회 ${esc(p[8])}</small>` : ""}</div>`).join("")}
    ${!ppl.size && !pf.length ? '<div class="none">원료DB에 연락처가 없어요.</div>' : ""}
    <h4>원료DB의 이 업체 원료 ${mine2.length}건 (${mats.length}종)</h4><div class="tw rdbdt"><table class="t ourt rdbt"><thead><tr>${RDBTH}</tr></thead><tbody>${mine2.map(r => rdbTr(r, n => n ? esc(n) : "—")).join("")}</tbody></table></div>
    <small style="display:block;margin-top:10px;color:var(--ink-3)">${TT("rdb_src", "원료DB · ")}${esc(RDB.asOf)} 저장본</small>`;
  if (!rdbD) { rdbD = document.createElement("dialog"); rdbD.className = "rdbdlg"; document.body.appendChild(rdbD); rdbD.addEventListener("click", e => { if (e.target === rdbD || (e.target.closest && e.target.closest("[data-x]"))) rdbD.close(); }); }
  rdbD.innerHTML = h; rdbD.showModal();
}
document.addEventListener("click", e => { const c = e.target.closest && e.target.closest("[data-cp]"); if (c) { e.preventDefault(); e.stopPropagation(); copyText(c.dataset.cp); c.classList.add("ok"); setTimeout(() => c.classList.remove("ok"), 1000); return; }
  const th = e.target.closest && e.target.closest("[data-rdbsort]"); if (th) { e.preventDefault(); e.stopPropagation(); const tb = th.closest("table").tBodies[0], up = th.dataset.up !== "1"; th.dataset.up = up ? "1" : ""; th.querySelector("span").textContent = up ? "▲" : "▼"; [...tb.rows].sort((x, y) => up ? (x.dataset.d || "9999").localeCompare(y.dataset.d || "9999") : (y.dataset.d || "").localeCompare(x.dataset.d || "")).forEach(tr => tb.appendChild(tr)); return; } }, true);
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-rdbco]"); if (!b || !RDB) return; e.preventDefault(); e.stopPropagation(); rdbContact(b.dataset.rdbco); }, true);

const FOOD_GJ = () => { const r = I && I.related ? I.related.find(x => x.key === "식품공전" && x.stage === "시행중") : null; return r ? `제${r.no}호` : ""; };

const MODW = /^(유기농|유기|발효|동결건조|건조|볶은|국산|국내산|흑|적|백|청|황)\s*/;
const inFood = A => A.L.a1.length || A.L.a2.length || A.L.a3.length;

const _AMC = new Map();
function analyzeMat(q) { const k = String(q == null ? "" : q); let a = _AMC.get(k); if (!a) { a = analyzeMat0c(q);
  if (basisOf._in) return a; if (a.food[0] === "ok" || a.food[0] === "warn") { const w = basisOf(a, q).warn; if (w) a = { ...a, food: ["warn", "alert-circle", "부위 확인 필요", w.replace(/<[^>]+>/g, "")] }; } if (_AMC.size > 400) _AMC.clear(); _AMC.set(k, a); } return a; }
function analyzeMat0c(q) {
  
  if (/[가-힣]/.test(q || "") && /\s/.test(String(q).trim())) { const B = { ...analyzeMat(String(q).replace(/\s+/g, "")) }; B.q = q; return B; }
  const A = analyzeMat1(q); if (inFood(A) || A.hf[0] === "bad") return A;
  
  const m = String(q).trim().match(MODW), cands = [];
  if (m && String(q).trim().length - m[0].length >= 2) cands.push(String(q).trim().slice(m[0].length));
  const up = upperOf(A.base || q); if (up && norm(up) !== norm(q)) cands.push(up);
  for (const c of cands) { const B = analyzeMat1(c); if (!inFood(B)) continue;
    A.food = [B.food[0], B.food[1], B.food[2], `${B.food[3]} · ${c} 기준 — 사용 부위·형태 확인`]; A.L = B.L; A.base = A.base || c;
    if (A.hf[0] === "mute" && B.hf[0] !== "mute") { A.hf = B.hf; A.g3 = B.g3; A.ind = B.ind; }
    A.qs = [...new Set([...A.qs, ...B.qs])]; if (!A.ours.length) A.ours = B.ours; break; }
  return A;
}

const PARTS = [["껍질", /껍질|과피|수피|근피|피$/, /껍질|과피|수피|근피|피\b|피,|피$|외피/], ["씨", /씨|종자/, /씨|종자|종실|인$/], ["잎", /잎/, /잎|엽/], ["뿌리", /뿌리/, /뿌리|근$|근,|근경/], ["줄기", /줄기/, /줄기|경$|가지/], ["꽃", /꽃(?!가루)/, /꽃|화$/], ["열매", /열매|과실|과육/, /열매|과실|과육|과$/]];
const PROCW = /(추출물|추출분말|추출액|농축액|농축분말|농축|분말|가루|오일|유$|엑기스|정제|건조|발효|동결건조|파우더|즙)+$/;


const lines = t => esc(String(t || "").replace(/\s*\(영문\)[\s\S]*$/, "").replace(/^\(국문\)\s*/, "")).replace(/\n/g, "<br>");
function indDet(x) {
  const rows = [["기능성", x.f], ["일일섭취량", x.d], ["섭취 시 주의사항", x.c]].filter(r => r[1] && String(r[1]).trim());
  if (!rows.length) return `<div style="font-size:12px;color:var(--ink-3);margin:-2px 0 4px">${esc(x.n)}</div>`;
  return `<details class="upd" style="margin:-2px 0 6px"><summary style="font-size:12px;color:var(--ink-3)">${esc(x.n)} — 인정 내용 펼치기</summary><div style="font-size:12.5px;margin:4px 0 2px">${rows.map(([k, t]) => `<div style="margin:3px 0"><b>${k}</b> · ${lines(t)}</div>`).join("")}</div></details>`;
}
function peDet(A) {
  if (!A.pe.length) return `<div class="sxl"><span>잔류농약 기준</span><span>식품 일반 기준</span></div><div style="font-size:12px;color:var(--ink-3);margin:-2px 0 4px">원료별 기준이 없는 농약은 0.01 mg/kg 이하(PLS)</div>`;
  const foods = [...new Set(A.pe.map(r => r.food))], id = "pe" + Math.random().toString(36).slice(2, 8);
  const rows = A.pe.slice().sort((a, b) => a.ko.localeCompare(b.ko, "ko"));
  return `<details class="upd" style="margin:2px 0 4px"><summary><span style="display:inline-flex;justify-content:space-between;width:calc(100% - 18px)"><span>잔류농약 기준</span><span>원료별 ${rows.length}종 펼치기</span></span></summary>
    <div style="margin:6px 0"><input class="sel sm" style="width:100%" placeholder="농약명 찾기 (한글·영문)" oninput="const v=this.value.trim().toLowerCase();this.parentNode.nextElementSibling.querySelectorAll('tbody tr').forEach(t=>t.style.display=!v||t.textContent.toLowerCase().includes(v)?'':'none')"></div>
    <div class="tw" style="max-height:260px;overflow:auto"><table class="t"><thead><tr>${foods.length > 1 ? "<th>식품</th>" : ""}<th>농약</th><th>기준 (mg/kg)</th></tr></thead><tbody>${rows.map(r => `<tr>${foods.length > 1 ? `<td class="sm">${esc(r.food)}</td>` : ""}<td>${esc(r.ko)} <span class="sm" style="color:var(--ink-3)">${esc(r.en || "")}</span></td><td><b>${esc(r.v)}</b></td></tr>`).join("")}</tbody></table></div>
    <div style="font-size:12px;color:var(--ink-3);margin-top:4px">식품공전 잔류허용기준 · ${esc(foods.join(", "))} 기준 · 표에 없는 농약은 0.01 mg/kg 이하(PLS)</div></details>`;
}
function addInline(list) {
  const L = list.slice(0, 4);
  return `<details class="acc" style="margin:10px 0 2px"><summary>${ic("flask")}식품첨가물공전 — 성분규격·사용기준 펼치기 <small>${L.map(x => esc(String(x.n).split(/\s+[A-Z]|\*/)[0])).join(" · ")}${list.length > 4 ? ` 외 ${list.length - 4}` : ""}</small></summary><div class="in">
    ${L.map(x => `<div style="padding:8px 0;border-bottom:1px dashed var(--line,#e5e7eb)"><div style="font-weight:700">${esc(String(x.n).replace(/\*+/g, ""))} <span class="tag gray">${esc(x.cat || "")}</span>${x.p ? ` <span class="tag blue">${esc(x.p)}</span>` : ""}${x.ins ? ` <span class="sm" style="color:var(--ink-3)">INS ${esc(x.ins)}</span>` : ""}</div>
      ${x.def ? `<div class="r" style="margin-top:4px"><div class="k" style="font-size:12.5px;color:var(--ink-3)">정의${copyBtn(x.def)}</div><div class="v" style="font-size:13px">${esc(x.def)}</div></div>` : ""}
      ${x.use ? `<div class="r" style="margin-top:4px"><div class="k" style="font-size:12.5px;color:var(--ink-3)">사용기준${copyBtn(x.use)}</div><div class="v" style="font-size:13px;white-space:pre-wrap">${esc(x.use)}</div></div>` : ""}</div>`).join("")}
    <div style="font-size:12.5px;color:var(--ink-3);margin-top:6px">「식품첨가물의 기준 및 규격」 · <a data-go="add" data-q="${esc(String(L[0].n).split(/\s+[A-Z]|\*/)[0])}">첨가물 사용기준 화면에서 보기</a></div></div></details>`;
}
function gjInline(x) {
  const d = GJ[x.i]; if (!d) return "";
  const rows = [["기능성분(지표성분) 함량", x.content], ["규격 · 원료성 제품", x.spraw], ["규격 · 최종제품", x.spfin], ["기능성", x.func], ["일일섭취량", x.intake], ["섭취 시 주의사항", x.caution]].filter(r => r[1]);
  return `<details class="acc" style="margin:10px 0 2px"><summary>${ic("book")}건기식 공전 제3. ${esc(x.code)} ${esc(x.name)} — 조항 원문 펼치기 <small>기능성분·규격·섭취량·제조기준·시험법</small></summary><div class="in">
    ${x.delay ? `<div class="note warn" style="margin-bottom:10px">${ic("calendar-event")}<div><b>시행 전 개정 있음</b> — ${esc(x.delay.no)} 부칙: ${esc(x.delay.when)}</div></div>` : ""}
    <div class="rows">${rows.map(([k, t]) => `<div class="r"><div class="k">${esc(k)}${copyBtn(t)}</div><div class="v">${esc(t)}</div></div>`).join("")}</div>
    ${blocksOf(d.x).filter(b => b.t).map(b => `<details class="acc" ${b.t === "규격" ? "open" : ""}><summary>${esc(b.t)}</summary><div class="in law">${lawHtml(b.ls, "")}</div></details>`).join("")}
    <div style="font-size:12.5px;color:var(--ink-3);margin-top:6px">「건강기능식품의 기준 및 규격」 ${esc(GJNO)} · <a data-go="spec" data-q="${esc(x.name)}">원료 기준/규격 화면에서 보기</a></div></div></details>`;
}
function basisOf(A, q) {
  const LN = { a1: "식품공전 [별표 1]", a2: "식품공전 [별표 2]", a3: "식품공전 [별표 3]" };
  const key = (A.base || q), nk = norm(key);
  
  let row = null; const all = []; const want = [nk, nk + "나무"];
  for (const id of ["a1", "a2", "a3"]) for (const x of (A.L[id] || [])) { all.push([x, id]); const toks = [x.name, x.aliases].join(",").split(/[,;/()（）|]/).map(norm).filter(Boolean); if (!row && want.some(w => toks.includes(w))) row = Object.assign({ _l: LN[id] }, x); }
  if (!row && all.length === 1) row = Object.assign({ _l: LN[all[0][1]] }, all[0][0]);
  const qq0 = String(q).replace(/\s+/g, "").replace(PROCW, "");
  if (!row && !basisOf._in) { const stem = qq0.replace(/(껍질|과피|수피|근피|피|씨앗|씨|종자|잎|뿌리|줄기|꽃|열매|과실|과육)$/, ""); if (stem && stem !== qq0 && stem.length >= 1) { basisOf._in = 1; try { const A2 = Object.assign({}, analyzeMat(stem)); A2.base = A2.base || stem; const B2 = basisOf(A2, q); if (B2.line) return B2; } finally { basisOf._in = 0; } } }
  if (!row) return { line: "", warn: "" };
  const cl = s => { s = String(s || "").trim(); return s === "-" ? "" : s; };
  const part = cl(row.part), cond = cl(row.condition), lat = cl(row.latin), partT = part.replace(/\([^)]*제외[^)]*\)/g, "");
  const line = `${row._l} · <b>${esc(row.name)}</b>${lat ? ` <i>${esc(lat.slice(0, 60))}</i>` : ""}${part ? ` · 사용 부위: <b>${esc(part)}</b>` : ""}${cond ? ` · 조건: ${esc(cond.slice(0, 80))}` : ""}`;
  let warn = "";
  const own = [norm(q), norm(qq0)], exactRow = all.some(([x]) => [x.name, x.aliases].join(",").split(/[,;/()（）|]/).map(norm).some(t => own.includes(t) || own.some(o => TREEN.has(o) && t === o + "나무"))), qq = exactRow ? "" : qq0;
  if (part && !/전체|전초|모든|지상부|모두/.test(part)) for (const [nm, qre, pre] of PARTS) { if (qre.test(qq) && !qre.test(norm(row.name)) && !pre.test(partT)) { warn = `목록의 사용 부위는 <b>${esc(part)}</b>이에요. 찾은 이름의 <b>${nm}</b> 부위는 목록에 없어서 쓸 수 있는지 확인이 필요해요.`; break; } }
  return { line, warn };
}
function analyzeMat1(q) {
  const A0 = analyzeMat0(q); const nothing = !A0.g3.length && !A0.ind.length && !Object.values(A0.L).some(x => x.length);
  const up = upperOf(q); if (!up || norm(up) === norm(q)) return A0;
  if (nothing) { const A1 = analyzeMat0(up); A1.q = q; A1.base = up; A1.qs = [...new Set([...A0.qs, ...A1.qs])]; return A1; }
  
  if (A0.hf[0] === "mute") { const A1 = analyzeMat0(up); if (A1.hf[0] !== "mute") { A0.hf = A1.hf; A0.g3 = A1.g3; A0.ind = A1.ind; A0.base = up; if (!A0.pe.length) A0.pe = A1.pe; } }
  return A0;
}
const TKC = new WeakMap();
 
const FNG = { "루테인": ["2-26"], lutein: ["2-26"], "루테인에스테르": ["2-26"], "마리골드": ["2-26"], "아스타잔틴": ["2-27"], astaxanthin: ["2-27"], "헤마토코쿠스": ["2-27"], "실리마린": ["2-14"], silymarin: ["2-14"], "모나콜린k": ["2-52"], monacolink: ["2-52"], "포스콜린": ["2-69"], forskolin: ["2-69"], "콜레우스포스콜리": ["2-69"], "카테킨": ["2-6"], catechin: ["2-6"], egcg: ["2-6"], "라이코펜": ["2-66"], lycopene: ["2-66"], "진세노사이드": ["2-1", "2-2"], ginsenoside: ["2-1", "2-2"], "로사빈": ["2-58"], rosavin: ["2-58"], "소포리코사이드": ["2-68"], "글루코실세라미드": ["2-67"] };
let FNGN = null; const fngOf = qs => { if (!FNGN) FNGN = new Map(Object.entries(FNG).map(([k, v]) => [norm(k), v])); for (const t of qs) if (FNGN.has(t)) return FNGN.get(t); return null; };
 
let NUTRAW = null; const nutRaw = (q0, st0) => { if (!NUTRAW) { NUTRAW = new Map(); const put = (t, c) => { t = norm(t); if (t.length < 2 || /^(tribasic|dibasic|monobasic|5?디설폰산염|5?disulfonate|glucosaminesalt)$/.test(t)) return; if (!NUTRAW.has(t)) NUTRAW.set(t, []); if (!NUTRAW.get(t).includes(c)) NUTRAW.get(t).push(c); };
  for (const x of ITEMS) if (/^1-/.test(x.code)) for (const l of String(x.rawm || "").split(/\n/)) { const t = l.replace(/^\s*\(?[가-힣0-9]+[).]\s*/, "").trim(); if (!t || t.length > 90 || /제조|가공|것$/.test(t)) continue; put(t.replace(/[(（].*/, ""), x.code); t.split(/[(),、（）]/).forEach(p => put(p, x.code)); } }
  return NUTRAW.get(q0) || NUTRAW.get(st0) || null; };
 
const TREEN = new Set(["석류", "감", "귤", "잣", "매실", "모과", "비파", "은행", "유자", "올리브", "커피", "앵도", "다래", "산딸", "월귤", "정향", "초피", "헛개", "오갈피", "능금", "고욤", "들쭉", "개암", "느릅", "비자", "차", "바오밥", "동백"].map(norm));
const SFX1 = ["추출분말", "추출물", "추출액", "농축분말", "농축액", "농축물", "분말", "파우더", "가루", "엑기스", "오일", "즙", "가수분해물", "발효물", "건조물"].map(norm);
const bare1 = t => { let s = t, o = ""; for (let i = 0; i < 3; i++) { const f = SFX1.find(x => s.endsWith(x) && s.length > x.length); if (!f) break; s = s.slice(0, -f.length); o = s; } return o.length === 1 ? o : ""; };
const indKC = new Map(), indKey = n => { n = String(n || ""); let k = indKC.get(n); if (k === undefined) { k = norm(indName(n).replace(/[®™Ⓡⓡ]|TM\b/g, "")); indKC.set(n, k); } return k; };
function analyzeMat0(q) {
  const qs = expand(q), key = r => [r.name, r.aliases, r.latin].map(dash).join("|");
  
  const tk = r => { let t = TKC.get(r); if (!t) { t = String(key(r) || "").split(/[|,;/()（）]/).map(norm).filter(Boolean); TKC.set(r, t); } return t; }, q0 = qs[0];
  const der = new Set(); M.forEach(r => { const t = tk(r); if (t.includes(q0)) t.forEach(x => x !== q0 && der.add(x)); });
  const qx = qs.filter(t => t === q0 || !der.has(t)), lhit = r => matchW(qx, key(r), 1);
   
  const one = [...new Set(qx.map(bare1).filter(Boolean))], tree = qx.filter(t => TREEN.has(t)).map(t => t + "나무"), qe = new Set([...qx, ...one]);
  const exh = r => tk(r).some(t => qe.has(t)) || (tree.length && /별표[123]/.test(r.source) && tree.includes(norm(r.name))), L0 = LISTDEF.map(d => [d.id, M.filter(r => d.pred(r) && exh(r))]), anyEx = L0.some(([, a]) => a.length);
  const L = Object.fromEntries(anyEx ? L0 : LISTDEF.map(d => [d.id, M.filter(r => d.pred(r) && lhit(r))]));
  const st0 = norm(stemOf(q)), g3a = ITEMS.filter(x => matchW(qs, x.name)), g3e = g3a.filter(x => mwOf(x.name).toks.some(k => k === q0 || k === st0)), fng = g3a.length ? null : fngOf([q0, st0, ...qs]);
  const rwn = g3a.length || fng ? null : nutRaw(q0, st0);
  const g3 = rwn ? ITEMS.filter(x => rwn.includes(x.code)) : fng ? ITEMS.filter(x => fng.includes(x.code)) : g3e.length ? g3e : g3a, ik = indKey(q), ind = INDIV.filter(r => matchW(qs, r.n) || (ik.length > 1 && indKey(r.n) === ik)), add = ADD.items.filter(r => matchW(qs, r.n));
  const pe = PEST.filter(r => matchW(qs, r.food));
  const food0 = L.a1.length ? ["ok", "circle-check", "식품원료 등재", "식품공전 [별표 1] 식품에 사용할 수 있는 원료"] : L.a2.length ? ["warn", "alert-circle", "제한적 사용 원료", "식품공전 [별표 2] — 사용부위·사용조건 확인"] : L.a3.length ? ["ok", "circle-check", "식품원료 등재", "식품공전 [별표 3] 한시적 기준 전환 원료"] : add.length ? ["info", "flask", "식품첨가물 품목", "식품원료 목록 미등재 · 식품첨가물공전 품목"] : FOODTYPE.test(norm(qs[0] || "")) ? ["ok", "bowl", "식품 (식품유형)", "당류·소금·유가공품 등 식품 자체 — 원료 목록 대상 아님, 식품공전 식품유형 기준"] : (g3.length || ind.length) ? ["mute", "circle-minus", "식품원료 목록에 없음", "건강기능식품 원료로만 등재 — 일반식품 원료 사용은 별도 확인"] : ["mute", "circle-minus", "목록 미등재", "식품공전 [별표 1~3]에 없음 — 원칙적으로 식품원료 사용 불가"];
   
  if (!anyEx && /^(프로바이오틱스|유산균|probiotics?|락토바실러스|비피더스|비피도박테리움)$/i.test(String(stemOf(q)).replace(/\s+/g, ""))) return { q, qs, L, g3, ind, add, pe, food: ["warn", "alert-circle", "균종별 확인 필요", "식품공전 목록에는 균 이름(학명)으로 올라 있어요 — 예: Lactobacillus acidophilus"], hf: ["ok", "circle-check", "고시형 원료", "건기식 공전 제3. 2-51 — 기준·규격 준수 시 사용"], ours: ourMatch(qs) };
  const food = !anyEx && FOODTYPE.test(norm(qs[0] || "")) ? ["ok", "bowl", "식품 (식품유형)", "원료 목록 대상 아님 — 식품공전 식품유형 기준"] : !anyEx && ["a1", "a2", "a3"].some(k => L[k].length) ? ["warn", "alert-circle", "같은 이름 없음", "비슷한 이름: " + [...L.a1, ...L.a2, ...L.a3].slice(0, 4).map(r => r.name).join(", ") + " — 원료명 확인 필요"] : food0;
  
  const toksOf = r => key(r).split(/[|,;/()（）]|\s또는\s/).map(norm).filter(Boolean), peel = String(stemOf(q)).replace(/\s+/g, ""), q5 = new Set([...qs, ...(/껍질$/.test(peel) ? [norm(peel.replace(/껍질$/, "피"))] : [])]);
  const G5 = M.filter(r => /별표5/.test(r.source)), g5x = G5.filter(r => toksOf(r).some(k => q5.has(k)) && !(st0 === norm("석류나무") && /^석류피/.test(r.name)));
  const hf = g5x.length ? ["bad", "ban", "제조 사용 불가 원료", `건기식 공전 [별표 5] ${g5x[0].name}`] : g3.length ? ["ok", "circle-check", "고시형 원료", rwn ? `공전에 ${g3.map(x => x.name + "(제3. " + x.code + ")").join(", ")}의 원료로 적혀 있어요 — 규격에 맞을 때 사용` : fng ? `${g3.map(x => x.name + "(제3. " + x.code + ")").join(", ")}의 기능성분이에요 — 그 원료의 기준·규격에 맞을 때 사용` : `건기식 공전 제3. ${g3[0].code} — 기준·규격 준수 시 사용`] : ind.length ? ["warn", "lock", "개별인정형 원료", "인정받은 업체·규격에 한함 — 그 외는 별도 인정 필요"] : L.g5.length ? ["warn", "alert-circle", "부위·종 확인 필요", `건기식 공전 [별표 5]에 비슷한 이름(${L.g5.slice(0, 2).map(r => r.name).join(", ")})이 사용 불가로 있음`] : ["mute", "circle-minus", "인정 이력 없음", "고시형·개별인정·[별표 5] 목록에 없음"];
  return { q, qs, L, g3, ind, add, pe, food, hf, ours: ourMatch(qs) };
}

const getBasket = () => getJ("pg_basket", []);
const inBasket = q => getBasket().includes(q);
const getBT = () => getJ("pg_bterms", {});
const termsOf = q => { const m = getBT(); return Array.isArray(m[q]) && m[q].length ? m[q] : expand(q); };
function setTerms(q, ts) { const m = getBT(); if (ts) m[q] = ts; else delete m[q]; store.set("pg_bterms", JSON.stringify(m)); }
function toggleBasket(q, ts) { const b = getBasket(); if (inBasket(q)) { store.set("pg_basket", JSON.stringify(b.filter(x => x !== q))); setTerms(q, null); } else { store.set("pg_basket", JSON.stringify([...b, q].slice(-30))); setTerms(q, ts || expand(q)); } }
const basketLabel = q => inBasket(q) ? `${ic("check")}담김` : `${ic("basket-plus")}원료 담기`;
const basketBtn = q => "";  
const pLoad = fn => new Promise(res => fn(res));
async function exportBasket(btn) {
  const qs0 = getBasket(); if (!qs0.length) return;
  const o = btn ? btn.innerHTML : ""; if (btn) { btn.disabled = true; btn.innerHTML = `${ic("loader-2")}만드는 중…`; }
  try {
    await pLoad(loadProd); await pLoad(loadImh);
    if (!PRODN) PRODN = PRODR.map(r => ({ raw: norm(r.raw), n: norm(r.n), co: norm(r.co) }));
    if (!IMHN) IMHN = IMHR.map(r => ({ a: norm(`${r.itm}|${r.ko}|${r.en}|${r.raw}`), b: norm(`${r.mc}|${r.xc}|${r.mf}|${r.im}`) }));
    const S = { sum: [], list: [], spec: [], ind: [], add: [], pest: [], prod: [], dom: [], imh: [], ours: [] };
    
    let domYs = []; if (await loadDomYears([])) { const now = new Date().getFullYear(); domYs = (DOMIDX.rawYears || []).filter(y => +y > now - 3); await loadDomYears(domYs); await loadDomRaw(domYs); }
    const LN = { a1: "식품공전 [별표 1]", a2: "식품공전 [별표 2]", a3: "식품공전 [별표 3]", g5: "건기식 공전 [별표 5] (제조 사용 불가)", fl: "식품첨가물공전 [표 1] 천연향료 기원물질" };
    for (const q of qs0) {
      const A = analyzeMat(q), T = termsOf(q); 
      const prod = []; for (let i = 0; i < PRODR.length && prod.length < 300; i++) if (hitAny(PRODN[i].raw, T)) prod.push(PRODR[i]);
      let prodN = 0; for (let i = 0; i < PRODR.length; i++) if (hitAny(PRODN[i].raw, T)) prodN++;
      const imh = []; for (let i = 0; i < IMHR.length; i++) if (IMHR[i].rw && hitAny(IMHN[i].a, T)) imh.push(IMHR[i]);
      const dom = []; let domN = 0; for (const y of domYs) { const D = DOMY[y]; if (!D || !D.RN) continue; for (let i = 0; i < D.length; i++) if (hitAny(D.N[i].n, T) || hitAny(D.RN[i], T)) { domN++; if (dom.length < 300) dom.push(Object.assign({ raw: D.raw[i] }, D[i])); } }
      dom.sort((a, b) => b.dt.localeCompare(a.dt)); dom.forEach(r => S.dom.push([q, fmtDate(r.dt), r.n, r.co, r.t, r.no, r.raw]));
      S.sum.push([q + (A.base ? ` (판단: ${A.base})` : ""), T.map(t => DISP.get(t) || t).join(", "), A.food[2], A.food[3], A.hf[2], A.hf[3], A.g3.map(x => `${x.code} ${x.name}`).join(", "), A.ind.length, A.add.length, A.pe.length, prodN, domN, imh.length, A.ours.length]);
      for (const id of Object.keys(LN)) A.L[id].forEach(r => S.list.push([q, LN[id], r.name, dash(r.aliases), dash(r.latin), dash(r.part), dash(r.condition), r.id]));
      A.g3.forEach(x => S.spec.push([q, x.code, x.name, x.kind, x.content, x.spraw, x.spfin, x.intake, x.func, x.caution, x.delay ? `${x.delay.no} ${x.delay.when}` : ""]));
      A.ind.forEach(r => S.ind.push([q, r.n, r.no, r.co || "", r.f || "", r.d || ""]));
      A.add.forEach(r => S.add.push([q, r.n.replace(/\*+/g, ""), r.cat, r.p || "", r.ins || "", r.use]));
      A.pe.forEach(r => S.pest.push([q, r.food, r.ko, r.en, r.v]));
      prod.forEach(r => S.prod.push([q, r.n, r.co, fmtDate(r.dt), r.shp, r.no, r.raw, r.f]));
      imh.slice(0, 500).forEach(r => S.imh.push([q, fmtDate(r.dt), r.k, r.itm, r.ko, r.en, r.mc, r.xc, r.mf, r.im, r.n]));
      A.ours.forEach(m => S.ours.push([q, m.code, m.name, m.co, m.imp ? "수입원료" : "내자원료", m.end ? "단종확정" : ""]));
    }
    const src = `${I ? `「건강기능식품의 기준 및 규격」 ${GJNO} · 「식품의 기준 및 규격」 ${FOOD_GJ()} · 식약처 API ${I.apiFetched}` : ""}`;
    const blob = makeXlsx([
      { name: "요약", head: ["원료(검색어)", "같이 찾은 이름", "식품원료", "식품원료 근거", "건기식 원료", "건기식 근거", "고시형 원료", "개별인정 건수", "식품첨가물 품목 수", "잔류농약 기준 수", "건기식 신고 제품 수", "국내식품 보고 제품 수(최근 3년)", "수입 실적 수", "우리 자재 수"], rows: [...S.sum, [], ["출처", src], ["안내", "목록 등재 여부를 보여 주는 자료이며, 최종 판단은 국가법령정보센터·식품안전나라 원문을 확인"]] },
      { name: "사용가부 목록", head: ["원료(검색어)", "목록", "명칭", "이명", "학명", "사용부위", "사용조건", "고유번호"], rows: S.list },
      { name: "고시형 규격", head: ["원료(검색어)", "코드", "원료명", "구분", "기능성분(지표성분) 함량", "규격(원료성 제품)", "규격(최종제품)", "일일섭취량", "기능성", "섭취 시 주의사항", "시행 예정 개정"], rows: S.spec },
      { name: "개별인정", head: ["원료(검색어)", "원료명", "인정번호", "업체", "기능성", "섭취량"], rows: S.ind },
      { name: "식품첨가물", head: ["원료(검색어)", "품목명", "구분", "주용도", "INS/CAS", "사용기준"], rows: S.add },
      { name: "잔류농약", head: ["원료(검색어)", "식품명", "농약명", "영문명", "기준(mg/kg)"], rows: S.pest },
      { name: "건기식 신고 제품", head: ["원료(검색어)", "제품명", "업체", "신고일", "제형", "품목제조신고번호", "원재료", "기능성"], rows: S.prod },
      { name: "국내식품 보고 제품", head: ["원료(검색어)", "보고일", "제품명", "업체", "식품유형", "품목보고번호", "원재료"], rows: S.dom },
      { name: "수입 실적", head: ["원료(검색어)", "최근 처리일", "구분", "품목", "제품명", "영문명", "제조국", "수출국", "해외제조사", "수입사", "신고 건수"], rows: S.imh },
      ...(OURM.length ? [{ name: "우리 자재", head: ["원료(검색어)", "자재코드", "자재명", "원산국", "구매그룹", "상태"], rows: S.ours }] : [])
    ]);
    saveBlob(`원료조회_${qs0.length}종_${localYMD()}.xlsx`, blob);
  } finally { if (btn) { btn.disabled = false; btn.innerHTML = o; } }
}
function vBasket(v) { v.innerHTML = head(modOf("bk")) + `<div class="panel" id="bkv"></div>`; basketView($("#bkv")); }
function basketView(box) {
  const b = getBasket();
  if (!b.length) { box.innerHTML = `<div class="note gray">${ic("bulb")}<div><b>원료 등재 확인 · 제품 사례 · 국내식품 검색 · 수입 정보</b>에서 찾은 뒤 결과 위의 <b>${ic("basket-plus")}원료 담기</b>를 누르면 여기에 모여요(최대 30종). 모아 둔 원료는 사용가부·기준규격·잔류농약·첨가물·건기식 신고 제품·국내식품 보고 제품·수입 실적${OURM.length ? "·우리 자재" : ""}를 <b>엑셀 한 파일(시트별)</b>로 받을 수 있어요.</div></div>`; return; }
  box.innerHTML = `<div class="rhead"><b>담아 둔 원료</b><span>이 PC 브라우저에만 저장돼요</span><button class="xbtn" id="bxl">${ic("file-spreadsheet")}엑셀 한 파일로 받기</button><button class="xbtn" id="bclr">${ic("trash")}모두 빼기</button></div>
    <div class="items" style="margin-top:12px">${b.map(q => { const A = analyzeMat(q); return `<div class="item"><div class="h"><button class="lnk3" data-go="mat" data-q="${esc(q)}">${esc(q)}</button><span class="tag ${{ ok: "green", warn: "amber", bad: "red", info: "blue", mute: "gray" }[A.food[0]]}">${esc(A.food[2])}</span><span class="tag ${{ ok: "green", warn: "amber", bad: "red", info: "blue", mute: "gray" }[A.hf[0]]}">${esc(A.hf[2])}</span><button class="bx" data-unbasket="${esc(q)}" title="빼기">${ic("x")}</button></div><dl>${A.g3.length ? `<dt>고시형</dt><dd>${esc(A.g3.map(x => x.code + " " + x.name).join(", "))}</dd>` : ""}<dt>잔류농약</dt><dd>${A.pe.length}건</dd>${OURM.length ? `<dt>우리 자재</dt><dd>${A.ours.length}건</dd>` : ""}</dl></div>`; }).join("")}</div>
    <div style="font-size:12.5px;color:var(--ink-3);margin-top:10px">엑셀 시트: 요약 · 사용가부 목록 · 고시형 규격 · 개별인정 · 식품첨가물 · 잔류농약 · 건기식 신고 제품 · 국내식품 보고 제품(원재료, 최근 3년) · 수입 실적${OURM.length ? " · 우리 자재" : ""}</div>`;
  box.querySelectorAll(".item").forEach((it, i) => { const q = b[i]; if (!q) return; const all = expand(q), on = new Set(termsOf(q)); const d = document.createElement("div"); d.className = "tchips"; d.innerHTML = `<span class="k">같이 찾을 이름</span>` + all.map(t => `<button data-t="${esc(t)}" class="${on.has(t) ? "on" : ""}">${esc(t === norm(q) ? q : (DISP.get(t) || t))}</button>`).join(""); d.querySelectorAll("button").forEach(x => x.onclick = () => { const cur = new Set(termsOf(q)); cur.has(x.dataset.t) ? cur.delete(x.dataset.t) : cur.add(x.dataset.t); if (!cur.size) cur.add(norm(q)); setTerms(q, [...cur]); x.classList.toggle("on", cur.has(x.dataset.t)); }); it.appendChild(d); });
  $("#bxl").onclick = e => exportBasket(e.currentTarget);
  $("#bclr").onclick = () => { store.set("pg_basket", "[]"); basketView(box); };
  box.querySelectorAll("[data-unbasket]").forEach(x => x.onclick = () => { toggleBasket(x.dataset.unbasket); basketView(box); });
}

const LISTDEF = [
  { id: "a1", name: "식품공전 [별표 1]", full: "식품에 사용할 수 있는 원료", c: "blue", pred: r => r.source === "식품원료(별표1)" },
  { id: "a2", name: "식품공전 [별표 2]", full: "제한적으로 사용할 수 있는 원료", c: "amber", pred: r => r.source === "식품원료(별표2)" },
  { id: "a3", name: "식품공전 [별표 3]", full: "한시적 기준에서 전환된 원료", c: "blue", pred: r => r.source === "식품원료(별표3)" },
  { id: "g5", name: "건기식 [별표 5]", full: "건기식 제조에 사용할 수 없는 원료", c: "red", pred: r => /금지/.test(r.source) },
  { id: "fl", name: "천연향료 기원물질", full: "식품첨가물공전 [표 1]", c: "violet", pred: r => /천연향료/.test(r.source) }
];
const recentLater = deb(q => { if ($("#mq") && $("#mq").value.trim() === q) pushRecent(q); }, 1500);
 
const vline = (food, add, hf) => `<div class="vline">${[["식품원료", /첨가물/.test(food[2]) ? ["mute", "minus", "목록에 없음", "식품공전 [별표 1~3]에 없음"] : food], ["식품첨가물", add], ["건강기능식품", hf]].map(([k, x]) => `<div class="vl ${x[0]}"><div class="k">${k}</div><div class="v">${ic(x[1])}${esc(x[2])}</div><div class="w" title="${esc(x[3])}">${esc(x[3])}</div></div>`).join("")}</div>`;
 
let SUGL = null; const sugList = () => SUGL || (SUGL = [
  ...M.map(r => ({ n: r.name, a: [r.aliases, r.latin].map(dash).join(" "), t: /별표 2|제한/.test(r.source + r.status) ? "제한적" : /건강기능|별표 5/.test(r.source) ? "건기식 별표5" : /천연향료/.test(r.source) ? "향료 기원" : "식품원료" })),
  ...ITEMS.map(x => ({ n: x.name, a: "", t: "고시형 " + x.code })),
  ...ADD.items.map(r => ({ n: addNamesOf(r)[0], a: addNamesOf(r).slice(1).join(" "), t: "첨가물" })),
  ...INDIV.map(r => ({ n: r.n.replace(/\(.*$/, "").trim(), a: r.n, t: "개별인정" }))].filter(x => x.n).map(x => ({ ...x, k: norm(x.n), ka: norm(x.a) })));
function sugBind() { const el = $("#mq"), box = $("#msug"); if (!el || !box) return; let shown = false;
  const draw = () => { const q = norm(el.value.trim()); if (q.length < 1 || document.activeElement !== el) { box.hidden = true; return; }
    const L = sugList(), a = [], seen = new Set(); for (const pass of [x => x.k.startsWith(q), x => x.k.includes(q), x => x.ka.includes(q)]) { for (const x of L) { if (a.length >= 8) break; const id = x.n + "|" + x.t; if (!seen.has(id) && pass(x)) { seen.add(id); a.push(x); } } }
    if (!a.length || a.some(x => x.k === q)) { box.hidden = true; return; }
    box.innerHTML = a.map(x => `<button data-n="${esc(x.n)}"><b>${esc(x.n)}</b><span class="tag ${/고시형/.test(x.t) ? "green" : /첨가물|향료/.test(x.t) ? "violet" : /개별/.test(x.t) ? "amber" : /제한|별표5/.test(x.t) ? "orange" : "blue"}">${esc(x.t)}</span></button>`).join(""); box.hidden = false; };
  el.addEventListener("input", draw); el.addEventListener("focus", draw); el.addEventListener("blur", () => setTimeout(() => box.hidden = true, 150));
  el.addEventListener("keydown", e => { if (e.key === "Escape") box.hidden = true; });
  box.addEventListener("mousedown", e => { const b = e.target.closest("button[data-n]"); if (!b) return; e.preventDefault(); el.value = b.dataset.n; box.hidden = true; el.dispatchEvent(new Event("input")); setTimeout(() => box.hidden = true, 0); }); }
 
const MLROWS = [];
function multiView() { const ta = $("#mlq"), out = $("#mlo"); let gen = 0;
  const draw = () => { const my = ++gen; store.set("pg_mlq", ta.value); const L = [...new Set(ta.value.split(/[\n,，;]+/).map(s => s.replace(/^\s*[\d.)\-•·]+\s+/, "").trim()).filter(s => s.length >= 1))].slice(0, 300);
    if (!L.length) { out.innerHTML = ""; return; }
    out.innerHTML = `<div class="rhead"><b>${L.length}개 원료</b><span>원료명을 읽어 식품원료·첨가물·건기식 목록과 대조</span>${csvBtn("multi", { name: "여러원료_판정", head: ["입력", "읽은 원료명", "식품원료", "식품첨가물", "건강기능식품"], rows: MLROWS })}</div><div class="tw"><table class="t mlt"><thead><tr><th>입력</th><th>읽은 원료명</th><th>식품원료</th><th>식품첨가물</th><th>건강기능식품</th></tr></thead><tbody>${L.map((s, i) => `<tr data-i="${i}"><td title="${esc(s)}">${esc(s)}</td><td></td><td></td><td></td><td></td></tr>`).join("")}</tbody></table></div>`;
    const rows = MLROWS; rows.length = 0; let k = 0; const tr = [...$$("#mlo tbody tr")];
    const step = () => { if (my !== gen) return; const t0 = performance.now(); while (k < L.length && performance.now() - t0 < 40) { const s = L[k], x = tr[k]; k++;
        const mk = mixKind(s), raw = findRawName(s) || cleanName(s); let fd, ad, hf;
        if (mk && (mk.k !== "mix" || !findRawName(s))) { fd = ["mute", "", mk.l, ""]; ad = ["mute", "", "—", ""]; hf = ["mute", "", "—", ""]; }
        else { const A = analyzeMat(raw.replace(/(추출물|추출분말|분말|농축액|농축분말|추출액|건조물)$/, "") || raw), add = A.add.filter(r => addNamesOf(r).some(y => A.qs.map(norm).includes(norm(y))));
          fd = /첨가물/.test(A.food[2]) ? ["mute", "", "목록에 없음", ""] : A.food; ad = add.length ? ["info", "", addNamesOf(add[0])[0], add[0].cat] : ["mute", "", "—", ""]; hf = A.g3.length ? ["ok", "", "고시형 " + A.g3[0].code, A.g3[0].name] : A.hf; }
        const c = y => `<span class="tag ${TAGC[y[0]] || "gray"}" title="${esc(y[3] || "")}">${esc(y[2])}</span>`;
        x.children[1].innerHTML = `<a data-go="mat" data-q="${esc(raw)}">${esc(raw)}</a>`; x.children[2].innerHTML = c(fd); x.children[3].innerHTML = c(ad); x.children[4].innerHTML = c(hf);
        rows.push([s, raw, fd[2], ad[2], hf[2]]); }
      if (k < L.length) setTimeout(step, 0); };
    step();
  };
  ta.addEventListener("input", deb(draw, 400)); draw(); setTimeout(() => ta.focus(), 0); }
 
const ADDGEN = "식품 중에 첨가되는 식품첨가물의 양은 물리적, 영양학적 또는 기타 기술적 효과를 달성하는데 필요한 최소량으로 사용하여야 한다.";
const useHtml = u => /^II\.\s*2\.\s*1\)의 규정에 따라/.test(u) ? `<details class="gen"><summary>${esc(u)}</summary><div><b>II. 2. 일반사용기준 1)</b> ${ADDGEN}<br><span>→ 따로 정한 사용 식품·사용량 제한 없이, 필요한 최소량으로 사용</span></div></details>` : esc(u);
 
const MATX = `<div><div id="sx-kind"></div><div id="sx-abroad" style="margin-top:8px"></div></div>`;
function vMat(v, q, sub) {
  const m = modOf("mat");
  const mtabs = t => `<div class="tabs"><button data-go="mat" aria-selected="${t === "q"}">조회</button>${OURM.length ? `<button data-go="mat" data-sub="ours" aria-selected="${t === "o"}">${ic("building-warehouse")}우리 자재</button>` : ""}<button data-go="law" data-sub="lists">목록 전체 보기</button></div>`;
  if (sub === "ours") { v.innerHTML = head(m) + mtabs("o") + `<div class="panel" id="ouv"></div>`; return oursView($("#ouv"), q); }
  if (sub === "basket") return go("home");
  if (sub === "multi") { v.innerHTML = head(m) + mtabs("m") + `<div class="panel"><textarea id="mlq" class="mlq" placeholder="원료명을 한 줄에 하나씩 붙여넣으세요 (배합표·원료 리스트, 쉼표로 나눠도 돼요)">${esc(store.get("pg_mlq") || "")}</textarea><div id="mlo" class="out" style="margin-top:12px"></div></div>`; return multiView(); }
  v.innerHTML = head(m) + mtabs("q") + `<div class="panel"><div class="sugw">${searchBox("mq", "원료명 · 영문명 · 학명 · 이명", q, null)}<div id="msug" class="msug" hidden></div></div><div id="mout"></div></div>`;
  sugBind();
  bindSearch("mq", () => {
    const q = $("#mq").value.trim(), out = $("#mout");
    if (!q) { const rc = getRecent(), fv = getFav().filter(f => f.key.startsWith("mat|")); out.innerHTML = `<div class="out">${fv.length ? `<div><b style="font-size:14px">즐겨찾기</b><div class="recent">${fv.map(f => `<button data-go="mat" data-q="${esc(f.label)}">${ic("star-filled")}${esc(f.label)}</button>`).join("")}</div></div>` : ""}${rc.length ? `<div><b style="font-size:14px">최근 찾은 원료</b><div class="recent">${rc.map(x => `<button data-go="mat" data-q="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>` : ""}</div>`; return; }
    store.set("pg_mq", q); recentLater(q);
    const nq = norm(q), A = analyzeMat(q), { qs, L, g3, ind, pe, food, hf } = A;
     
    const qn = new Set(qs.map(x => norm(x)).filter(Boolean)), addNames = r => { const s = r.n.replace(/\*+/g, ""), i = s.search(/\s(?=[A-Za-z0-9(])/), ko = i > 0 ? s.slice(0, i) : s, rest = i > 0 ? s.slice(i + 1) : "", [en, al] = rest.split(/\s*이명\s*:\s*/); return [ko, en || "", ...String(al || "").split(/;/)].map(x => x.trim()).filter(Boolean); };
    const add = A.add.filter(r => addNames(r).some(x => qn.has(norm(x))));
     
    const rq = new Set([q, ...qs, ...g3.map(x => x.name), ...L.a1.map(x => x.name), ...L.a2.map(x => x.name), ...L.a3.map(x => x.name), ...add.map(r => addNames(r)[0])].map(x => norm(x)).filter(Boolean));
    const ours = A.ours.map(o => ({ o, ex: rq.has(norm(findRawName(o.name) || "")) })).sort((a, b) => (b.ex - a.ex) || (a.o.end - b.o.end) || a.o.name.localeCompare(b.o.name));
    const total = Object.values(L).reduce((a, b) => a + b.length, 0) + g3.length + ind.length + add.length + ours.length;
    if (!total && !pe.length) { const names = [...new Set(M.flatMap(r => [r.name, ...String(dash(r.aliases)).split(/[,/]/)]).concat(ITEMS.map(x => x.name), ADD.items.map(x => x.n.split(/\s(?=[A-Za-z])/)[0].replace(/\*+/g, ""))).map(x => String(x).trim()).filter(Boolean))]; out.innerHTML = `<div class="out">${emptyBox(`"${esc(q)}"을(를) 어느 목록에서도 찾지 못했어요`, "영문명·학명·이명으로도 찾아보세요. 끝내 없으면 미등재 — 일반식품은 원칙적으로 사용 불가예요.", suggest(q, names))}${kindOf(q) ? MATX : ""}</div>`; if (kindOf(q)) kindBox(q); return; }
    const chips = [["a1", L.a1, "blue"], ["a2", L.a2, "amber"], ["a3", L.a3, "blue"], ["g3", g3, "green", "건기식 고시형"], ["ind", ind, "amber", "개별인정"], ["g5", L.g5, "red"], ["add", add, "violet", "식품첨가물"], ["fl", L.fl, "violet"], ["pe", pe, "orange", "잔류농약 기준"], ...(OURM.length ? [["our", ours, "teal", "우리 자재"]] : [])].filter(x => x[1].length).map(([id, a, c, nm]) => { const d = LISTDEF.find(x => x.id === id); return `<button class="chip ${a.length ? "on " + c : "off"}" ${a.length ? `data-jump="${id}"` : ""}>${a.length ? ic("check") : ic("minus")}${esc(nm || d.name)} <span class="n">${a.length || ""}</span></button>`; }).join("");
    let h = `<div class="out"><div class="rhead">${synLine(q, qs)}<span style="margin-left:auto"></span>${basketBtn(q)}${favBtn("mat|" + q, q)}</div>${vline(food, add.length ? ["info", "flask", "식품첨가물 품목", addNames(add[0])[0] + " · " + add[0].cat] : ["mute", "minus", "해당 없음", "식품첨가물공전 품목 아님"], hf)}<div class="srcline">근거: 「식품의 기준 및 규격」 ${FOOD_GJ()} · 「건강기능식품의 기준 및 규격」 ${GJNO} · 개별인정·원료 API ${I ? esc(I.apiFetched) : ""} 기준 — 목록 등재 여부이며 최종 판단은 원문 확인</div><div class="chipset">${chips}</div>`;
    const lq = g3.length ? g3[0].name : (L.a1[0] || L.a2[0] || L.a3[0] || {}).name || (add.length ? addNames(add[0])[0] : "") || findRawName(q) || q; 
    const acts = [];
    if (g3.length) acts.push(`<button class="abtn pri" data-go="spec" data-q="${esc(g3[0].name)}">${ic("file-certificate")}${esc(g3[0].name)} 규격 보기</button>`);
    if (pe.length) acts.push(`<button class="abtn" data-go="pest" data-q="${esc(lq)}">${ic("plant-2")}잔류농약 기준 ${pe.length}건</button>`);
    if (add.length) acts.push(`<button class="abtn" data-go="add" data-q="=${esc(addNames(add[0])[0])}">${ic("flask")}첨가물 사용기준</button>`);
    acts.push(`<button class="abtn" data-go="prod" data-lk data-q="${esc(q)}">${ic("package")}이 원료 쓴 제품 사례</button>`);
    acts.push(`<button class="abtn" data-go="dom" data-lk data-q="${esc(q)}">${ic("building-store")}국내식품 보고</button>`);
    acts.push(`<button class="abtn" data-go="imp" data-lk data-q="${esc(q)}">${ic("truck-delivery")}수입 실적</button>`);
    acts.push(`<button class="abtn" data-go="law" data-sub="search" data-q="${esc(lq)}">${ic("book")}원문에서 찾기</button>`);
    h += `<div class="actions">${acts.join("")}</div>`;
    h += MATX;  
    const card = (r, tag) => `<div class="item"><div class="h"><span class="nm">${hl(r.name, q)}</span>${tag}<span class="id">${esc(r.id)}</span></div><dl>${dash(r.latin) ? `<dt>학명</dt><dd>${hl(r.latin, q)}</dd>` : ""}${dash(r.aliases) ? `<dt>이명</dt><dd>${hl(r.aliases, q)}</dd>` : ""}${dash(r.part) ? `<dt>사용부위</dt><dd>${esc(r.part)}</dd>` : ""}${dash(r.condition) ? `<dt>사용조건</dt><dd>${esc(r.condition)}</dd>` : ""}</dl></div>`;
    const grp = (id, title, sub, tag, list, render) => list.length ? `<div class="grp" id="g-${id}"><h3>${title} ${tag} <small>${esc(sub)} · ${list.length}건</small></h3><div class="items">${list.slice(0, 12).map(render).join("")}</div>${list.length > 12 ? `<button class="more" data-go="law" data-sub="lists:${id}" data-q="${esc(q)}">전체 ${list.length}건 목록에서 보기 ${ic("arrow-right")}</button>` : ""}</div>` : "";
    h += `<div class="panel" style="box-shadow:none;background:var(--card);padding:18px 0 0;border:none;display:flex;flex-direction:column;gap:22px">`;
    h += grp("a1", "식품에 사용할 수 있는 원료", "식품공전 [별표 1]", '<span class="tag blue">식품원료</span>', L.a1, r => card(r, ""));
    h += grp("a2", "제한적으로 사용할 수 있는 원료", "식품공전 [별표 2]", '<span class="tag amber">제한적 사용</span>', L.a2, r => card(r, ""));
    h += grp("a3", "한시적 기준에서 전환된 원료", "식품공전 [별표 3]", '<span class="tag blue">식품원료</span>', L.a3, r => card(r, ""));
    h += grp("g3", "건기식 고시형 원료", "건기식 공전 제3.", '<span class="tag green">고시형</span>', g3, x => `<div class="item"><div class="h"><span class="id">${esc(x.code)}</span><span class="nm">${hl(x.name, q)}</span>${x.delay ? '<span class="tag orange">시행 예정 개정</span>' : ""}</div><dl>${x.content ? `<dt>함량</dt><dd>${esc(one(x.content))}</dd>` : ""}${x.intake ? `<dt>섭취량</dt><dd>${esc(one(x.intake))}</dd>` : ""}</dl><button class="more" data-go="spec" data-q="${esc(x.name)}">규격 전체 보기 ${ic("arrow-right")}</button></div>`);
    h += grp("ind", "건기식 개별인정 원료", "식약처 인정현황", '<span class="tag amber">인정 업체 한정</span>', ind, r => `<div class="item"><div class="h"><span class="nm">${hl(r.n, q)}</span><span class="id">${esc(r.no)}</span></div><dl>${r.co ? `<dt>업체</dt><dd>${coN(r.co, esc(r.co))}${coLine(r.co)}</dd>` : ""}${r.f ? `<dt>기능성</dt><dd>${esc(r.f)}</dd>` : ""}${r.d ? `<dt>섭취량</dt><dd>${esc(r.d)}</dd>` : ""}</dl></div>`);
    h += grp("g5", "건기식 제조에 사용할 수 없는 원료", "건기식 공전 [별표 5]", '<span class="tag red">제조 사용 불가</span>', L.g5, r => card(r, ""));
    if (add.length) h += `<div class="grp" id="g-add"><h3>식품첨가물 품목 <span class="tag violet">첨가물</span> <small>식품첨가물공전 · 누르면 사용기준</small></h3><div class="addl">${add.map(r => { const nm = addNames(r); const u = one(r.use || "").replace(/\s+/g, " "); return `<button class="addb" data-go="add" data-q="=${esc(nm[0])}"><div class="ah">${ic("flask")}<b>${esc(nm[0])}</b>${nm[1] ? `<span>${esc(nm[1])}</span>` : ""}<span class="tag gray">${esc(r.cat)}</span></div>${r.p ? `<div class="ar"><em>주용도</em>${esc(r.p)}</div>` : ""}<div class="ar" title="${esc(/^II\.\s*2\.\s*1\)/.test(u) ? u + " — " + ADDGEN : u)}"><em>사용기준</em>${esc(/^II\.\s*2\.\s*1\)/.test(u) ? "제한 없음 · 필요한 최소량 (II. 2. 1)" : u.length > 70 ? u.slice(0, 70) + "…" : u)}</div></button>`; }).join("")}</div></div>`;
    h += grp("fl", "천연향료 기원물질", "식품첨가물공전 [표 1]", '<span class="tag violet">향료</span>', L.fl, r => card(r, ""));
    if (ours.length) h += `<div class="grp" id="g-our">${ourLine(q, null, true)}</div>`;
    if (RDB) { const rl = rdbLine(q); if (rl) h += `<div class="grp" id="g-rdb">${rl}</div>`; }
    h += `</div>`;
    out.innerHTML = h + `</div>`;
    { const ce = $("#mo_end"); if (ce) ce.onchange = () => $$("#g-our tr[data-end=\"1\"]").forEach(t => t.style.display = ce.checked ? "" : "none"); }
    $$("#mout .ourf button").forEach(b => b.onclick = () => { $$("#mout .ourf button").forEach(x => x.setAttribute("aria-pressed", x === b)); const k = b.dataset.of; $$("#ouritems .item").forEach(it => it.style.display = k === "all" || (k === "imp" && it.dataset.imp === "1") || (k === "dom" && it.dataset.imp === "0") || (k === "live" && it.dataset.end === "0") ? "" : "none"); });
    kindBox(q); abroadBox(q, A);
    $$("#mout [data-jump]").forEach(b => b.onclick = () => { const t = $("#g-" + b.dataset.jump); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); else if (b.dataset.jump === "pe") go("pest", q); else if (b.dataset.jump === "rc") go("prod", q, "recall"); else if (b.dataset.jump === "fa") go("prod", q, "fail"); });
  });
}


function vSpec(v, q, sub) {
  const m = modOf("spec");
  const stabs = t => `<div class="tabs"><button data-go="spec" aria-selected="${t === "list"}">원료 목록</button></div>`;
  if (sub === "cmp" && 0) { v.innerHTML = head(m) + stabs("cmp") + `<div class="panel" id="cmpv"></div>`; return cmpView($("#cmpv")); }
  if (sub === "common" && 0) { v.innerHTML = head(m) + stabs("common") + `<div class="panel" id="cmv"></div>`; return commonView($("#cmv")); }
  if (sub === "nutri") { v.innerHTML = head(m) + stabs("nutri") + `<div class="panel" id="nuv"></div>`; return nutriView($("#nuv"), q); }
  const exact = q && (ITEMS.find(x => norm(x.name) === norm(q)) || (() => { const qs = expand(q), h = ITEMS.filter(x => matchQ(qs, x.name)); return h.length === 1 ? h[0] : null; })());
  if (exact) return specDetail(v, exact);
  v.innerHTML = head(m) + `<div class="panel">${searchBox("sq", "원료명·성분·기능성으로 찾기", q, null)}<div class="tabs" style="margin:14px 0 0" id="skind"><button data-k="" aria-selected="true">전체 ${ITEMS.length}</button><button data-k="기능성 원료" aria-selected="false">기능성 원료 ${ITEMS.filter(x => x.kind === "기능성 원료").length}</button><button data-k="영양성분" aria-selected="false">영양성분 ${ITEMS.filter(x => x.kind === "영양성분").length}</button></div><div id="sout" style="margin-top:14px"></div></div>`;
  let kind = "";
  $$("#skind button").forEach(b => b.onclick = () => { kind = b.dataset.k; $$("#skind button").forEach(x => x.setAttribute("aria-selected", x === b)); draw(); });
  const draw = () => {
    const q = $("#sq").value.trim(), qs = q ? expand(q) : [];
    const list = ITEMS.filter(x => (!kind || x.kind === kind) && (!q || matchQ(qs, x.name + "|" + x.content + "|" + x.func + "|" + x.rawm)));
    $("#sout").innerHTML = (q ? synLine(q, qs) : "") + (list.length ? `<div class="cgrid" style="margin-top:8px">${list.map(x => `<div class="ccard" role="button" tabindex="0" data-go="spec" data-q="${esc(x.name)}">${cmpBtn(x.name, true)}<div class="t"><span class="c">${esc(x.code)}</span>${hl(x.name, q)}</div><dl class="sdl"><dt>함량</dt><dd>${hl(one(x.content || x.rawm || "—"), q)}</dd><dt>섭취량</dt><dd>${esc(one(x.intake || "—").replace(/^\(가\)\s*/, "").replace(/^[^:]{0,40}:\s*/, ""))}</dd></dl>${x.delay ? '<span class="tag orange">시행 예정 개정</span>' : ""}</div>`).join("")}</div>` : emptyBox("고시형 원료에서 찾지 못했어요", "개별인정 원료이거나 일반 식품원료일 수 있어요 — 원료 조회에서 확인해 보세요.", suggest(q, ITEMS.map(x => x.name))));
  };
  bindSearch("sq", draw);
}
const short = (s, n) => s.length > n ? s.slice(0, n) + "…" : s;

function commonView(box) {
  const d = GJ.find(x => x.t === "공통기준및규격"); if (!d) { box.innerHTML = emptyBox("공통 기준 원문이 없어요", "", null); return; }
  const L = d.x.split("\n"), find = re => (L.find(l => re.test(l)) || "").trim();
  const start = L.findIndex(l => /제품의 규격은 제 ?2\. ?공통 기준 및 규격/.test(l) || /^1\)\s*기능성 원료 및 이를 사용하여/.test(l.trim()));
  const key = [["붕해시험", find(/붕해시험규격을 적용/)], ["세균수 (액상)", find(/세균수 규격/)], ["중금속 (개별 규격 없을 때)", find(/중금속 규격은 납/)], ["두 가지 이상 원료", find(/두 가지 이상의 기능성 원료를 사용하는 경우/)], ["비타민·무기질 최소함량 이상 첨가", find(/최소함량기준 이상으로 첨가된 제품/)], ["수출용", find(/수출을 목적으로 하는/)]].filter(r => r[1]);
  box.innerHTML = `<div class="note info" style="margin-bottom:10px">${ic("info-circle")}<div><b>모든 건기식 최종제품에 공통으로 걸리는 규격</b>이에요. 원료별 규격과 별개로 붕해·세균수·중금속(납·카드뮴) 등은 여기 기준을 같이 맞춰야 해요. 공급사 스펙·COA 검토 때 원료 규격과 함께 보세요.<br><small>「건강기능식품의 기준 및 규격」 ${GJNO} 제2. 공통 기준 및 규격</small></div></div>
    <div class="rows">${key.map(([k, t]) => `<div class="r"><div class="k">${ic("shield-check")}${k}${copyBtn(t)}</div><div class="v">${esc(t.replace(/^\(?\d+\)\s*/, ""))}</div></div>`).join("")}</div>
    <details class="acc" open><summary>${ic("book")}공통 기준 및 규격 원문 <small>제2.</small></summary><div class="in law">${lawHtml(start > 0 ? L.slice(start - 2) : L, "")}</div></details>
    <div class="note info" style="margin-top:12px">${ic("info-circle")}<div>잔류농약·동물용의약품은 「식품의 기준 및 규격」을 따르므로 <b>잔류농약·동물약</b> 메뉴에서 확인하세요. 원료별 규격은 각 원료 화면에서 공통 규격과 함께 적용돼요.</div></div>`;
}

function nutriView(box, q) {
  const an = GJ.filter(d => d.g === "별표" && /영양/.test(d.t + d.x.slice(0, 200)));
  let cur = 0;
  const draw = () => { const d = an[cur], qq = ($("#nuq") || {}).value || ""; $("#nuo").innerHTML = `<div style="color:var(--ink-3);font-size:13px;margin-bottom:6px">「건강기능식품의 기준 및 규격」 ${GJNO} · ${esc(d.t)}</div>` + lawHtml(d.x.split("\n").filter(l => !qq.trim() || l.includes("|") === false || l.toLowerCase().includes(qq.trim().toLowerCase()) || /^\|\s*(영양성분|구분|단위)/.test(l.trim())), qq); };
  box.innerHTML = an.length ? `<div class="note info" style="margin-bottom:10px">${ic("info-circle")}<div><b>[별표 2] 1일 영양성분 기준치</b> — 비타민·무기질 함량을 "기준치 대비 %"로 표시하거나, 최소함량(기준치의 30%) 이상인지 볼 때 써요.<br><b>[별표 3] 한국인 영양소 섭취기준</b> — 성별·연령별 권장·상한 섭취량이에요. 일일섭취량이 상한을 넘지 않는지 볼 때 써요. 표가 넓으면 옆으로 밀어서 보세요.</div></div><div class="tabs" id="nut">${an.map((d, i) => `<button data-i="${i}" aria-selected="${!i}">${esc((d.x.match(/\[별표\s*\d\]/) || [""])[0])} ${esc(d.t.replace(/^별표\d_?/, ""))}</button>`).join("")}</div>${searchBox("nuq", "영양성분명으로 줄 찾기 (예: 비타민C)", q || "", null)}<div class="panel law" id="nuo" style="box-shadow:none;padding:12px 0 0"></div>` : emptyBox("영양성분 기준치 별표를 찾지 못했어요", "", null);
  if (!an.length) return;
  $$("#nut button").forEach(b => b.onclick = () => { cur = +b.dataset.i; $$("#nut button").forEach(x => x.setAttribute("aria-selected", x === b)); draw(); });
  $("#nuq").addEventListener("input", deb(draw)); draw();
}

function specExtras(x) {
  const nm = norm(x.name), revs = REV.filter(r => norm(r.body).includes(nm)).slice(0, 12);
  const txt = norm([x.content, x.spraw, x.spfin].join(" "));
  const tests = GJ.map((d, i) => ({ d, i })).filter(o => o.d.g === "시험법" && /^\d-\d+/.test(o.d.c) && !/^2-/.test(o.d.c)).filter(o => o.d.t.split(/[,·_\/]/).map(s => norm(s.replace(/시험법$/, ""))).some(s => s.length >= 2 && txt.includes(s)));
  return (tests.length ? `<div class="actions" style="margin:6px 0 4px"><span style="font-size:13px;color:var(--ink-3);align-self:center">관련 시험법</span>${tests.slice(0, 6).map(o => `<button class="abtn" data-go="test" data-sub="${o.i}">${ic("microscope")}${esc(o.d.c)} ${esc(o.d.t.replace(/_/g, "/"))}</button>`).join("")}</div>` : "")
    + (revs.length ? `<details class="acc"><summary>${ic("history")}이 원료 개정 이력 <small>${revs.length}건 · 개정연혁 본문에 원료명이 나온 개정</small></summary><div class="in">${revs.map(r => { const s = r.body.split(/부\s*칙/)[0], p = norm(s).indexOf(nm); const i0 = Math.max(0, s.indexOf(x.name) - 60); return `<div style="padding:6px 0;border-bottom:1px dashed var(--line);font-size:13.5px"><b>${esc(r.no)}</b> <span style="color:var(--ink-2)">…${hl(s.slice(i0, i0 + 220).replace(/\s*○\s*/g, " · "), x.name)}…</span></div>`; }).join("")}</div></details>` : "");
}
function specDetail(v, x) {
  const d = GJ[x.i], sk = specKey(x.name), inFood = M.some(r => r.source === "식품원료(별표1)" && norm(r.name) === norm(x.name));
  v.innerHTML = `<button class="back" data-go="spec">${ic("arrow-left")}원료 규격 목록</button><div class="panel">
    <div class="dhead"><h2>${esc(x.name)}</h2><span class="code">제3. ${esc(x.code)}</span><span class="tag green">${ic("circle-check")}고시형 원료</span><span class="tag gray">${esc(x.kind)}</span>${inFood ? '<span class="tag blue">식품원료 별표1</span>' : ""}${x.delay ? '<span class="tag orange">시행 예정 개정</span>' : ""}<span style="margin-left:auto;display:flex;gap:6px">${cmpBtn(x.name)}${favBtn("spec|" + x.name, x.name)}</span></div>
    <div style="color:var(--ink-3);font-size:13px">「건강기능식품의 기준 및 규격」 ${GJNO} · 시행 ${fmtDate(I ? I.gongjeon.eff : "")}</div>
    <div class="metrics">${[["기능성분(지표성분) 함량", x.content], ["규격 · 원료성 제품", x.spraw], ["일일섭취량", x.intake]].filter(r => r[1]).map(([l, t]) => `<div class="metric"><div class="l">${l}${copyBtn(t)}</div><div class="x">${esc(t)}</div></div>`).join("")}</div>
    ${x.delay ? `<div class="note warn" style="margin-bottom:12px">${ic("calendar-event")}<div><b>아직 시행 전인 개정이 있어요.</b> ${esc(x.delay.no)} 부칙에서 이 조항은 ${esc(x.delay.when)}돼요. 그 전까지는 종전 규정을 따라요.</div></div>` : ""}
    <div class="rows">${[["plant", "원재료", x.rawm], ["box", "규격 · 최종제품", x.spfin], ["sparkles", "기능성", x.func], ["alert-triangle", "섭취 시 주의사항", x.caution]].filter(r => r[2]).map(([i, k, t]) => `<div class="r"><div class="k">${ic(i)}${k}${copyBtn(t)}</div><div class="v">${esc(t)}</div></div>`).join("")}</div>
    ${blocksOf(d.x).filter(b => b.t).map(b => `<details class="acc" ${b.t === "규격" ? "open" : ""}><summary>${ic({ 제조기준: "tool", 규격: "ruler-measure", 시험법: "microscope" }[b.t] || "list-details")}${esc(b.t)}</summary><div class="in law">${lawHtml(b.ls, "")}</div></details>`).join("")}
    
    ${specExtras(x)}</div>`;
}


function vPest(v, q, sub) {
  const m = modOf("pest");
  const ptabs = "";
  v.innerHTML = head(m) + ptabs + `<div class="panel"><div class="sbar"><label class="sbox">${ic("leaf")}<input id="pf" placeholder="식품명 (인삼·녹차·강황…)" value="${esc(q)}" autocomplete="off"></label><label class="sbox">${ic("flask")}<input id="pp" placeholder="농약명 한글·영문" autocomplete="off"></label></div><div id="pfood" class="pfood"></div><div id="pout" class="out"></div></div>`;
  $$("#view [data-f]").forEach(b => b.onclick = () => { $("#pf").value = b.dataset.f; $("#pp").value = b.dataset.p; draw(); });
  const pls0 = `<div class="note info">${ic("info-circle")}<div>[별표 4]에 따로 기준이 없는 농약은 <b>0.01 mg/kg 이하</b>(일률기준) — 식품공전 제2. 3. 식품일반의 기준 및 규격</div></div>`;
  const draw = () => {
    const fRaw = $("#pf").value.trim(), pRaw = $("#pp").value.trim(), fq = norm(fRaw), pq = norm(pRaw), out = $("#pout");
    const src = `<div style="font-size:12.5px;color:var(--ink-3)">${P ? esc(P.source) : ""}${P && P.note ? ` · ${esc(P.note)}` : ""} · (E)·(f)·T 등 약호는 [별표 4] 원문 주석 참고</div>`;
    { const F = [...new Set(PEST.map(r => r.food))], fqs0 = fq ? expand(fRaw) : [], hit = fq ? F.filter(x => fqs0.some(t => norm(x).includes(t))) : [];
      const cnt = x => PEST.reduce((a, r) => a + (r.food === x), 0), sel = hit.length > 1 && !hit.some(x => norm(x) === fq);
      $("#pfood").innerHTML = !fq ? `<div class="pfh">자주 찾는 식품</div>${["인삼", "홍삼", "녹차", "강황", "생강", "마늘", "블루베리", "크랜베리", "석류", "양파", "토마토", "대두", "현미", "귀리", "보리", "감귤", "사과", "포도"].filter(x => F.includes(x)).map(x => `<button data-pf="${esc(x)}">${esc(x)}</button>`).join("")}` : sel ? `<div class="pfh">식품 ${hit.length}종 — 골라 보세요</div>${hit.slice(0, 40).map(x => `<button data-pf="${esc(x)}">${hl(x, fRaw)} <small>${cnt(x)}</small></button>`).join("")}` : "";
      $$("#pfood [data-pf]").forEach(b => b.onclick = () => { $("#pf").value = b.dataset.pf; draw(); }); }
    if (!fq && !pq) { out.innerHTML = ""; return; }
    const fqs = fq ? expand(fRaw) : [], pqs = pq ? expand(pRaw) : [];
    PEST.forEach(r => { if (r.nf == null) { r.nf = norm(r.food); r.np = norm(r.ko + "|" + r.en); } });
    const rows = PEST.filter(r => (!fq || fqs.some(t => r.nf.includes(t))) && (!pq || pqs.some(t => r.np.includes(t))));
    const pls = "";
    if (!rows.length) { const foodOk = fq && PEST.some(r => norm(r.food).includes(fq)); out.innerHTML = (foodOk && pq ? `<div class="answer"><div class="big">0.01<small>mg/kg 이하</small></div><div><div class="t">${esc(fRaw)}에는 이 농약의 개별 기준이 없어요</div><div class="l">일률기준이 적용돼요</div></div></div>` : emptyBox("[별표 4]에서 찾지 못했어요", "식품명은 인삼 → 건삼·수삼·홍삼처럼 구체적으로 써 보세요.", fq ? suggest(fRaw, [...new Set(PEST.map(r => r.food))]) : suggest(pRaw, [...new Set(PEST.map(r => r.ko))]))) + pls + src; return; }
    const exact = fq ? rows.filter(r => fqs.includes(r.nf)) : rows;
    const base = exact.length ? exact : rows;
    if (fq && pq && new Set(base.map(r => r.food + r.ko)).size === 1) {
      const r = base[0], others = rows.filter(x => x !== r);
      out.innerHTML = `<div class="answer"><div class="big">${esc(r.v)}<small>mg/kg</small></div><div><div class="t">${esc(r.food)} · ${esc(r.ko)}</div><div class="l">${esc(r.en)} 잔류허용기준${others.length ? ` · 비슷한 식품: ${others.slice(0, 5).map(x => `${esc(x.food)} ${esc(x.v)}`).join(", ")}` : ""}</div></div></div>${src}`;
      return;
    }
    const foods = new Set(rows.map(r => r.food)), pests = new Set(rows.map(r => r.ko));
    out.innerHTML = `<div class="rhead"><b>${fq && !pq ? `${esc(fRaw)} — 농약 ${pests.size}종 기준` : pq && !fq ? `이 농약 — 식품 ${foods.size}종 기준` : `${rows.length}건`}</b>${csvBtn("pest", { name: "잔류농약기준", head: ["식품명", "농약명", "영문명", "기준(mg/kg)"], rows: rows.map(r => [r.food, r.ko, r.en, r.v]) })}</div><div class="tw"><table class="t"><thead><tr><th>식품명</th><th>농약명</th><th>영문명</th><th>기준 (mg/kg)</th></tr></thead><tbody>${rows.slice(0, 500).map(r => `<tr><td class="nm">${hl(r.food, fRaw)}</td><td>${hl(r.ko, pRaw)}</td><td class="code">${hl(r.en, pRaw)}</td><td class="num">${esc(r.v)}</td></tr>`).join("")}</tbody></table></div>${pls}${src}`;
  };
  $("#pf").addEventListener("input", deb(draw)); $("#pp").addEventListener("input", deb(draw)); draw(); setTimeout(() => $("#pf")?.focus(), 0);
}


 
const addNamesOf = r => { const s = r.n.replace(/\*+/g, ""), i = s.search(/\s(?=[A-Za-z0-9(])/), ko = i > 0 ? s.slice(0, i) : s, rest = i > 0 ? s.slice(i + 1) : "", [en, al] = rest.split(/\s*이명\s*:\s*/); return [ko, en || "", ...String(al || "").split(/;/)].map(x => x.trim()).filter(Boolean); };
 
const addPu = r => String(r.p || "").replace(/\(.*?\)/g, "").split(/\s+/).map(x => x.trim()).filter(Boolean);
let _ADDPU = null; const ADDPU = () => _ADDPU || (_ADDPU = Object.entries(ADD.items.reduce((a, r) => { new Set(addPu(r)).forEach(x => a[x] = (a[x] || 0) + 1); return a; }, {})).sort((a, b) => b[1] - a[1]));
const useKind = u => { u = String(u || ""); return /^II\.\s*2\.\s*1\)/.test(u) ? "제한 없음" : /사용하여서는 아니|사용하여서는 안/.test(u) ? "사용 금지 식품 있음" : /\d\s*(g|mg|μg|ppm)\s*\/\s*kg|이하이어야|이하로 사용|% 이하|ppm 이하/.test(u) ? "사용량 기준" : /에 한하여|에만 사용/.test(u) ? (/식품\s*또는\s*용도/.test(u) ? "사용 식품·목적 한정" : /목적/.test(u) ? "사용 목적 한정" : "사용 식품 한정") : "기타 조건"; };
const useLines = u => String(u || "").replace(/\s+(?=(\d{1,2}\.\s)|[①-⑳]|\(\d{1,2}\)\s)/g, "\n").split("\n").map(s => s.trim()).filter(Boolean);
const addDetail = r => { const nm = addNamesOf(r), u = r.use || "", ol = useHtml(u);
  return `<div class="adbox"><dl><dt>영문명</dt><dd>${esc(nm[1] || "—")}</dd>${nm.length > 2 ? `<dt>이명</dt><dd>${esc(nm.slice(2).join(", "))}</dd>` : ""}<dt>INS/CAS</dt><dd>${esc(r.ins || "—")}</dd><dt>주용도</dt><dd>${esc(r.p || "—")}</dd><dt>사용기준</dt><dd>${/^II\.\s*2\.\s*1\)/.test(u) ? ol : `<ol class="uol">${useLines(u).map(s => `<li>${esc(s)}</li>`).join("")}</ol>`}</dd></dl>
    <div class="actions" style="margin-top:10px"><button class="abtn" data-go="mat" data-q="${esc(nm[0])}">${ic("search")}원료 등재 확인</button><button class="abtn" data-go="prod" data-q="${esc(nm[0])}">${ic("package")}이 원료 쓴 제품</button></div>${OURM.length || RDB ? ourLine(nm[0], null, true) : ""}</div>`; };
function vAdd(v, q, sub) {
  const m = modOf("add"), tab = sub || "add";
  v.innerHTML = head(m) + `<div class="tabs"><button data-go="add" data-sub="add" aria-selected="${tab === "add"}">첨가물 품목 ${ADD.items.length}</button><button data-go="add" data-sub="fl" aria-selected="${tab === "fl"}">천연향료 기원물질 ${M.filter(r => /천연향료/.test(r.source)).length}</button></div><div class="panel"><div class="arow">${tab === "add" ? `<div class="dmseg acat" id="acat"><button data-k="" aria-pressed="true">전체</button>${[...new Set(ADD.items.map(r => r.cat))].map(c => `<button data-k="${esc(c)}" aria-pressed="false">${esc(c.replace("기구등의 살균·소독제", "살균소독제").replace("일반식품첨가물", "일반"))}</button>`).join("")}</div>` : ""}${searchBox("aq", tab === "add" ? "품목명" : "일반명·기원물질", q, null)}</div><div id="aout" class="out"></div></div>`;
  let cat = "", shown = 100;
  $("#apu") && ($("#apu").onchange = () => { shown = 100; draw(); }); $("#aus") && ($("#aus").onchange = () => { shown = 100; draw(); });
  $$("#acat button").forEach(b => b.onclick = () => { cat = b.dataset.k; $$("#acat button").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); });
  const draw = () => {
    const q0 = $("#aq").value.trim(), ex = q0.startsWith("="), q = ex ? q0.slice(1).trim() : q0, qs = q ? expand(q) : [], out = $("#aout"); 
    if (tab === "fl") {
      const list = M.filter(r => /천연향료/.test(r.source) && (!q || matchQ(qs, r.name + "|" + r.latin)));
      out.innerHTML = list.length ? `<div class="tw"><table class="t"><thead><tr><th>순번</th><th>일반명</th><th>기원물질명</th></tr></thead><tbody>${list.slice(0, 300).map(r => `<tr><td class="code">${esc(r.id)}</td><td class="nm">${hl(r.name, q)}</td><td>${hl(r.latin, q)}</td></tr>`).join("")}</tbody></table></div>` : emptyBox("찾지 못했어요", "", suggest(q, M.filter(r => /천연향료/.test(r.source)).map(r => r.name)));
      return;
    }
    const pu = "", us = "";
    const list = ADD.items.filter(r => (!cat || r.cat === cat) && (!pu || addPu(r).includes(pu)) && (!us || useKind(r.use) === us) && (!q || (ex ? addNamesOf(r).some(x => norm(x) === norm(q)) : matchQ(qs, r.n + "|" + (r.p || "")))));
    if (!list.length) { out.innerHTML = emptyBox("조건에 맞는 첨가물이 없어요", "영문명·이명으로도 찾아보세요.", q ? suggest(q, ADD.items.map(r => addNamesOf(r)[0])) : null); return; }
    const UKC = { "제한 없음": "green", "사용 목적 한정": "amber", "사용 식품 한정": "amber", "사용 식품·목적 한정": "amber", "사용량 기준": "blue", "사용 금지 식품 있음": "red", "기타 조건": "gray" };
    out.innerHTML = (q && !ex ? synLine(q, qs) : "") + `<div class="rhead"><b>${list.length}개 품목</b>${csvBtn("add", { name: "식품첨가물", head: ["품목명", "구분", "주용도", "INS/CAS", "사용기준 종류", "사용기준"], rows: list.map(r => [r.n.replace(/\*+/g, ""), r.cat, r.p || "", r.ins || "", useKind(r.use), r.use]) })}</div>
      <div class="tw"><table class="t addt"><thead><tr><th>품목명</th><th>구분</th><th>주용도</th><th>사용기준</th></tr></thead><tbody>${list.slice(0, shown).map((r, i) => { const nm = addNamesOf(r), uk = useKind(r.use); return `<tr class="clk" data-ai="${ADD.items.indexOf(r)}"><td><b>${hl(nm[0], q)}</b>${nm[1] ? `<small>${hl(nm[1], q)}</small>` : ""}</td><td>${esc(r.cat.replace("기구등의 살균·소독제", "살균소독제"))}${/\*\*/.test(r.n) ? "<small>영양강화제 겸용</small>" : /\*/.test(r.n) ? "<small>가공보조제 겸용</small>" : ""}</td><td>${esc(r.p || "—")}</td><td><span class="tag ${UKC[uk]}">${uk}</span></td></tr>`; }).join("")}</tbody></table></div>
      ${list.length > shown ? `<button class="xbtn" id="amore" style="margin-top:10px">더 보기 (${list.length - shown}개 남음)</button>` : ""}<div style="font-size:12px;color:var(--ink-3);margin-top:8px">${esc(ADD.source)}</div>`;
    $("#amore") && ($("#amore").onclick = () => { shown += 200; draw(); });
    $$("#aout tr[data-ai]").forEach(tr => tr.onclick = () => { const nx = tr.nextElementSibling; if (nx && nx.classList.contains("adet")) { nx.remove(); tr.classList.remove("on"); return; } tr.classList.add("on"); tr.insertAdjacentHTML("afterend", `<tr class="adet"><td colspan="4">${addDetail(ADD.items[+tr.dataset.ai])}</td></tr>`); });
    if (ex && list.length) $("#aout tr[data-ai]")?.click();
  };
  bindSearch("aq", draw);
}


const VETR = window.VET ? window.VET.rows.map(r => ({ ko: r[0], en: r[1], cls: r[2], food: r[3], v: r[4] })) : [];
function vVet(v, q) {
  const vn = `<div class="note info">${ic("info-circle")}<div><b>기준이 없을 때</b> — 소·돼지·닭·우유·달걀·어류는 <b>0.01 mg/kg 이하</b>(성장보조제·스테로이드성 항염증제는 불검출). 로열젤리·프로폴리스는 <b>벌꿀</b> 기준을 적용해요. 그 밖의 동물은 CODEX → 유사 동물 최저기준 → 항균제 0.01 mg/kg 순 — 식품공전 제2. 3. 8) (1)</div></div>`;
  const src = `<div style="font-size:12.5px;color:var(--ink-3)">${window.VET ? esc(window.VET.source) : ""} · ${new Set(VETR.map(r => r.ko)).size}종 ${VETR.length.toLocaleString()}건</div>`;
  $("#pv").innerHTML = `<div class="sbar"><label class="sbox">${ic("fish")}<input id="vf" placeholder="식품명 (소근육·닭고기·우유·벌꿀·어류 …)" value="${esc(q)}" autocomplete="off"></label><label class="sbox">${ic("pill")}<input id="vp" placeholder="동물용의약품명 한글·영문" autocomplete="off"></label></div><div id="vout" class="out"></div>`;
  const draw = () => {
    const fRaw = $("#vf").value.trim(), pRaw = $("#vp").value.trim(), out = $("#vout");
    
    const fAlias = /로열젤리|로얄젤리|프로폴리스/.test(fRaw) ? "벌꿀" : fRaw, fq = norm(fAlias), pq = norm(pRaw);
    if (!fq && !pq) { out.innerHTML = `${vn}${src}`; return; }
    const fqs = fq ? expand(fAlias) : [], pqs = pq ? expand(pRaw) : [];
    VETR.forEach(r => { if (r.nf == null) { r.nf = norm(r.food); r.np = norm(r.ko + "|" + r.en); } });
    const rows = VETR.filter(r => (!fq || fqs.some(t => r.nf.includes(t))) && (!pq || pqs.some(t => r.np.includes(t))));
    const aliasNote = fAlias !== fRaw ? `<div class="syn">로열젤리·프로폴리스는 <span>벌꿀</span> 기준으로 찾았어요</div>` : "";
    if (!rows.length) {
      out.innerHTML = aliasNote + emptyBox("[별표 5]에서 찾지 못했어요", "아래 기준이 없을 때 원칙을 확인하세요.", fq ? suggest(fAlias, [...new Set(VETR.map(r => r.food))]) : suggest(pRaw, [...new Set(VETR.map(r => r.ko))])) + vn + src;
      return;
    }
    const exact = fq ? rows.filter(r => fqs.includes(r.nf)) : rows, base = exact.length ? exact : rows;
    if (fq && pq && new Set(base.map(r => r.food + r.ko)).size === 1) {
      const r = base[0], others = rows.filter(x => x !== r);
      out.innerHTML = `${aliasNote}<div class="answer"><div class="big">${esc(r.v)}<small>${/^[\d.]+$/.test(r.v) ? "mg/kg" : ""}</small></div><div><div class="t">${esc(r.food)} · ${esc(r.ko)}</div><div class="l">${esc(r.en)} · ${esc(r.cls)}${others.length ? ` · 다른 부위: ${others.slice(0, 5).map(x => `${esc(x.food)} ${esc(x.v)}`).join(", ")}` : ""}</div></div></div>${vn}${src}`;
      return;
    }
    const data = { name: "동물용의약품_잔류허용기준", head: ["약품명", "영문명", "분류", "식품명", "기준(mg/kg)"], rows: rows.map(r => [r.ko, r.en, r.cls, r.food, r.v]) };
    out.innerHTML = `${aliasNote}<div class="rhead"><b>${rows.length.toLocaleString()}건</b>${csvBtn("vet", data)}</div><div class="tw"><table class="t"><thead><tr><th>약품명</th><th>영문명</th><th>분류</th><th>식품명</th><th>기준 (mg/kg)</th></tr></thead><tbody>${rows.slice(0, 500).map(r => `<tr><td class="nm">${hl(r.ko, pRaw)}</td><td class="code">${hl(r.en, pRaw)}</td><td class="sm">${esc(r.cls)}</td><td>${hl(r.food, fAlias)}</td><td class="num">${esc(r.v)}</td></tr>`).join("")}</tbody></table></div>${rows.length > 500 ? `<div style="font-size:13px;color:var(--ink-3)">500건만 표시 — 전체는 엑셀로 저장하세요</div>` : ""}${vn}${src}`;
  };
  $("#vf").addEventListener("input", deb(draw)); $("#vp").addEventListener("input", deb(draw)); draw(); setTimeout(() => $("#vf")?.focus(), 0);
}


let PRODR = null, prodLoading = false, prodCbs = [], PRODL = null, PRODLN = null, prodWaits = [];

const prodHas = cut => !!PRODR || !!(cut && PRODL && PRODL.length && String(PRODL[PRODL.length - 1].dt).replace(/\D/g, "") < cut);
const prodTo = cut => new Promise(res => { if (prodHas(cut)) return res(); prodWaits.push([cut, res]); loadProd(() => prodTick()); });
const prodTick = () => { const w = prodWaits; prodWaits = []; for (const x of w) if (prodHas(x[0])) x[1](); else prodWaits.push(x); };
setTimeout(() => { try { if (!PRODR && !prodLoading) loadProd(() => {}); } catch (_) {} }, 4000);
function loadProd(cb) {
  if (PRODR) return cb();
  prodCbs.push(cb); if (prodLoading) return; prodLoading = true;
  const s = document.createElement("script"); s.src = DBU("제품사례.js");
   
  s.onload = () => { const P = window.PROD; supReset(); if (P.rows) P.parts = 0; const all = [], mk = r => ({ n: r[0], co: P.cos[r[1]], dt: r[2], shp: P.shp[r[3]], raw: r[4], f: r[5], no: r[6] }); if (P.rows) for (const r of P.rows) all.push(mk(r));
    const NN = [];   all.asOf = P.asOf; PRODL = all; PRODLN = NN; const fin = () => { PRODR = all; PRODR.asOf = P.asOf; if (NN.length === all.length) PRODN = NN; prodCbs.forEach(f => f()); prodCbs = []; };
    const part = i => { if (i >= (P.parts || 0)) return fin(); const t = document.createElement("script"); t.src = DBU(`제품사례_${i}.js`); t.onload = () => { const A = window["PRODP_" + i] || []; try { delete window["PRODP_" + i]; } catch (_) {} for (const r of A) { const o = mk(r); all.push(o); NN.push({ raw: norm(o.raw), n: norm(o.n), co: norm(o.co) }); } t.remove(); prodTick(); setTimeout(() => part(i + 1), 20); }; t.onerror = s.onerror; document.body.appendChild(t); };
    part(0); };
  s.onerror = () => { prodLoading = false; const o = $("#prout"); if (o) o.innerHTML = emptyBox("제품 사례 데이터를 불러오지 못했어요", "자료\\검색데이터\\제품사례.js 파일이 있는지 확인하세요.", null); };
  document.body.appendChild(s);
}
let PRODN = null; 

const SAFE = window.SAFE || { recall: [], fail: [] };

const OURBY = new Map(OURM.map(o => [o.code, o]));

const coreName = s => String(s || "").replace(/^[\s{(\[]*(지|전|관|외|단|가|AU|au|직수입|외화|지정원료|개별인정|고시형)[)\]}]\s*/g, "").replace(/^\[[^\]]*\]\s*/, "").replace(/^\([^)]*\)\s*/, "").split(/[,/(]|\s{2,}/)[0].replace(/\s*(자사수입|HBL전용).*$/, "").trim();

const EN_DROP = /\b(extract|ext|p\.?e|powder|pwd|pdr|oil|juice|concentrate|conc|standardized|std|dry|dried|freeze|fd|spray|organic|natural|water|soluble|fruiting|body|fruit body|granule|granules|liquid|instant|fine|crude|refined|purified|food|grade|usp|ep|cws|beadlet|beadlets|dc|tg|ee|form|type|grams?|mesh|raw|whole|premium|plus|complex|blend)\b/gi;
function cleanName(s) {
  let t = coreName(s).replace(/^(전|관|지|외|단)\)/, "").replace(/\[[^\]]*\]/g, " ");
  if (!/[가-힣]/.test(t)) {
    t = t.replace(/\d+(\.\d+)?\s*%.*$/, " ").replace(/\b\d+\s*[:：]\s*\d+\b/g, " ").replace(/\d+(\.\d+)?\s*(iu|mg|g|cfu|b|x)\b/gi, " ").replace(EN_DROP, " ").replace(/\b[A-Z]{2}\b$/, " ").replace(/[^A-Za-z\s'’-]/g, " ").replace(/\s+/g, " ").trim();
  } else t = t.replace(/\d+(\.\d+)?\s*%.*$/, "").replace(/(추출분말|추출물|분말|농축액|농축분말|파우더|엑기스|추출액|건조)+$/, "").trim();
  return t || coreName(s);
}

const matQuery = s => findRawName(s) || cleanName(s); 
const GJCACHE = new Map();

let NAMEIDX = null;
const MODPRE = new RegExp("^(?:" + ["유기농", "유기", "발효", "국산", "국내산", "수입", "동결건조", "건조", "볶은", "볶음", "천연", "정제", "냉동", "살균", "강화", "발아", "알파", "프리미엄", "nfc", "적", "흑", "백", "청", "홍", "화이트", "레드", "블랙", "그린", "골드", "옐로우", "퍼플", "숙", "약"].map(x => norm(x)).join("|") + ")");

const MIXK = [
  ["향료", "flavor", /향\s*(분말|료|링|오일|액|파우더|베이스)|[가-힣]향\s*[\(#]|맛\s*분말|flavou?r|masking|vanilla nat|aroma\b/i],
  ["색소", "color", /색소|\blake\b|eurolake|carmoisine|ponceau|fd&c|exberry|\bshade\b|colou?r\b|카라멜색/i],
  ["캡슐 기제", "cap", /캡슐|캅셀|capsule|softgel/i],
  ["혼합원료", "mix", /premix|프리믹스|blend|혼합|믹스|\bmix|complex/i]];
const mixKind = s => { s = String(s || ""); { const mp = rawOf(s); if (mp && mp[0] === "향료") return { l: "향료", k: "flavor" }; if (mp && mp[0] === "혼합·가공") return { l: mp[2] || "혼합·가공", k: "mix" }; } for (const [l, k, re] of MIXK) if (re.test(s)) return { l, k }; return null; };
const MIXTXT = {
  flavor: ["향료 — 식품첨가물(향료)로 확인", "식품원료 목록이 아니라 식품첨가물공전 향료 기준으로 봐요 · 공급사 조성표(사용 원료·용매)와 천연/합성 구분을 받아 확인", "add", "향료"],
  color: ["색소 — 식품첨가물 사용기준 확인", "색소 품목명(예: 식용색소청색제1호, 카라멜색소)으로 첨가물 사용기준을 확인 · 알루미늄레이크는 쓸 수 있는 식품이 정해져 있음", "add", "색소"],
  cap: ["캡슐 기제 — 원재료별 확인", "젤라틴·HPMC·풀루란 등 원재료와 들어간 첨가물(색소·가소제)을 공급사 조성표로 확인", "add", ""],
  mix: ["혼합원료 — 구성 원료별 확인", "혼합원료는 목록에 하나로 오르지 않아요 · 공급사 배합비를 받아 원료마다 원료 찾기로 확인", "mat", ""] };

const ENRAW = { theanine: "테아닌", "l-theanine": "테아닌", selenomethionine: "셀레늄", "l-selenomethionine": "셀레늄", fibersol: "난소화성말토덱스트린", "난소화성 덱스트린": "난소화성말토덱스트린", steviol: "스테비올배당체", cpp: "카제인포스포펩타이드", dha: "DHA", epa: "EPA", collagen: "콜라겐", turmeric: "강황", curcumin: "강황", elderberry: "엘더베리", cranberry: "크랜베리", blueberry: "블루베리", grape: "포도", ginger: "생강", garlic: "마늘", spirulina: "스피루리나", chlorella: "클로렐라", lutein: "루테인", zinc: "아연", magnesium: "마그네슘", calcium: "칼슘", biotin: "비오틴", inulin: "이눌린", moringa: "모링가", maca: "마카", acerola: "아세로라", apple: "사과", lemon: "레몬", orange: "오렌지", mango: "망고", pomegranate: "석류", beet: "비트", carrot: "당근", broccoli: "브로콜리", soy: "대두", milk: "우유", oat: "귀리" };
let ENOK = null;
const cleanMat = s => String(s || "").replace(/[®™©]/g, "").replace(/^\{?[\(\[]?\s*(가|외|지|관|전|내)\s*[\)\]]\s*/, "").replace(/^\[[^\]]{1,6}\]\s*/, "").replace(/^\[[^\]]{1,6}\]\s*/, "");
 
let ORN = null; const rawOf = name => { if (!window.OURRAW) return null; if (!ORN) { ORN = new Map(); for (const o of OURM) { const x = OURRAW[o.code]; if (x) ORN.set(o.name, x); } } return ORN.get(name) || null; };
 
const FOODTYPE = /^(설탕|백설탕|황설탕|갈색설탕|과당|결정과당|포도당|고과당|고과당옥수수시럽|물엿|맥아당|말토오스|유당|젖당|소금|천일염|정제소금|정제수|물|주정|전분|옥수수전분|감자전분|덱스트린|말토덱스트린|난백|난황|난백분|난황분|전란분|계란|우유|탈지분유|전지분유|유청|유청분말|유청단백|버터|크림|치즈|요구르트|식초|사과식초|간장|된장|고추장|올리고당|프락토올리고당|이소말토올리고당|갈락토올리고당|자일로올리고당|당밀|조청|엿|쌀가루|밀가루|식용유|식물성유지)$/;
function findRawName(name) {
  const mp = rawOf(name); if (mp && mp[3] && !mp[1]) return null;   if (mp && mp[1] && !/향료|혼합/.test(mp[0])) return /^검증/.test(mp[2] || "") ? mp[1] : (findRawName0(mp[1]) || findRawName0(cleanMat(mp[1])) || mp[1]); 
  const a = findRawName0(name); if (a) return a;
  const c = cleanMat(name); if (c !== name) { const b = findRawName0(c); if (b) return b; }
  if (!ENOK && NAMEIDX) { const vs = new Set([...NAMEIDX].map(x => x[1])); ENOK = Object.entries(ENRAW).filter(([, v]) => vs.has(v)).map(([k, v]) => [/[가-힣]/.test(k) ? null : new RegExp("(^|[^a-z])" + k.replace(/-/g, "\\-") + "([^a-z]|$)"), k, v]); }
  const low = c.toLowerCase(); for (const [re, k, v] of ENOK || []) if (re ? re.test(low) : low.startsWith(k)) return v;
  return null;
}

const revDiff = code => { const g = GJ.find(x => x.c === code); if (!g) return []; const out = [], re = /([^\n]+)\n+\| 고시[^|\n]*?시행일\(([^)]*)\)[^|\n]*\|\n\| ([^\n]+?) \|/g; let m; while ((m = re.exec(g.x))) out.push({ before: m[1].trim(), when: m[2], after: m[3].trim() }); return out; };
function findRawName0(name) {
  if (!NAMEIDX) {
    const s = new Map();
    const add = (x, orig) => { const c = String(x || "").replace(/\([^)]*\)/g, "").trim(); const o = orig || c; if (!c) return;
      for (const v of [c, c.replace(/(나무|추출물|추출분말|분말|농축액|농축분말|가수분해물|추출액|오일|건조물)$/, "")]) { const n = norm(v); if (n.length >= 2 && (/[가-힣]/.test(n) ? true : n.length >= 6) && !s.has(n)) s.set(n, o); } };
    ITEMS.forEach(x => add(x.name));
    M.filter(r => !/천연향료|개별인정/.test(r.source)).forEach(r => { const nm = String(r.name).replace(/\([^)]*\)/g, "").trim(); add(nm); String(dash(r.aliases)).split(/[,/;]/).forEach(x => add(x, nm)); const lat = String(dash(r.latin)).split(/[,/;]/)[0].trim().split(/\s+/).slice(0, 2).join(" "); if (lat.length >= 8) add(lat, nm); });
    ADD.items.forEach(x => { const nm = x.n.replace(/\*+/g, ""), ko = nm.split(/\s(?=[A-Za-z])/)[0]; add(ko); add(nm.slice(ko.length).trim(), ko); });
    SYN.forEach(g => { const head = DISP.get(g[0]) || g[0]; g.forEach(t => { if (t.length >= 4 && !s.has(t)) s.set(t, head); }); });
    NAMEIDX = [...s].sort((x, y) => y[0].length - x[0].length);
  }
  if (/lactobacillus|bifidobacterium|lactococcus|lacticaseibacillus|lactiplantibacillus|limosilactobacillus|probiotic|유산균|비피더스|plantarum|rhamnosus|acidophilus|lactis|paracasei|bifidum|longum|breve|\bcfu\b|\b\d+\s?b\b.*strain|strain/i.test(name)) return "프로바이오틱스";
  const n = norm(coreName(name)); if (n.length < 2) return "";
  
  const st2 = [n]; for (let s = n, m; (m = s.match(MODPRE)) && st2.length < 6; ) { s = s.slice(m[0].length); st2.push(s); }
  for (const [k, orig] of NAMEIDX) { if (/[가-힣]/.test(k) && k.length <= 2) { if (st2.some(s => s.startsWith(k) && !/^(당|자놀|라|키|스)/.test(s.slice(k.length)))) return orig; } else if (n.includes(k)) return orig; }
  const c = norm(cleanName(name)); if (c.length >= 3) { for (const g of SYN) if (g.some(t => t.length >= 3 && (t === c || c.includes(t)))) return DISP.get(g[0]) || g[0]; const a = aliasMap().get(c); if (a) for (const x of a) if (/[가-힣]/.test(x)) return DISP.get(x) || x; }
  return "";
}
 
const VF = (b, mp) => { if (!b || !mp || !mp[3] || b.mix || b.unk) return b; const ev = String(mp[2] || "").replace(/^검증:\s*/, ""), res = mp[3], x = { ...b }, fm = true;  
  if (fm && res === "식품원료") x.food = ["ok", "circle-check", "식품원료 등재", ev];
  else if (fm && res === "제한적") x.food = ["warn", "alert-circle", "제한적 사용 원료", ev];
  else if (fm && res === "사용불가") x.food = ["bad", "ban", "사용 불가", ev];
  else if (res === "미등재확인") x.food = /일반식품|목록 미수록|유가공|축산/.test(ev) ? ["ok", "bowl", "식품 (식품유형)", ev] : ["mute", "circle-minus", "목록 미등재", ev || "식품원료·첨가물 목록에 없음"];
  else if (fm && res === "식품첨가물") x.food = ["info", "flask", "식품첨가물 품목", ev];
  else if (res === "건기식만") { if (fm) x.food = ["mute", "circle-minus", "식품원료 목록에 없음", "건강기능식품 원료로만 등재"]; if (/고시형|공전\s*\d-\d+/.test(ev) && !/^고시형/.test(String(b.hf[2]))) x.hf = ["ok", "circle-check", "고시형 원료", ev]; else if (!b.hf[2] || /이력 없음|미등재/.test(String(b.hf[2]))) x.hf = /개별인정/.test(ev) ? ["warn", "lock", "개별인정형 원료", ev] : ["ok", "circle-check", "고시형 원료", ev]; }
  return x; };
function gjBrief(name) {
  const mk = mixKind(name); if (mk && (mk.k === "flavor" || mk.k === "color" || !findRawName(name))) return { mix: mk, q: name, food: ["mute"], hf: ["mute"], g3: [], pe: 0, rc: 0, fa: 0, delay: false };
  const k0 = findRawName(name); if (!k0) { const mp = rawOf(name); return mp ? { unk: mp[2] || mp[0] } : null; }
  const st = k0.replace(/(추출물|추출분말|분말|농축액|농축분말|가수분해물|추출액|오일|건조물)$/, ""), k = st.length >= 2 ? st : k0; 
  if (GJCACHE.has(k)) return VF(GJCACHE.get(k), rawOf(name));
  const A = analyzeMat(k), hf = A.hf[0] === "bad" && (A.L.a1.length || A.L.a2.length || A.L.a3.length) ? ["warn", "alert-circle", "부위 확인 필요", "[별표 5]에 일부 부위가 제조 사용 불가로 올라 있음"] : A.hf, r = { q: k, food: A.food, hf, g3: A.g3, pe: A.pe.length, rc: safeMatch(SAFE.recall, A.qs).length, fa: safeMatch(SAFE.fail, A.qs).length, delay: A.g3.some(x => x.delay) };
  GJCACHE.set(k, r); return VF(r, rawOf(name));
}
const TAGC = { ok: "green", warn: "amber", bad: "red", info: "blue", mute: "gray" };
const gjTags = b => b && b.mix ? `<span class="tag gray">${esc(b.mix.l)}</span><span class="tag gray">${esc(MIXTXT[b.mix.k][0].split(" — ")[1])}</span>` : gjTags0(b);
const gjTags0 = b => !b ? '<span class="tag gray">원료명 확인 필요</span>' : b.unk ? `<span class="tag gray" title="${esc(b.unk)}">원료 확인 불가</span>` : `<span class="tag ${TAGC[b.food[0]]}">${esc(b.food[2])}</span><span class="tag ${TAGC[b.hf[0]]}">${esc(b.hf[2])}</span>${b.g3.length ? `<span class="tag green">${esc(b.g3[0].code)} ${esc(one(b.g3[0].content || "").slice(0, 28))}</span>` : ""}${b.pe ? `<span class="tag orange">잔류 ${b.pe}</span>` : ""}${b.delay ? '<span class="tag orange">시행 예정 개정</span>' : ""}${b.rc ? `<span class="tag red">회수 ${b.rc}</span>` : ""}${b.fa ? `<span class="tag red">부적합 ${b.fa}</span>` : ""}`;

function oursView(box, q) {
  let kind = "", live = true, shown = 60, gen = 0;
  box.innerHTML = `<div class="dmbar"><div class="dmseg" id="ouk" role="group"><button data-v="" aria-pressed="true">전체</button><button data-v="1" aria-pressed="false">수입</button><button data-v="0" aria-pressed="false">내자</button></div><label class="sbox" style="flex:1 1 300px">${ic("search")}<input id="ouq" placeholder="원료코드 · 자재명 · 원료명(한글·영문·다른 표기)" value="${esc(q || "")}" autocomplete="off"></label><label class="ouend"><input type="checkbox" id="oulive" checked> 단종 빼기</label></div><div id="ouo" class="out"></div>`;
  const cell = (cls, t, tip) => t ? `<span class="tag ${cls}"${tip ? ` title="${esc(tip)}"` : ""}>${esc(t)}</span>` : '<span style="color:var(--ink-3)">—</span>';
  const foodC = b => !b ? cell("gray", "원료명 확인 중") : b.unk ? cell("gray", "원료 확인 불가", b.unk) : b.mix ? cell("gray", {flavor:"향료",color:"색소",cap:"캡슐 기제"}[b.mix.k] || "혼합·가공", b.mix.l) : cell(TAGC[b.food[0]], String(b.food[2]).replace(/ 등재$/, "").replace(/ 품목$/, ""), b.food[3]);
  const hfC = b => { if (!b || b.mix || b.unk) return cell(); if (b.g3.length) return cell("green", `고시형 ${b.g3[0].code}`, one(b.g3[0].content || "")); const t = String(b.hf[2] || ""); return /이력 없음|미등재|해당 없/.test(t) || !t ? cell() : cell(TAGC[b.hf[0]], t, b.hf[3]); };
  const noteC = b => !b || b.mix || b.unk ? (b && b.mix && !/^(향료|색소|혼합·가공)$/.test(b.mix.l) ? `<span class="onote" title="${esc(b.mix.l)}">${esc(b.mix.l)}</span>` : b && b.unk ? `<span class="sm" style="color:var(--ink-3)">${esc(b.unk)}</span>` : "") : `${b.rc ? `<span class="tag red">회수 ${b.rc}</span>` : ""}${b.fa ? `<span class="tag red">부적합 ${b.fa}</span>` : ""}${b.pe ? `<span class="tag orange">잔류기준 ${b.pe}</span>` : ""}${b.delay ? '<span class="tag orange">개정 예정</span>' : ""}`;
  const fill = my => { const tr = [...$$("#ouo tr[data-i]")].filter(x => !x.dataset.done); let k = 0; const step = () => { if (my !== gen) return; const t0 = performance.now(); while (k < tr.length && performance.now() - t0 < 30) { const x = tr[k++], o = OURM[+x.dataset.i], b = gjBrief(o.name); x.dataset.done = 1; x.children[3].innerHTML = foodC(b); x.children[4].innerHTML = hfC(b); x.children[5].innerHTML = noteC(b); x.dataset.q = matQuery(o.name); } if (k < tr.length) setTimeout(step, 0); }; step(); };
  const draw = keep => {
    if (!keep) shown = 60; const my = ++gen;
    const qq = $("#ouq").value.trim(), qs = qq ? expand(qq) : [];
    if (!OURN) OURN = OURM.map(o => norm(o.hay));
    const hits = qq && !/^\d{3,}$/.test(qq) ? new Set(ourMatch(qs).map(o => o.code)) : null;
    const res = []; OURM.forEach((o, i) => { if ((kind === "" || String(o.imp) === kind) && (!live || !o.end) && (!qq || o.code.includes(qq) || (hits && hits.has(o.code)))) res.push(i); });
    const data = { name: "우리자재", head: ["원료코드", "자재명", "영문명", "구분", "원산국", "상태"], rows: res.map(i => { const o = OURM[i]; return [o.code, o.name, o.en, o.imp ? "수입" : "내자", o.co, o.end ? "단종" : ""]; }) };
    $("#ouo").innerHTML = res.length ? `<div class="rhead"><b>${res.length.toLocaleString()}건</b><span>SAP 자재마스터 · ${esc(window.OURMAT ? window.OURMAT.asOf : "")}</span>${csvBtn("ours", data)}</div>
      <div class="tw"><table class="t out2"><thead><tr><th>원료코드</th><th>자재명</th><th>원산국</th><th>식품</th><th>건강기능식품</th><th>참고</th></tr></thead><tbody>${res.slice(0, shown).map(i => { const o = OURM[i]; return `<tr class="clk" data-i="${i}" data-go="mat" data-q="${esc(matQuery(o.name))}" title="${esc(o.name)}${o.en && o.en !== o.name ? "\n" + esc(o.en) : ""}"><td class="code">${esc(o.code)}</td><td class="nm">${qq ? hlAny(o.name, qs) : esc(o.name)}</td><td>${esc(o.co || "—")}</td><td></td><td></td><td></td></tr>`; }).join("")}</tbody></table></div>${res.length > shown ? `<button class="more" id="oumore">더 보기 ${ic("chevron-down")}</button>` : ""}<div style="font-size:12.5px;color:var(--ink-3)">식품·건강기능식품 칸은 자재명에서 읽은 원료명으로 판정했어요. 줄을 누르면 원문 근거가 나와요.</div>`
      : emptyBox("우리 자재에서 찾지 못했어요", "원료코드나 다른 표기로 찾아보세요.", null);
    const mb = $("#oumore"); if (mb) mb.onclick = () => { shown += 60; draw(true); };
    fill(my);
  };
  $$("#ouk button").forEach(b => b.onclick = () => { kind = b.dataset.v; $$("#ouk button").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); });
  $("#oulive").onchange = e => { live = e.target.checked; draw(); };
  $("#ouq").addEventListener("input", deb(() => draw(), 250)); draw(); setTimeout(() => $("#ouq")?.focus(), 0);
}

const PO = window.PODATA ? window.PODATA.rows.map(r => Object.fromEntries(window.PODATA.cols.map((c, i) => [c, r[i]]))) : [];

const TEAMINFO = (window.TEAMINFO || []);
const TEAM = TEAMINFO.map(t => t[0]);

const PO_ALIAS = Object.fromEntries(TEAMINFO.map(t => [t[0], t[3]]));
const isPerson = (by, p) => { const b = String(by || "").trim().toLowerCase(); return b === String(p).toLowerCase() || b.startsWith(String(p).toLowerCase() + "(") || (PO_ALIAS[p] || []).includes(b); };
function vPo(v, q, sub) {
  const m = modOf("po");
  let me = store.get("pg_me") || "";
  if (!me) {
    v.innerHTML = head(m) + `<div class="panel"><div style="font-weight:700;font-size:16px;margin-bottom:10px">누구의 발주를 볼까요? <small style="font-weight:400;color:var(--ink-3)">처음 한 번만 고르면 이 PC가 기억해요</small></div><div class="recent">${TEAMINFO.map(t => `<button data-me="${esc(t[0])}" style="font-size:15px;padding:8px 16px">${esc(t[0])} <small style="color:var(--ink-3)">${esc(t[2])}</small></button>`).join("")}</div></div>`;
    $$("[data-me]").forEach(b => b.onclick = () => { store.set("pg_me", b.dataset.me); vPo(v, q, sub); });
    return;
  }
  
  const lineDone = r => (r.q > 0 && r.gr >= r.q) || (r.done && r.gr > 0);
  const owner = r => { if (r.ern) { const t = TEAMINFO.find(t => t[1] === r.ern); if (t) return t[0]; } return TEAM.find(p => isPerson(r.by, p)) || "~"; };
  const POS = (() => { const g = new Map(); for (const r of PO) { if ((r.d || "") < "2026-01-01") continue;   
 let o = g.get(r.po); if (!o) g.set(r.po, o = { po: r.po, d: r.d, by: r.by, ern: r.ern || "", lines: [] }); o.lines.push(r); if (r.d > o.d) o.d = r.d; }
    return [...g.values()].map(o => { o.done = o.lines.every(lineDone); o.part = !o.done && o.lines.some(r => r.gr > 0); o.next = o.lines.filter(r => !lineDone(r)).map(r => r.due || r.first || "").filter(Boolean).sort()[0] || ""; o.last = o.lines.map(r => r.last || "").sort().pop() || ""; o.who = owner(o.lines[0]); return o; }); })();
  const tab = sub === "done" ? "done" : "open"; let who = store.get("pg_powho") || "me", pick = "", shown = 40, flagOnly = store.get("pg_poflag") === "1";
  const SUPA = new Map(); (supplierAlerts() || []).filter(a => matOfSup(a.name, a.sup.mats)).forEach(a => { const k = vnorm(a.sup.name); (SUPA.get(k) || SUPA.set(k, []).get(k)).push(a); });
  const lineFlags = r => { const b = gjBrief((OURBY.get(r.mat) || {}).name || r.n), out = [];
    if (b && b.hf[0] === "bad") out.push(["red", "건기식 제조 사용 불가", b.hf[3]]);
    if (b && b.hf[2] === "부위 확인 필요") out.push(["amber", "사용 부위 확인", b.hf[3]]);
    if (b && b.delay) { const x = b.g3.find(g => g.delay); out.push(["amber", "규격 개정 예정", x ? `${x.delay.no} ${x.delay.when}` : ""]); }
    const sa = r.v ? SUPA.get(vnorm(r.v)) : null; if (sa && sa.length) out.push(["red", "공급업체 회수·부적합", sa.slice(0, 2).map(a => `${a.name}(${a.t === "recall" ? "회수" : "부적합"})`).join(", ")]);
    return out; };
  const poFlags = o => { const m = new Map(); o.lines.forEach(r => lineFlags(r).forEach(x => { if (!m.has(x[1])) m.set(x[1], x); })); return [...m.values()]; };
  if (who !== "me" && who !== "all") who = "me";
  v.innerHTML = head(m) + `<div class="rhead" style="margin-bottom:12px"><button class="mebtn" id="mechg">${ic("user")}${esc(me)} <small>바꾸기</small></button><div class="tabs" style="margin:0"><button data-go="po" aria-selected="${tab === "open"}">진행 중</button><button data-go="po" data-sub="done" aria-selected="${tab === "done"}">완료</button></div><div class="tabs" id="powho" style="margin:0"><button data-w="me">내 발주</button><button data-w="all">전체</button></div></div><div class="tabs" id="poteam" style="margin:-4px 0 12px"></div><div class="panel">${searchBox("poq", "PO번호 · 품목코드 · 품목명", q, null)}<div id="poo" class="out"></div></div>`;
  const paintWho = () => $$("#powho button").forEach(b => b.setAttribute("aria-selected", b.dataset.w === who)); paintWho();
  $("#mechg").onclick = () => { store.set("pg_me", ""); vPo(v, q, sub); };
  const draw = keep => {
    if (!keep) shown = 40;
    const qq = $("#poq").value.trim(), qs = qq ? expand(qq) : [], digits = /^\d{4,}$/.test(qq);
    const inTab = o => tab === "open" ? !o.done : o.done;
    const base = POS.filter(inTab);
    if (who === "all") { const cnt = {}; base.forEach(o => cnt[o.who] = (cnt[o.who] || 0) + 1);
      $("#poteam").innerHTML = [["", "모두", base.length], ...TEAM.map(p => [p, p, cnt[p] || 0]), ["~", "팀 밖·미기재", cnt["~"] || 0]].map(([k, n, c]) => `<button data-p="${esc(k)}" aria-selected="${pick === k}">${esc(n)}</button>`).join("");
      $$("#poteam button").forEach(b => b.onclick = () => { pick = b.dataset.p; draw(); });
    } else $("#poteam").innerHTML = "";
    const person = who === "me" ? me : pick;
    let rows = base.filter(o => (!person || o.who === person) && (!qq || (digits ? (o.po.includes(qq) || o.lines.some(r => r.mat.includes(qq))) : o.lines.some(r => qs.some(t => norm(r.n + "|" + ((OURBY.get(r.mat) || {}).name || "")).includes(t))))));
    if (flagOnly) rows = rows.filter(o => poFlags(o).length);
    rows.sort((a, b) => tab === "open" ? (a.next || "9").localeCompare(b.next || "9") : (b.last || b.d).localeCompare(a.last || a.d));
    const data = { name: `발주_${person || "전체"}_${tab === "open" ? "진행" : "완료"}`, head: ["PO번호", "항번", "담당", "PO일자", "품목코드", "품목명", "PO수량", "입고수량", "미입고", "단위", "납품일", "최종입고일", "상태", "식품원료", "건기식", "잔류농약 수", "공전 확인 필요"],
      rows: rows.flatMap(o => o.lines.map(r => { const b = gjBrief((OURBY.get(r.mat) || {}).name || r.n); return [o.po, r.it, o.who === "~" ? r.by : o.who, r.d, r.mat, r.n, r.q, r.gr, r.open, r.un, r.due || r.first, r.last, lineDone(r) ? "입고 완료" : r.gr > 0 ? "부분 입고" : "입고 대기", b ? b.food[2] : "", b ? b.hf[2] : "", b ? b.pe : "", lineFlags(r).map(x => x[1] + (x[2] ? ` (${x[2]})` : "")).join(" / ")]; })) };
    $("#poo").innerHTML = rows.length ? `<div class="rhead"><b>${who === "me" ? "내 발주" : "전체"}</b><span>${who === "me" ? esc(me) : pick === "~" ? "팀 밖·미기재" : pick ? esc(pick) : "전체"} · ${tab === "open" ? "다음 납품일 빠른 순" : "최근 입고 순"}</span><label class="chk" style="margin-left:auto"><input type="checkbox" id="poflag" ${flagOnly ? "checked" : ""}> 공전 확인 필요만</label>${csvBtn("po", data)}</div>
      <div class="items" style="grid-template-columns:1fr">${rows.slice(0, shown).map(o => { const fl = poFlags(o); return `<div class="item${fl.some(x => x[0] === "red") ? " flag-red" : fl.length ? " flag-amber" : ""}"><div class="h">${fl.map(x => `<span class="tag ${x[0]}" title="${esc(x[2] || "")}">${ic(x[0] === "red" ? "alert-triangle" : "alert-circle")}${esc(x[1])}</span>`).join("")}<span class="nm">PO ${digits ? hl(o.po, qq) : esc(o.po)}</span><span class="tag ${o.done ? "green" : o.part ? "amber" : "sky"}">${o.done ? "입고 완료" : o.part ? "부분 입고" : "입고 대기"}</span><span class="id">PO ${esc(o.d)}${o.next && !o.done ? ` · 다음 납품 ${esc(o.next)}` : ""}${o.done && o.last ? ` · 입고 ${esc(o.last)}` : ""}${who === "all" ? ` · <b>${esc(o.who === "~" ? (o.by || "미기재") : o.who)}</b>` : ""}</span></div>
        <div class="tw" style="margin-top:6px"><table class="t"><tbody>${o.lines.sort((a, b) => a.it.localeCompare(b.it, undefined, { numeric: true })).map(r => { const om = OURBY.get(r.mat), bb = gjBrief((om || {}).name || r.n); return `<tr><td class="code" style="width:60px">${esc(r.it)}</td><td><div class="nm" style="font-weight:700;white-space:normal">${!digits && qq ? hlAny(r.n, qs) : esc(r.n)}</div><div class="sm" style="color:var(--ink-3)">${digits ? hl(r.mat, qq) : esc(r.mat)}${om ? ` · ${esc(om.co || "")} ${om.imp ? "수입" : "내자"}` : ""} · 납품 ${esc(r.due || r.first || "-")}</div></td><td class="sm" style="white-space:nowrap">${r.q.toLocaleString()} ${esc(r.un)}<div style="color:${lineDone(r) ? "var(--green)" : "var(--orange)"}">${lineDone(r) ? "입고 " + esc(r.last || "완료") : r.gr > 0 ? `입고 ${r.gr.toLocaleString()} · 남은 ${r.open.toLocaleString()}` : "입고 대기"}</div></td><td class="sm tagcell">${gjTags(bb ? Object.assign({}, bb, { rc: 0, fa: 0 }) : bb)}${lineFlags(r).filter(x => x[1] === "공급업체 회수·부적합").map(x => `<div class="sm" style="color:var(--red,#c0392b)">${ic("alert-triangle")}${esc(vname(r.v))}: ${esc(x[2])}</div>`).join("")}${bb ? `<button class="lnk4" data-go="mat" data-q="${esc(bb.q)}">공전 보기</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div></div>`; }).join("")}</div>
      ${rows.length > shown ? `<button class="more" id="pomore">더 보기 ${ic("chevron-down")}</button>` : ""}
      <div style="font-size:12.5px;color:var(--ink-3)">${TT("po_src", "SAP · ")}${esc(window.PODATA.asOf)} 기준 · 2026년 PO부터 · 품목이 모두 입고되면 완료, 하나라도 남으면 진행 중 · 담당은 ${PO.some(r => r.ern) ? "PO 생성자 사번 기준" : "SAP 오더생성인 칸 기준(사번 연결 준비 중)"} · 단가·공급업체 미포함</div>`
      : emptyBox(tab === "open" ? "진행 중인 발주가 없어요" : "완료된 발주가 없어요", "전체로 바꾸거나 PO번호로 찾아보세요.", null);
    if ($("#poflag")) $("#poflag").onchange = e => { flagOnly = e.target.checked; store.set("pg_poflag", flagOnly ? "1" : "0"); draw(); };
    const mb = $("#pomore"); if (mb) mb.onclick = () => { shown += 40; draw(true); };
  };
  $$("#powho button").forEach(b => b.onclick = () => { who = b.dataset.w; store.set("pg_powho", who); pick = ""; paintWho(); draw(); });
  $("#poq").addEventListener("input", deb(() => draw(), 300)); draw();
}

const vname = s => String(s || "").replace(/^\s*\d{5,}\s+/, "").trim();
const vnorm = s => vname(s).replace(/\((구|사용)[^)]*\)|\([A-Za-z][^)]*\)/g, "").replace(/\(주\)|㈜|\(유\)|주식회사|유한회사|농업회사법인|영농조합법인|\s|[.,·()\-]/g, "").toLowerCase();

let OURSUP = null;

let SUPINFO = null;

const SIDO = [["서울","서울"],["부산","부산"],["대구","대구"],["인천","인천"],["광주","광주"],["대전","대전"],["울산","울산"],["세종","세종"],["경기","경기"],["강원","강원"],["충청북","충북"],["충북","충북"],["충청남","충남"],["충남","충남"],["전라북","전북"],["전북","전북"],["전라남","전남"],["전남","전남"],["경상북","경북"],["경북","경북"],["경상남","경남"],["경남","경남"],["제주","제주"]];

const regionOf = a => { const t = String(a || "").replace(/[(),]/g, " ").split(/\s+/).filter(Boolean); let sd = "", sg = "", i0 = 0;
  for (let i = 0; i < Math.min(t.length, 2); i++) { const s = SIDO.find(([p]) => t[i].startsWith(p)); if (s) { sd = s[1]; i0 = i + 1; break; } }
  const sg2 = new Set(); for (let i = i0; i < Math.min(t.length, i0 + 4); i++) { const m = t[i].match(/^([가-힣]{1,6})(시|군|구|읍|면)$/); if (m) sg2.add(m[1]); }
  return sd || sg2.size ? { sd, sg: sg2 } : null; };

const sameRegion = (a, b) => !!(a && b) && (!a.sd || !b.sd || a.sd === b.sd) && (a.sg.size && b.sg.size ? [...a.sg].some(x => b.sg.has(x)) : !!(a.sd && b.sd));
const supInfo = () => { if (SUPINFO) return SUPINFO; supInfo.B = null; SUPINFO = new Map(); const A = (window.SUPM && SUPM.addr) || {};
  const add = (code, nm, txt) => { const k = vnorm(nm); if (k.length < 2) return; const o = SUPINFO.get(k) || []; const reg = regionOf(A[code]); if (!o.some(e => e.k0 === txt)) o.push({ k0: txt, txt: reg ? txt + " · " + String(A[code]).split(/\s+/).slice(0, 3).join(" ") : txt, reg }); SUPINFO.set(k, o); };
  if (window.SUPM) for (const [c, nm, kind, live] of SUPM.rows) add(c, nm, `${vname(nm)}${vcode(c)} · ${live.length ? live.slice(0, 3).join(", ") + (live.length > 3 ? " 외" : "") : "SAP 등록 거래처(현재 사용 자재 없음)"}`);
  const P = window.PODATA; if (P && P.cols.includes("v")) { const iv = P.cols.indexOf("v"); P.rows.forEach(x => { const m = String(x[iv]).trim().match(/^(\d+)\s+(.*)$/); if (m) add(m[1], m[2], `${vname(m[2])} (${m[1]}) · 2026 발주`); }); }
  OURSUP = [...SUPINFO.keys()]; return SUPINFO; };
const SUPWC = new Map();
 
function supReset() { try { SUPWC.clear(); SUPMC.clear(); if (IMIDX_L && window.IMIDX) { IMIDX_L.supIm = new Array(IMIDX.D.im.length); IMIDX_L.supMf = new Array(IMIDX.D.mf.length); } } catch (_) {} }
const supWhy = co => { if (SUPWC.has(co)) return SUPWC.get(co); const w = supWhy0(co); SUPWC.set(co, w); return w; };

const supBase = k => String(k || "").replace(/(제?\d*공장|[가-힣]{0,4}(지점|사업장|센터|본사|공장)\d*)$/, "");
 
 
const supTxt = (c, nm, live) => `${vname(nm)} (${c}) · ${live.length ? live.slice(0, 3).join(", ") + (live.length > 3 ? " 외" : "") : "SAP 등록 거래처(현재 사용 자재 없음)"}`;
const supAliasMap = () => { if (supAliasMap.M) return supAliasMap.M; const M = supAliasMap.M = new Map(), AL = window.SUPALIAS || {}; if (!window.SUPM) return M; const R = new Map(SUPM.rows.map(r => [r[0], r])); for (const [c, names] of Object.entries(AL)) { const r = R.get(c); if (!r) continue; for (const nm of names) if (/[가-힣]/.test(nm)) { const k = vnorm(nm); if (k.length >= 2) M.set(k, (M.get(k) || []).concat({ k0: c, txt: supTxt(r[0], r[1], r[3]), reg: null })); } } return M; };
const supAlias = k => { const M = supAliasMap(); for (let L = k.length; L >= 2; L--) { const p = k.slice(0, L); if (!M.has(p)) continue; const rest = k.slice(L); if (siteOK(L, rest)) return M.get(p); } return null; };
const SITE = /^[가-힣]{0,4}?(제?\d*공장|\d*공장|지점|사업장|본사|물류센터)\d*$/;
let SUPBD = null, SUPADDR = "";
const SUPREG = new Set("서울 부산 대구 인천 광주 대전 울산 세종 경기 수원 성남 안산 안양 평택 화성 오산 이천 여주 김포 파주 양주 포천 용인 시흥 군포 의왕 하남 광명 고양 구리 안성 기흥 강원 춘천 원주 강릉 횡성 홍천 철원 충북 청주 충주 제천 음성 진천 오송 오창 괴산 증평 옥천 영동 단양 충남 천안 아산 공주 보령 서산 논산 당진 금산 예산 홍성 청양 전북 전주 익산 군산 정읍 남원 김제 완주 순창 고창 임실 진안 부안 전남 목포 여수 순천 나주 광양 담양 장성 영암 해남 경북 포항 경주 김천 안동 구미 영주 영천 상주 문경 경산 칠곡 의성 영양 청송 경남 창원 진주 통영 사천 김해 밀양 거제 양산 함안 거창 하동 산청 함양 칠서 제주".split(" "));    
const bdOf = s => { const b = new Set(); let p = 0; for (const t of vname(s).replace(/\(주\)|㈜|\(유\)/g, " ").split(/[\s()]+/)) { const v = vnorm(t); if (v) { p += v.length; b.add(p); } } return b; };
 
const siteOK = (L, rest) => !rest || (SITE.test(rest) && ((SUPBD && SUPBD.has(L)) || /^(제?\d*공장)\d*$/.test(rest) || (L >= 3 && (() => { const m = rest.match(/^([가-힣]{2,4}?)(제?\d*공장|지점|사업장)/); return !!(m && (SUPREG.has(m[1].slice(0, 2)) || (L >= 5 && SUPADDR && SUPADDR.includes(m[1].slice(0, 2))))); })())));
const supExact = k => { const I = supInfo(); if (!supInfo.B) { supInfo.B = new Map(); for (const s of OURSUP) if (s.length >= 4) supInfo.B.set(s, (supInfo.B.get(s) || []).concat(I.get(s)));
      if (window.SUPM) for (const [c, nm] of SUPM.rows) { const t = vname(nm).replace(/\(주\)|㈜|\(유\)/g, " ").trim().split(/\s+/); if (t.length < 2 || !SITE.test(vnorm(t[t.length - 1]))) continue; const b = vnorm(t.slice(0, -1).join(" ")), full = I.get(vnorm(nm)); if (b.length >= 4 && full) supInfo.B.set(b, (supInfo.B.get(b) || []).concat(full)); } }
  for (let L = k.length; L >= 4; L--) { const p = k.slice(0, L); if (!supInfo.B.has(p)) continue; const rest = k.slice(L); if (siteOK(L, rest)) return supInfo.B.get(p); } return null; };
 
const supForm = s => /유한책임회사/.test(s) ? "LLC" : /유한회사|\(유\)/.test(s) ? "유한" : /영농조합|영어조합/.test(s) ? "영농" : /협동조합|농협/.test(s) ? "조합" : /주식회사|\(주\)|㈜/.test(s) ? "주식" : "";
const supSdOf = a => { const r = regionOf(a); return r && r.sd || ""; };
const supBaseK = k => String(k || "").replace(/(제?\d*공장|[가-힣]{0,4}(지점|사업장|센터|본사|공장|점))\d*$/, "");
const supSure = (co, list, addr, formOnly) => { if (!list) return null; const f2 = supForm(co), amb = !formOnly && window.COAMB && COAMB[supBaseK(vnorm(co))], ssd = amb ? supSdOf(addr) : "";
  const r = list.filter(e => { const m = String(e.txt).match(/^(.*) \((\d+)\) ·/); if (!m) return true; const f1 = supForm(m[1]); if (f1 && f2 && f1 !== f2) return false; if (window.SUPDOUBT && (SUPDOUBT[m[2]] || []).some(x => vnorm(x) === vnorm(co))) return !!formOnly; if (!amb) return true; const sa = (window.SUPM && SUPM.addr[m[2]]) || ""; const sd = /[가-힣]/.test(sa) ? supSdOf(sa) : ""; return !!(sd && ssd && sd === ssd); });
  return r.length ? r : null; };
const supWhy0 = co => { const I = supInfo(), k = vnorm(co); if (k.length < 2) return null; SUPBD = bdOf(co); SUPADDR = (typeof coInfo === "function" && coInfo(co) || [""])[0] || ""; { const al = supAlias(k); if (al) return [...new Set(al.map(e => e.txt))]; const ex = supSure(co, supExact(k), SUPADDR); if (ex) return [...new Set(ex.map(e => e.txt))]; } if (window.SUPM && SUPM.src === "rdb") { const tk = vname(co).replace(/\((본점|본사|지점|[^)]*공장)\)/g, " ").replace(/\(주\)|㈜|\(유\)|주식회사|유한회사|농업회사법인|영농조합법인/g, " ").trim().split(/\s+/); if (tk.length > 1 && SITE.test(vnorm(tk[tk.length - 1]))) tk.pop(); const b = vnorm(tk.join(" "));   if (b.length >= 2 && I.get(b)) { if (b.length <= 3 && window.COAMB && COAMB[b] && !rdbPlaceOK(b, SUPADDR) && !rdbEvid(b, co) && !rdbSiteOf(b, co)) return null;   return [...new Set(I.get(b).map(e => e.txt))]; } }   const ci = typeof coInfo === "function" ? coInfo(co) : null, reg = ci ? regionOf(ci[0]) : ""; if (!reg) return null;
  const hit = OURSUP.filter(s => supSame(s, k)).flatMap(s => I.get(s)).filter(e => e.reg ? sameRegion(e.reg, reg) : false); return hit.length ? [...new Set(hit.map(e => e.txt))] : null; };
const isOurSup = co => !!supWhy(co);
 
const isOurAny = co => !!supWhy(co) || !!supMaybe(co);
 
const SUPMC = new Map();
const supMaybe = co => { if (SUPMC.has(co)) return SUPMC.get(co); let r = null; const k = vnorm(co); if (k.length >= 2 && !supWhy(co)) { const I = supInfo(); SUPBD = bdOf(co); SUPADDR = (typeof coInfo === "function" && coInfo(co) || [""])[0] || ""; { const e = supSure(co, I.get(k) || supExact(k), "", true); if (e) { r = [...new Set(e.map(x => x.txt))]; SUPMC.set(co, r); return r; } } SUPADDR = ""; for (let L = Math.min(k.length, 3); L >= 2; L--) { const p = k.slice(0, L); if (!I.has(p)) continue; if (siteOK(L, k.slice(L))) { r = [...new Set(I.get(p).map(e => e.txt))]; break; } } } SUPMC.set(co, r); return r; };
 
let FGRP = null;
const fGroupOf = mf => { if (!window.SUPGROUP || !window.SUPM) return null; if (!FGRP) { FGRP = new Map(); const R = new Map(SUPM.rows.map(r => [r[0], r])); for (const [c, names] of Object.entries(SUPGROUP)) { const r = R.get(c); if (!r) continue; for (const nm of names) { const j = fkey(nm).j; FGRP.set(j, (FGRP.get(j) || []).concat(supTxt(r[0], r[1], r[3]))); } } } const v = FGRP.get(fkey(mf).j); return v ? [...new Set(v)].join("\n") : null; };
const supMark = (t, w, kind) => kind === "G" ? `<b class="ourg" title="계열사 — 거래 업체와 같은 그룹의 다른 법인 · ${esc(w)}">${t}</b>` : kind === "M" ? `<b class="ourm" title="확인 필요 — 이름이 같은 SAP 거래처가 있지만 같은 회사인지 주소로 확인 안 됨 · ${esc(w)}">${t}</b>` : t;
 
const supSame = (s, k) => { if (s === k) return true; const [a, b] = s.length <= k.length ? [s, k] : [k, s]; if (a.length < 2 || !b.startsWith(a) || b !== k) return false; return siteOK(a.length, b.slice(a.length)); };
const fixLife = s => String(s || "").replace(/제조[이알시징잉질링]로부터/g, "제조일로부터").replace(/제조로부터/g, "제조일로부터");
const supTag = co => "";    
const coN = (co, t) => { const w = supWhy(co); if (w) return `<b class="ours"${rdbAt(w)} title="거래 업체 · ${esc(w.slice(0, 3).join("\n"))}${rdbAt(w) ? "\n누르면 연락처" : ""}">${t}</b>`; const m = supMaybe(co); return m ? supMark(t, m.slice(0, 3).join("\n"), "M") : t; };

const FINT = /음료|과자|캔디|빵|떡|면$|김치|소스|조미|즉석|어묵|만두|커피|절임|조림|건어포|김$|크림|젓갈|초콜릿|잼|두유|두부|장$|빙과|간편조리|묵류|카레|커리|차$|주$|아이스|시리얼|햄|소시지|드레싱|마요네즈|껌|체중조절|도시락|식사대용|유산균음료|발효유|아이스크림/;
const FLAVT = /향료|향미유|색소/;
const FLAVN = /향\s*(분말|오일|베이스|액|$)|향\s+|향(콩크|코톤|파우더|에센스|엑스)|향\s*[\d(#A-Za-z]|맛\s*(분말|베이스|시즈닝|$)|flavou?r|색소/i;
const domScore = (r, q) => { if (!/향|맛|색소|flavou?r/i.test(q || "") && (FLAVT.test(r.t || "") || FLAVN.test(r.n || ""))) return 2; return (FINT.test(r.t || "") && !/베이스|농축/.test(r.t || "")) || FINN.test(r.n || "") ? 1 : 0; };
const FINN = /그래놀라|크런치|시리얼|젤리|쿠키|스낵|과자|라떼|드링크|음료|워터|주스|에이드|스무디|아이스|바$|볼$|빵|케이크|떡|캔디|사탕|초콜릿|껌|두유|커피|스틱$|소스|드레싱/;

const RAWISSUE = /농약|중금속|납|카드뮴|비소|수은|세균|대장균|곰팡이|아플라톡신|이물|부위|허용되지|방사능|벤조피렌|잔류|미생물|살모넬라|리스테리아|이산화황|산가|과산화물|타르색소|미승인|사용 ?불가|부적합 ?원료|기준 ?초과/;
const safeRaw = (k, r, T) => k === "부적합" ? matchW(T, r[1] + "|" + r[3]) : (matchW(T, r[1]) && !FINT.test(r[4] || "") && !FLAVT.test(r[4] || "") && RAWISSUE.test(r[5] || ""));

const domProgT = () => { const p = window.DOMIDX && DOMIDX.prog; if (!p) return "일부"; return [p.food && `제품 ${Math.round(p.food[0] / p.food[1] * 100)}%`, p.raw && `원재료 ${Math.round(p.raw[0] / p.raw[1] * 100)}%`].filter(Boolean).join(" · ") + " 받음"; };

const SRC = { hf: ["건기식 공전", "https://www.law.go.kr/행정규칙/건강기능식품의기준및규격"], food: ["식품공전", "https://www.law.go.kr/행정규칙/식품의기준및규격"], add: ["식품첨가물공전", "https://www.law.go.kr/행정규칙/식품첨가물의기준및규격"], ind: ["기능성 원료 인정 규정", "https://www.law.go.kr/행정규칙/건강기능식품기능성원료및기준규격인정에관한규정"], dom: ["식품안전나라 국내식품", "https://www.foodsafetykorea.go.kr/portal/specialinfo/searchInfoProduct.do?menu_grp=MENU_NEW04&menu_no=2815"] };
const srcLinks = ks => ks.map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]} ${ic("external-link")}</a>`).join("");
function supplierAlerts() {
  const P = window.PODATA; if (!P || !P.cols.includes("v")) return null;
  const iv = P.cols.indexOf("v"), im = P.cols.indexOf("n"), id = P.cols.indexOf("d"), sup = new Map();
  for (const r of P.rows) { const k = vnorm(r[iv]); if (k.length < 2) continue; const o = sup.get(k) || { name: vname(r[iv]), mats: new Set(), last: "" }; o.mats.add(r[im]); if ((r[id] || "") > o.last) o.last = r[id]; sup.set(k, o); }
  const since = new Date(Date.now() - 365 * 86400e3).toISOString().slice(0, 10), out = [];
  const hit = co => { if (!co || /\*/.test(co)) return null; const k = vnorm(co); if (k.length < 2) return null; if (sup.has(k)) return sup.get(k); for (const [s, o] of sup) if (s.length >= 4 && k.length >= 4 && (s.includes(k) || k.includes(s))) return o; return null; };
  SAFE.fail.forEach(r => { if (r[0] >= since) { const o = hit(r[2]); if (o) out.push({ t: "fail", d: r[0], name: r[1], sub: `${r[4]} ${r[5]}${r[6] ? ` (기준 ${r[6]})` : ""}`, sup: o }); } });
  SAFE.recall.forEach(r => { if (r[0] >= since) { const o = hit(r[2]); if (o) out.push({ t: "recall", d: r[0], name: r[1], sub: `${r[5]} · ${r[6]}`, sup: o }); } });
  return out.sort((a, b) => b.d.localeCompare(a.d));
}
function ourAlerts() {
  if (!OURM.length) return [];
  const cores = new Map(); 
  for (const o of OURM) { if (o.end) continue; const c = norm(coreName(o.name).replace(/(분말|추출물|추출분말|농축액|농축분말|파우더|엑기스|오일|유|추출액|건조)+$/, "")); if (c.length >= 3 && /[가-힣]/.test(c)) cores.set(c, (cores.get(c) || 0) + 1); }
  const since = new Date(Date.now() - 90 * 86400e3).toISOString().slice(0, 10), out = [];
  const hit = name => { const n = norm(name); for (const [c, k] of cores) if (n.includes(c)) return [c, k]; return null; };
  SAFE.fail.forEach(r => { if (r[0] >= since) { const h = hit(r[1]); if (h) out.push({ t: "fail", d: r[0], name: r[1], sub: `${r[4]} ${r[5]} (기준 ${r[6]}) · ${r[2]}`, core: h[0], n: h[1] }); } });
  SAFE.recall.forEach(r => { if (r[0] >= since) { const h = hit(r[1]); if (h) out.push({ t: "recall", d: r[0], name: r[1], sub: `${r[5]} · ${r[6]} · ${r[2]}`, core: h[0], n: h[1] }); } });
  ITEMS.filter(x => x.delay).forEach(x => { const c = norm(x.name.replace(/(추출물|분말)$/, "")); const k = OURM.filter(o => !o.end && norm(o.hay).includes(c)).length; if (c.length >= 2 && k) out.push({ t: "rev", d: "", name: x.name, sub: `${x.delay.no} · ${x.delay.when}`, core: x.name, n: k }); });
  return out.sort((a, b) => (a.t === "rev") - (b.t === "rev") || (b.d || "").localeCompare(a.d || ""));
}
function alertTile() {
  const A = supplierAlerts(); if (!A) return "";
  const L = { fail: ["red", "검사 부적합", "fail"], recall: ["red", "회수·판매중지", "recall"] };
  return `<section class="tile t-alert"><h3>${ic("alert-triangle")}우리 공급업체 회수·부적합<small>최근 1년 · 2026년 발주 공급업체 기준</small></h3>${A.length ? A.slice(0, 6).map(a => `<button class="arow" data-go="prod" data-sub="${L[a.t][2]}" data-q="${esc(a.name)}"><span class="tag ${L[a.t][0]}">${L[a.t][1]}</span><span class="n">${esc(a.name)}</span><span class="m">${esc(a.sub)} · ${fmtDate(a.d)}</span><span class="k" title="${esc([...a.sup.mats].slice(0, 8).join(", "))}">공급업체 ${esc(a.sup.name)}</span></button>`).join("") + (A.length > 6 ? `<div class="foot2">외 ${A.length - 6}건 — 제품 사례의 회수·부적합 탭에서 업체명으로 찾기</div>` : "") : `<div style="font-size:14px">최근 1년 동안 우리 공급업체의 회수·판매중지·검사 부적합이 없어요.</div>`}<div class="foot2">식약처 회수·판매중지·검사 부적합의 업체명을 SAP 발주 공급업체와 맞춰 본 결과예요(업체명이 가려진 건은 제외)</div></section>`;
}
function alertTileOld() {
  const A = ourAlerts(); if (!A.length) return "";
  const L = { fail: ["red", "검사 부적합", "prod", "fail"], recall: ["red", "회수·판매중지", "prod", "recall"], rev: ["orange", "시행 예정 개정", "spec", ""] };
  return `<section class="tile t-alert"><h3>${ic("alert-triangle")}우리 자재 관련 알림<small>최근 90일 · ${A.length}건</small></h3>${A.slice(0, 6).map(a => `<button class="arow" data-go="${L[a.t][2]}" ${L[a.t][3] ? `data-sub="${L[a.t][3]}"` : ""} data-q="${esc(a.t === "rev" ? a.name : a.name)}"><span class="tag ${L[a.t][0]}">${L[a.t][1]}</span><span class="n">${esc(a.name)}</span><span class="m">${esc(a.sub)}</span><span class="k" data-go="mat" data-sub="ours" data-q="${esc(a.core)}">우리 자재 ${a.n}건</span></button>`).join("")}${A.length > 6 ? `<div class="foot2">외 ${A.length - 6}건 — 제품 사례의 회수·부적합 탭에서 전체 보기</div>` : ""}</section>`;
}

const prodTabs = t => `<div class="tabs">${[["hf", "품목제조신고·보고", "package"], ["recall", `회수·판매중지 ${SAFE.recall.length}`, "alert-octagon"], ["fail", `검사 부적합 ${SAFE.fail.length}`, "alert-triangle"]].map(([k, n, i]) => `<button ${k === "hf" ? 'data-go="prod"' : `data-go="prod" data-sub="${k}"`} aria-selected="${t === k}">${ic(i)}${n}</button>`).join("")}</div>`;
const safeMatch = (list, qs) => list.filter(r => qs.some(t => norm(r[1] + "|" + r[2]).includes(t)));

let SUPS = null;
function supList() {
  if (SUPS) return SUPS; const P = window.PODATA; if (!P || !P.cols.includes("v")) return (SUPS = []);
  const iv = P.cols.indexOf("v"), im = P.cols.indexOf("n"), M2 = new Map();
  for (const r of P.rows) { const raw = String(r[iv] || ""); const k = vnorm(raw); if (k.length < 2) continue; const o = M2.get(k) || { code: (raw.match(/^\s*(\d{4,})/) || [])[1] || "", name: vname(raw), k, mats: new Set() }; o.mats.add(r[im]); M2.set(k, o); }
  return (SUPS = [...M2.values()]);
}
const supTag2 = co => { const o = supOf(co); return o ? ` <span class="tag teal" title="${esc([...o.mats].slice(0, 8).join("\n"))}">우리 공급업체${o.code ? " " + esc(o.code) : ""} · 받는 자재 ${o.mats.size}</span>` : ""; };
function supOf(co) { if (!co || /\*/.test(co)) return null; const k = vnorm(co); if (k.length < 2) return null; for (const o of supList()) if (o.k === k || (o.k.length >= 4 && k.length >= 4 && (o.k.includes(k) || k.includes(o.k)))) return o; return null; }
function safeOurs(co) { const w = typeof supWhy === "function" ? supWhy(co) : null; if (!w || !w.length) return null; const code = (String(w[0]).match(/\((\d{4,})\)/) || [])[1] || ""; const row = code && window.SUPM ? SUPM.rows.find(x => String(x[0]) === code) : null; return { w: w.join("\n"), code, mats: row ? (row[3] || []).filter(Boolean) : [] }; }
function safeOursCell(co) { const s = safeOurs(co); if (!s) return "<span style=\"color:var(--ink-3)\">—</span>"; const m = [...new Set(s.mats)]; return `<b class="ours"${rdbAt(s.w)} title="${esc((m.length ? "받는 자재: " + m.slice(0, 10).join("\n") : "지금 받는 자재 없음") + "\n" + s.w)}">거래 업체</b>${s.code ? `<div style="margin-top:3px;font-size:11.5px;color:var(--ink-3)">SAP ${esc(s.code)}</div>` : ""}`; }
function safeView(v, q, kind) {
  const m = modOf("prod"), isR = kind === "recall", list = isR ? SAFE.recall : SAFE.fail;
  const hasSup = !!window.SUPM || supList().length > 0;
  v.innerHTML = head(m) + prodTabs(kind) + `<div class="panel">${searchBox("sfq", isR ? "제품명 · 업체 · 회수 사유" + (hasSup ? " · 공급업체 코드" : "") : "제품명 · 업체 · 검사 항목" + (hasSup ? " · 공급업체 코드" : ""), q, null)}${hasSup ? `<div style="margin-top:8px;font-size:13px"><label class="supchk" style="cursor:pointer"><input type="checkbox" id="sfour"> 거래 업체만</label></div>` : ""}<div id="sfo" class="out"></div></div>`;
  if ($("#sfour")) $("#sfour").onchange = () => $("#sfq").dispatchEvent(new Event("input"));
  if (!DOMIDX || !DOMCO || !PRODR) loadDomYears([]).then(() => loadDomCo()).then(() => new Promise(res => loadProd(res))).then(() => {   SUPWC.clear(); $("#sfq") && $("#sfq").dispatchEvent(new Event("input")); });  
  bindSearch("sfq", () => {
    const qq = $("#sfq").value.trim(), qs = qq ? expand(qq) : [];
    const code = /^\d{4,}$/.test(qq) ? supList().find(o => o.code === qq) : null, our = $("#sfour")?.checked;
    let rows = code ? list.filter(r => supOf(r[2]) === code) : !qq ? list : list.filter(r => qs.some(t => norm(r.join("|")).includes(t)));
    if (our) rows = rows.filter(r => safeOurs(r[2]));
    const showOurs = hasSup;
    const head2 = isR ? ["등록일", "제품명", "업체", "구분", "품목", "회수 사유", "등급", "소비기한", "품목보고번호"] : ["등록일", "제품명", "업체", "품목", "검사 항목", "결과", "기준", "검사기관", "품목보고번호"];
    const data = { name: isR ? "회수판매중지" : "검사부적합", head: head2, rows };
    $("#sfo").innerHTML = rows.length ? `${code ? `<div class="note gray" style="margin-bottom:8px">공급업체 ${esc(code.code)} ${esc(code.name)} — 받는 자재 ${code.mats.size}종</div>` : qq ? synLine(qq, qs) : ""}<div class="rhead"><b>${qq ? "" : "최근 "}${rows.length.toLocaleString()}건</b><span>등록일 최근순</span>${csvBtn(kind, data)}</div>
      <div class="tw"><table class="t sft"><thead><tr>${isR ? "<th>등록일</th><th>제품명 · 업체</th><th>사유</th><th>등급</th>" : "<th>등록일</th><th>제품명 · 업체</th><th>검사 항목</th><th>결과 / 기준</th>"}${showOurs ? "<th>우리 관련</th>" : ""}</tr></thead><tbody>${rows.slice(0, 300).map(r => isR
        ? `<tr><td class="sm">${esc(r[0])}</td><td><div class="nm" style="font-weight:700">${hlAny(r[1], qs)}</div><div class="sm" style="color:var(--ink-3)">${hlAny(r[2], qs)} · ${esc(r[3] || r[4])}</div></td><td class="sm">${hlAny(r[5], qs)}</td><td><span class="tag ${/1/.test(r[6]) ? "red" : /2/.test(r[6]) ? "orange" : "amber"}" style="white-space:nowrap">${esc(r[6] || "-")}</span></td>${showOurs ? `<td class="sm">${safeOursCell(r[2])}</td>` : ""}</tr>`
        : `<tr><td class="sm">${esc(r[0])}</td><td><div class="nm" style="font-weight:700">${hlAny(r[1], qs)}</div><div class="sm" style="color:var(--ink-3)">${hlAny(r[2], qs)} · ${esc(r[3])}</div></td><td class="sm">${hlAny(r[4], qs)}</td><td class="sm"><b style="color:var(--red)">${esc(r[5])}</b><div style="color:var(--ink-3)">기준 ${esc(r[6])}</div></td>${showOurs ? `<td class="sm">${safeOursCell(r[2])}</td>` : ""}</tr>`).join("")}</tbody></table></div>${rows.length > 300 ? `<div style="font-size:13px;color:var(--ink-3)">300건만 표시 — 전체는 엑셀로 저장</div>` : ""}<div style="font-size:12.5px;color:var(--ink-3)">식품안전나라 ${isR ? "회수·판매중지 정보" : "검사 부적합 정보"} · ${esc(SAFE.asOf || "")} 수집 · 매일 갱신</div>`
      : emptyBox("찾지 못했어요", "제품명·업체명으로 찾아보세요.", null);
  });
}

let DOMIDX = null; const DOMY = {}; const domLoading = {};

const preJS = (...U) => { if (window.WEBVER) for (const u of U) { const l = document.createElement("link"); l.rel = "preload"; l.as = "script"; l.href = u; document.head.appendChild(l); } };
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.body.appendChild(s); }); }
 
function domNorm(A) { let C = null; Object.defineProperty(A, "N", { configurable: true, get: () => C || (C = A.map(o => ({ n: norm(o.n), co: norm(o.co), t: norm(o.t) }))) }); }
async function loadDomYears(ys) {
  if (!DOMIDX) { try { await loadScript(DBU("국내식품_목록.js")); DOMIDX = window.DOMIDX; supReset(); } catch (e) { return false; } }
  loadDomCo();
   
  const nap = () => new Promise(r => setTimeout(r, 10));
  const one = y => domLoading[y] || (domLoading[y] = loadScript(DBU(`국내식품_${y}.js`)).then(async () => { const S = window["DOM_" + y] || []; try { delete window["DOM_" + y]; } catch (_) {} const A = [];
      for (let i = 0; i < S.length; i += 5000) { for (const r of S.slice(i, i + 5000)) { const o = { n: r[0], co: DOMIDX.cos[r[1]], dt: r[2], t: DOMIDX.types[r[3]], no: r[4], end: r[5], use: r[6], life: DOMIDX.lifes ? DOMIDX.lifes[r[7] || 0] : "", ad: r[8] || 0 }; A.push(o); } await nap(); }
      domNorm(A); DOMY[y] = A; })  .catch(() => { DOMY[y] = []; DOMY[y].N = []; }));
  await Promise.all(ys.filter(y => !DOMY[y]).map(one));  
  return true;
}

let DOMCO = null, domCoP = null, coIdxMap = null;
async function loadDomCo() { if (DOMCO) return true; if (!domCoP) domCoP = loadScript(DBU("국내업체.js")).then(() => { DOMCO = window.DOMCO; supReset(); }).catch(() => {}); await domCoP; return !!DOMCO; }
const shortAddr = a => String(a || "").replace(/^(서울|부산|대구|인천|광주|대전|울산|세종)(특별시|광역시|특별자치시)/, "$1").replace(/^(경기|강원|충청북|충청남|전라북|전라남|경상북|경상남|제주)(도|특별자치도)/, (m, p) => ({ 충청북: "충북", 충청남: "충남", 전라북: "전북", 전라남: "전남", 경상북: "경북", 경상남: "경남" })[p] || p).split(/\s+/).slice(0, 2).join(" ");
const coInfo = co => { const P = window.PROD && window.PROD.coi; if (typeof co === "string" && P && P[co]) return P[co]; if (!DOMCO || !DOMIDX) return null; if (!coIdxMap) coIdxMap = new Map(DOMIDX.cos.map((c, i) => [c, i])); const i = typeof co === "number" ? co : coIdxMap.get(co); return i === undefined ? null : DOMCO.co[i] || null; };
const coPen = co => { if (!DOMCO || !DOMCO.pen || !DOMIDX) return null; if (!coIdxMap) coIdxMap = new Map(DOMIDX.cos.map((c, i) => [c, i])); const i = typeof co === "number" ? co : coIdxMap.get(co); return i === undefined ? null : DOMCO.pen[i] || null; };
const penTag = co => { const p = coPen(co); return p ? ` <span class="tag red" title="${esc(p.map(x => fmtDate(x[0]) + " " + x[1] + " — " + x[2]).join("\n"))}">행정처분 ${p.length}건 · 최근 ${esc(String(p[0][0]).slice(0, 4))} ${esc(p[0][1])}</span>` : ""; };

const foreTag = mf => { if (!FOREC || !mf) return ""; const k = String(mf).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\b(co|ltd|inc|llc|corp|corporation|company|limited|gmbh|sa|srl|pvt|the)\b/g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 2).join(" "); if (k.length < 6) return ""; const c = FOREC.L.filter(x => x.includes(k)).length; return c ? ` <span class="tag amber" title="해외 위해식품 회수정보에 이 회사 이름이 나와요">해외 회수 ${c}건</span>` : ""; };

let ALT = {};
function renderAlt(ALT, box) { if (!box || !ALT.dom || !ALT.imp) return; const ended = ALT.ours.filter(o => o.end); if (!ended.length) return;
  const L = [...ALT.dom.map(g => ({ k: "국내", name: g.co, sub: g.n, dt: g.dt, our: isOurSup(g.co) })), ...ALT.imp.map(r => ({ k: "해외", name: r.mf, sub: `${r.mc} → ${r.im}`, dt: r.dt, our: isOurSup(r.im) || isOurSup(r.mf) }))].sort((a, b) => (b.our - a.our) || String(b.dt).localeCompare(String(a.dt)));
  box.style.display = ""; box.style.borderColor = "var(--amber)";
  box.innerHTML = `<div class="sxt">${ic("replace")}단종 자재 대체 공급처 · 단종 ${ended.length}종 (${esc(ended.slice(0, 2).map(o => o.name).join(", "))}${ended.length > 2 ? " 외" : ""})</div>` + (L.length ? L.slice(0, 8).map(x => `<div class="sxl"><span><span class="tag">${x.k}</span> <b>${esc(x.name)}</b>${x.our ? ` <span class="tag green">거래 업체</span>` : ""} <span style="color:var(--ink-3)">${esc(x.sub)}</span>${x.k === "국내" ? coLine(x.name) : ""}</span><span>${fmtDate(x.dt)}</span></div>`).join("") : `<div class="none">같은 원료를 만드는 국내 업체·수입 실적이 없어요</div>`); }

const foreHit = (i, names) => { if (/표시 누락|알레르겐|알레르기|allergen/i.test(FOREC.L[i])) return false; const K = FOREC.K[i];
  for (const s of names) { const t = String(s).toLowerCase().trim(); if (!t) continue; if (/[가-힣]/.test(t)) { if (t.length >= 2 && [...K].some(k => k === t || (t.length >= 3 && k.startsWith(t)))) return true; } else if (t.length >= 4 && new RegExp("(^|[^a-z])" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\let FOREC = null, foreP = null;") + "([^a-z]|$)").test(FOREC.L[i])) return true; } return false; };
let FOREC = null, foreP = null;
async function loadForec() { if (FOREC) return true; if (!foreP) foreP = loadScript(DBU("해외회수.js")).then(() => { FOREC = window.FOREC; FOREC.L = FOREC.map(x => x.join(" ").toLowerCase()); FOREC.K = FOREC.map(x => new Set(x.join(" ").toLowerCase().split(/[^가-힣a-z0-9]+/).filter(Boolean))); }).catch(() => {}); await foreP; return !!FOREC; }
const coLine = co => { const x = coInfo(co); return x ? `<div class="coi" title="${esc(x[0])}">${esc(shortAddr(x[0]))} · ${esc(x[1])}${x[2] ? ` · ${x[2].slice(0, 4)}년 허가` : ""}${penTag(co)}</div>` : penTag(co) ? `<div class="coi">${penTag(co)}</div>` : ""; };

let DOMMK = null, domMkP = null;
async function loadDomMk() { if (DOMMK) return true; if (!domMkP) domMkP = loadScript(DBU("국내식품_원료제품.js")).then(() => { DOMMK = window.DOMMK; DOMMK.N = window.DOMMKN && window.DOMMKN.length === DOMMK.length ? window.DOMMKN : DOMMK.map(x => norm(x[0])); }).catch(() => {}); await domMkP; return !!DOMMK; }

const FORMS = [["추출", /추출|엑기스|엑스(?!트라)|extract/i], ["농축", /농축|concentrate/i], ["분말", /분말|가루|파우더|powder/i], ["오일", /오일|기름|유$|유\s|유\(|oil/i], ["즙", /즙|주스|juice/i], ["발효", /발효/]];
const formOf = q => { for (const [k, re] of FORMS) if (re.test(q || "")) return k; return ""; };
const formRank = (fq, name) => { if (!fq) return 0; const fn = formOf(name); return fn === fq || new RegExp(FORMS.find(x => x[0] === fq)[1]).test(name) ? 0 : fn && fn !== "분말" ? 2 : 1; };
const domRawLoading = {};
async function loadDomRaw(ys) { for (const y of ys) { const A = DOMY[y]; if (!A || A.raw) continue; if (!domRawLoading[y]) domRawLoading[y] = loadScript(DBU(`국내식품원재료_${y}.js`)).then(() => { A.raw = window["DOMRAW_" + y]; A.RN = A.raw.map(norm); }).catch(() => {}); await domRawLoading[y]; } }
const DMBASE = new Map();
function domView(v, q) {
  
  if (!DOMIDX) { const yy = new Date().getFullYear(); preJS(DBU("국내식품_목록.js"), DBU(`국내식품_${yy}.js`), DBU(`국내식품_${yy - 1}.js`)); }
  const m = modOf("dom"); let coSel = new Set()  , coAll = false, fld = "n", span = "all", sortBy = "new", live = false, shown = 40, withAll = true, hidN = 0, exact = true; const mid = true;
  const MODES = [["n", "원재료 제조업체", "제품명에 이 원재료 이름이 들어간 제품 (예: 굴추출물 → 굴추출물을 만드는 업체)"], ["raw", "원재료 사용 제품", "원재료 목록에 이 원료가 들어간 제품"], ["co", "업체별", "이 업체가 보고한 제품"]];
  v.innerHTML = head(m) + `<div class="panel"><div class="dmbar"><div class="dmseg" id="dmfld" role="group" aria-label="무엇으로 찾을지"><button data-v="n" aria-pressed="true">제품명</button><button data-v="co" aria-pressed="false">업체명</button></div>${searchBox("dmq", "제품명 (예: 굴추출물, 홍삼농축액)", q, null)}<div class="dmkw"><select id="dmko" title="결과 안에서 다시 찾기"><option value="I">포함 ▾</option><option value="E">제외 ▾</option></select><input id="dmkw" placeholder="결과 안에서 다시 찾기 (예: 분말)"></div></div>
    <div class="dmopt"><span class="dml"><select class="sel sm" id="dmsortS"><option value="new">최근 등록순</option><option value="old">오래된 순</option></select><select class="sel sm" id="dmspan"><option value="1m">최근 1개월</option><option value="1">최근 1년</option><option value="3">최근 3년</option><option value="5">최근 5년</option><option value="all" selected>전체 기간</option>${PEROPT}</select>${perHtml("dmspan")}</span><span class="dmr"><label id="dmexw" title="끄면 식품안전나라와 같아요: 이 글자로 시작하는 제품만"><input type="checkbox" id="dmsyn"> 유의어 포함</label>${window.SUPM || window.PODATA ? `<label class="supchk"><input type="checkbox" id="dmsup"> 거래 업체만</label>` : ""}</span></div>
    <div id="dmo" class="out"><div class="note gray">${ic("loader-2")}<div>국내식품 자료를 불러오는 중이에요.</div></div></div></div>`;
  const toDt = () => perOf("dmspan")[1];
  const cutDt = () => { if (span === "c") return perOf("dmspan")[0]; if (span === "all") return ""; const d = new Date(); (/m$/.test(span) ? d.setMonth(d.getMonth() - parseInt(span)) : d.setFullYear(d.getFullYear() - +span)); return d.toISOString().slice(0, 10).replace(/-/g, ""); }; 
  const thS = (k, t) => `<th class="ths" data-sort="${k}" title="눌러서 정렬">${t}${sortBy === k ? " ▾" : ""}</th>`;
  const sortRes = res => { const L = (a, b) => String(a || "").localeCompare(String(b || ""), "ko"), D = (a, b) => String(b.dt).localeCompare(String(a.dt)); res.sort(sortBy === "old" ? (a, b) => -D(a, b) : sortBy === "co" ? (a, b) => L(a.co, b.co) || D(a, b) : sortBy === "t" ? (a, b) => L(a.t, b.t) || D(a, b) : sortBy === "n" ? (a, b) => L(a.n, b.n) || D(a, b) : D); };
  const autoMore = (list, rowH) => growTbl("#dmo", "#dmmore", list, () => shown, n => { shown = n; }, 100, rowH);
  const yearsFor = () => { const all = DOMIDX.years.map(x => x[0]); const c = cutDt(), e = toDt(); return all.filter(y => (!c || +y >= +c.slice(0, 4)) && (!e || +y <= +e.slice(0, 4))); };
  const setPh = () => { const ph = { n: "제품명 (예: 굴추출물, 홍삼농축액)", raw: "원재료명 (예: 굴추출물, 정제수)", co: window.SUPM ? "업체명 또는 SAP 공급업체 번호 (예: 대동고려삼, 200203)" : "업체명 (예: 대동고려삼)", t: "품목유형 (예: 추출가공식품, 소스)" }[fld]; $("#dmq").placeholder = ph; };
  let DOL = ""; const draw = async keep => {
    if (!keep) shown = 40;
    const ok = await loadDomYears([]); const out = $("#dmo"); if (!out) return;
    if (!ok) { out.innerHTML = `<div class="note warn">${ic("alert-triangle")}<div>국내식품 자료를 아직 받는 중이에요. 받아지는 대로 여기에 나와요.</div></div>`; return; }
    const q0 = $("#dmq").value.trim(), cn = codeName(q0), q = cn ? cn.nm : q0; DOL = ourLine(q, cn);
    if (!q) { out.innerHTML = ""; return; }
    if (exact && (fld === "n" || fld === "co")) { await drawExact(q); return; }  
    let ys = yearsFor();
    if (fld === "raw") { const ry = new Set(DOMIDX.rawYears || []); ys = ys.filter(y => ry.has(y)); if (!ys.length) { out.innerHTML = `<div class="note warn">${ic("alert-triangle")}<div>원재료 자료를 아직 받는 중이거나 이 기간에 없어요(원재료는 최근 10년치).</div></div>`; return; } }
    out.innerHTML = `<div class="note gray">${ic("loader-2")}<div>자료 불러오는 중…</div></div>`; await loadDomYears(ys); if (fld === "raw") await loadDomRaw(ys); if (!$("#dmo")) return;
    if (exact && (fld === "n" || fld === "co")) { await drawExact(q); return; }
    const qs0 = fld === "co" ? [norm(q)] : expand(q), qs = fld !== "co" && qs0.some(t => /[가-힣]/.test(t)) ? qs0.filter(t => /[가-힣]/.test(t)) : qs0;
    const cd = cutDt(), bk = "s|" + fld + "|" + q + "|" + ys.join(","); let base = DMBASE.get(bk);
    if (!base) { base = []; for (const y of ys) { const A = DOMY[y]; for (let i = 0; i < A.length; i++) { if (!hitAny(fld === "raw" ? (A.RN ? A.RN[i] : "") : A.N[i][fld], qs)) continue; base.push(fld === "raw" && A.raw ? Object.assign({ raw: A.raw[i] }, A[i]) : A[i]); } } if (DMBASE.size > 30) DMBASE.clear(); DMBASE.set(bk, base); }
    const ce = toDt(), res = base.filter(x => !(live && x.end) && !(cd && String(x.dt) < cd) && !(ce && String(x.dt) > ce));
    typeOpts(res);
    { const F = kwF(); if (F) { const kk = res.filter(F); res.length = 0; for (const x of kk) res.push(x); } }
    sortRes(res);
    if (fld === "co") { res.forEach(x => x._s = domScore(x, "")); res.sort((p, q2) => p._s - q2._s); } hidN = 0; if (fld === "n") { res.forEach(x => x._s = domScore(x, q)); if (!withAll) { const keep = res.filter(x => x._s < 2); hidN = res.length - keep.length; res.length = 0; res.push(...keep); } const fq = formOf(q); res.forEach(x => x._f = formRank(fq, x.n)); res.sort((a, b) => (a._s - b._s) || (a._f - b._f)); }
    if (!res.length && hidN) { $("#dmo").innerHTML = DOL + emptyBox("원료로 보고한 제품은 없어요", `향료·색소 제품 ${hidN.toLocaleString()}건만 있어요. '향료·완제품도 보기'를 켜면 보여요.`, null); return; }
    if (!res.length) { $("#dmo").innerHTML = DOL + emptyBox("국내식품에서 찾지 못했어요", "기간을 늘리거나 다른 표기(예: 굴추출분말, 굴농축액)로 찾아보세요.", null); return; }
    const data = { name: `국내식품_${q}`, head: ["품목보고번호", "업체명", "품목유형", "소비기한", "제품명", "보고일", "생산종료", "원재료"], rows: res.slice(0, 50000).map(r => [r.no, r.co, r.t, fixLife(r.life), r.n, fmtDate(r.dt), r.end ? "예" : "", r.raw || ""]) };
    const rowH = r => `<tr class="dmrow" data-no="${esc(r.no)}" data-dt="${esc(r.dt)}" data-src="${r._src || ""}" title="누르면 상세(원재료·소비기한·업체)를 펼쳐요"><td class="code"><a class="fskno" data-no="${esc(r.no)}" title="번호를 복사하고 식품안전나라 국내식품 검색을 열어요">${esc(r.no)}</a></td><td class="sm" style="white-space:normal">${coN(r.co, fld === "co" ? hl(r.co, q) : esc(r.co))}${coLine(r.co)}</td><td class="sm">${fld === "t" ? hlAny(r.t, qs) : esc(r.t)}</td><td class="sm" style="white-space:normal">${esc(fixLife(r.life))}</td><td class="nm" style="white-space:normal">${fld === "n" ? hlAny(r.n, qs) : esc(r.n)}${r.end ? ' <span class="tag gray">생산종료</span>' : ""}${r.raw ? `<div style="color:var(--ink-3);margin-top:3px;font-weight:400;font-size:11.5px;line-height:1.45">원재료 ${hlAny(r.raw, qs)}</div>` : ""}</td><td class="code">${fmtDate(r.dt)}</td></tr>`;
    $("#dmo").innerHTML = `${DOL}${synLine(q, qs)}<div class="rhead"><b>${esc(MODES.find(x => x[0] === fld)[1].replace(/ 찾기$/, ""))}</b><span>${ys[0]}~${ys[ys.length - 1]}년 보고분${DOMIDX.partial ? ` · 자료 받는 중(${domProgT()})` : ""}${hidN ? ` · 향료·색소 ${hidN.toLocaleString()}건 숨김` : ""}</span>${fld === "n" || fld === "raw" ? basketBtn(q) : ""}${csvBtn("dom", data)}</div>
      <div class="tw"><table class="t dmt"><thead><tr><th>품목보고번호</th><th>업체명</th><th>품목유형</th><th>소비기한</th><th>제품명</th><th title="처음 품목제조보고를 한 날짜(등록일)예요. 나중에 내용을 고친 최종수정일이 아니에요">보고일<small class="ths2">최초 등록</small></th></tr></thead><tbody>${res.slice(0, shown).map(rowH).join("")}</tbody></table></div>
      ${res.length > shown ? `<button class="more" id="dmmore">더 보기 ${ic("chevron-down")}</button>` : ""}
      <div style="font-size:12.5px;color:var(--ink-3)">식품안전나라 식품(첨가물)품목제조보고 · ${esc(DOMIDX.asOf)} 기준 · 보고일 = 품목제조보고 날짜 · 품목보고번호 앞 4자리는 그 <b>업체(공장)가 영업 등록한 연도</b>라 제품 보고 시점과 달라요${fld === "raw" ? " · 원재료는 최근 10년치·앞 200자" : ""}${res.length > 50000 ? " · 엑셀은 앞 5만 건" : ""}</div>`;
    autoMore(res, rowH);
  };
  
  const supOnly = () => !!$("#dmsup")?.checked;
  const typeOpts = res => { const sel = $("#dmtype"); if (!sel) return; const cur = sel.value, c = {}; res.forEach(x => { if (x.t) c[x.t] = (c[x.t] || 0) + 1; }); sel.innerHTML = `<option value="">품목유형 전체</option>` + Object.entries(c).sort((a, b) => b[1] - a[1]).map(([t, k]) => `<option value="${esc(t)}">${esc(t)} (${k})</option>`).join(""); sel.value = cur && c[cur] ? cur : ""; };
  const kwF = () => { const ty = $("#dmtype")?.value, f1 = kwF1(); if (!ty) return f1; return x => x.t === ty && (!f1 || f1(x)); };
  const kwF1 = () => { if (supOnly()) { const k0 = kwF0(); return x => isOurAny(x.co) && (!k0 || k0(x)); } return kwF0(); };
  const kwF0 = () => { const ws = ($("#dmkw")?.value || "").trim().split(/[\s,]+/).filter(Boolean), ex = $("#dmko")?.value === "E"; if (!ws.length) return null; return x => { const s = String(x.n || ""); return ex ? !ws.some(w => s.includes(w)) : ws.every(w => s.includes(w)); }; };
  const kwNote = () => { const w = ($("#dmkw")?.value || "").trim(); return w ? ` · 결과내 재검색: '${esc(w)}' ${$("#dmko").value === "E" ? "미포함" : "포함"}` : ""; };
  const drawExact = async q => {
    const out = $("#dmo"); const allY = DOMIDX.years.map(x => x[0]).sort((a, b) => b - a), tok = ++DXT;
     
    const prodP = new Promise(res => loadProd(res)); const need = allY.filter(y => !DOMY[y]);
    if (need.length || !PRODR) { const chunks = [need.slice(0, 2), need.slice(2, 8), need.slice(8)].filter(c => c.length); if (!allY.some(y => DOMY[y])) out.innerHTML = `<div class="note gray">${ic("loader-2")}<div>최근 자료부터 불러오는 중…</div></div>`;
      window.__dxBusy = true; try { for (const c of chunks) { await loadDomYears(c); if (tok !== DXT || !$("#dmo")) return; await renderExact(q, true); window.__dxBusy = false; } } finally { window.__dxBusy = false; }
      await prodP; if (tok !== DXT || !$("#dmo")) return; }
    await renderExact(q, false);
  };
  let DXT = 0;
  const renderExact = async (q, part) => {
    const out = $("#dmo"); const all = DOMIDX.years.map(x => x[0]).filter(y => DOMY[y]); const PR = PRODR || [];
    const qn = vnorm(q);
    
    let coHits = [], sapNm = "";
    if (fld === "co") {
      if (/^\d{5,7}$/.test(q) && window.SUPM) { const A = SUPM.addr || {}; let nm = (SUPM.rows.find(x => x[0] === q) || [])[1]; const P = window.PODATA; if (!nm && P && P.cols.includes("v")) { const iv = P.cols.indexOf("v"); const hit = P.rows.find(x => String(x[iv]).trim().startsWith(q + " ")); if (hit) nm = String(hit[iv]).trim().slice(q.length).trim(); }
      if (nm) { sapNm = nm; const k2 = vnorm(nm), rg = regionOf(A[q]); coHits = [...new Set([...DOMIDX.cos, ...PR.map(p => p.co)])].filter(c => { const kc = vnorm(c); if (kc.length < 2 || !supSame(kc.length < k2.length ? kc : k2, kc.length < k2.length ? k2 : kc) && kc !== k2) return false; const ci = coInfo(c); return rg ? !!ci && sameRegion(rg, regionOf(ci[0])) : true; }); } }
      else { const S = new Set(); for (const c of DOMIDX.cos) if (vnorm(c).includes(qn)) S.add(c); for (const p of PR) if (vnorm(p.co).includes(qn)) S.add(p.co); coHits = [...S].sort((a, b) => a.length - b.length); }
      if (sapNm && !coHits.length) { out.innerHTML = emptyBox(`SAP ${q} ${vname(sapNm)}`, "식약처 국내식품에서 이름과 주소가 같은 업체를 찾지 못했어요. 해외 업체이거나 식약처 등록 이름이 달라요.", null); return; }
      if (/^\d+$/.test(q) && !sapNm) { out.innerHTML = emptyBox("SAP 거래처 목록에 없는 번호예요", "공급업체 번호나 업체명을 확인해 주세요.", null); return; }
    }
    const coSet = coSel.size ? new Set([...coSel].map(vnorm)) : sapNm ? new Set(coHits.map(vnorm)) : null;
    const k = fld === "co" ? "co" : "n", st = fld === "co" ? (coSet ? x => coSet.has(vnorm(x)) : x => vnorm(x).includes(qn)) : mid ? (() => { const f = t => String(t || "").replace(/\s+/g, "").toLowerCase(), k = f(q); return x => f(x).includes(k); })() : x => String(x || "").trim().startsWith(q);
    const bk = "x|" + fld + "|" + (mid ? "중간|" : "") + q + "|" + [...coSel].sort().join(";"); let base = part ? null : DMBASE.get(bk); 
    if (!base) { base = [];
      for (const y of all) { const A = DOMY[y]; for (let i = 0; i < A.length; i++) if (st(A[i][k])) base.push(Object.assign({ _src: "식품" }, A[i])); }
      for (const p of PR) if (st(p[k])) base.push({ no: p.no || "", co: p.co, t: "건강기능식품", life: "", n: p.n, dt: p.dt || "", _src: "건기" });
      if (!part) { if (DMBASE.size > 30) DMBASE.clear(); DMBASE.set(bk, base); } }
    const res = base.slice();
    { const c = cutDt(), e = toDt(); const kk = res.filter(x => (!c || String(x.dt).replace(/\D/g, "") >= c) && (!e || String(x.dt).replace(/\D/g, "") <= e) && (!live || !x.end)); res.length = 0; for (const x of kk) res.push(x); }
    typeOpts(res);
    { const F = kwF(); if (F) { const kk = res.filter(F); res.length = 0; for (const x of kk) res.push(x); } }
    hidN = 0;
    const hfN = res.filter(x => x._src === "건기").length;
    sortRes(res); if (fld === "co" || fld === "n") { res.forEach(x => x._s = x._src === "건기" ? 0 : domScore(x, fld === "n" ? q : "")); res.sort((a, b) => a._s - b._s); } 
    const coShow = [...coSel, ...coHits.filter(c => !coSel.has(c))], coN1 = coAll ? 200 : Math.max(10, coSel.size);
    const coBar = fld === "co" && (coHits.length > 1 || sapNm || coSel.size) ? `<div class="cobar">${ic("building-factory")}${sapNm ? `SAP ${esc(q)} ${esc(vname(sapNm))} → ` : ""}업체 ${coHits.length}곳${coSel.size ? ` 중 <b>${coSel.size}곳</b> 선택` : ""}${(coAll ? coHits.slice(0, 200) : coShow.slice(0, coN1)).map(c => `<button class="chip" data-co="${esc(c)}" aria-pressed="${coSel.has(c)}" title="누르면 이 업체만, 여러 곳을 누르면 함께 봐요">${coSel.has(c) ? "✓ " : ""}${coN(c, esc(vname(c)))}</button>`).join("")}${!coAll && coHits.length > coN1 ? `<button class="lnk" id="dmcoall">외 ${coHits.length - coN1}곳 더 보기</button>` : coHits.length > 200 && coAll ? `<span class="dim">200곳까지 표시</span>` : ""}${coSel.size ? '<button class="lnk" id="dmback">선택 모두 풀기</button>' : ""}</div>` : "";
    const bindCo = () => { $$("#dmo .cobar [data-co]").forEach(b => b.onclick = () => { const c = b.dataset.co; coSel.has(c) ? coSel.delete(c) : coSel.add(c); draw(); }); const bb = $("#dmback"); if (bb) bb.onclick = () => { coSel.clear(); draw(); }; const ba = $("#dmcoall"); if (ba) ba.onclick = () => { coAll = true; draw(); }; };
    if (!res.length && part) { out.innerHTML = DOL + coBar + `<div class="note gray">${ic("loader-2")}<div>최근 ${all.length}개 연도에는 없어요 · 이전 연도 불러오는 중…</div></div>`; bindCo(); return; }
    if (!res.length) { out.innerHTML = DOL + (fld === "co" && !coSel.size && !coHits.length && !sapNm ? emptyBox(`'${q}' 업체가 없어요`, "업체명 일부로 찾거나 띄어쓰기를 확인해 주세요.", null) : fld === "co" ? coBar + emptyBox("이 업체의 제품이 없어요", "기간이나 다른 조건을 넓혀 보세요.", null) : emptyBox(mid ? `이름에 '${q}'이(가) 들어간 제품이 없어요` : `'${q}'(으)로 시작하는 제품이 없어요`, mid ? "띄어쓰기를 확인하거나 '유의어 포함'을 켜 보세요." : "'이름 중간 포함'이나 '유의어 포함'을 켜면 넓게 찾아요.", null)); bindCo(); return; }
     
    const dmKey = tr => `${tr.dataset.no}|${tr.dataset.src}|${tr.dataset.dt}`;
    const keepOpen = [...out.querySelectorAll("tr.dmrow.open")].map(tr => { const d = tr.nextElementSibling; return d && d.classList.contains("dmdet") ? [dmKey(tr), d] : null; }).filter(Boolean);
    const tw0 = out.querySelector(".tw"), keepTop = tw0 ? tw0.scrollTop : 0;
    const data = { name: `국내식품_${q}`, head: ["품목보고번호", "업체명", "품목유형", "소비기한", "제품명", "보고일", "분류"], rows: res.map(r => [r.no, r.co, r.t, fixLife(r.life), r.n, fmtDate(r.dt), r._src === "건기" ? "건강기능식품" : "식품"]) };
    const rowH = r => `<tr class="dmrow" data-no="${esc(r.no)}" data-dt="${esc(r.dt)}" data-src="${r._src || ""}" title="누르면 상세(원재료·소비기한·업체)를 펼쳐요"><td class="code"><a class="fskno" data-no="${esc(r.no)}" title="번호를 복사하고 식품안전나라 국내식품 검색을 열어요">${esc(r.no)}</a></td><td class="sm" style="white-space:normal">${coN(r.co, esc(r.co))}${coLine(r.co)}</td><td class="sm">${esc(r.t)}</td><td class="sm">${esc(fixLife(r.life))}</td><td><b>${esc(r.n)}</b></td><td class="sm">${fmtDate(r.dt)}</td></tr>`;
    out.innerHTML = DOL + coBar + `<div class="rhead"><b>총 ${res.length.toLocaleString()}건</b>${part ? `<span class="tag amber">${ic("loader-2")}이전 연도 불러오는 중 · ${all.length}/${DOMIDX.years.length}년${PRODR ? "" : " · 건기식 대기"}</span>` : ""}<span>일반식품 ${(res.length - hfN).toLocaleString()} · 건강기능식품 ${hfN.toLocaleString()} · ${fld === "co" ? "" : `이름에 들어간 제품 모두 · 이 중 이 글자로 시작하는 제품 ${res.filter(x => String(x.n || "").trim().startsWith(q)).length.toLocaleString()}건 (식품안전나라 방식)`}${hidN ? ` · 향료·완제품 ${hidN.toLocaleString()}건 숨김` : ""}${kwNote()}</span>${basketBtn(q)}${csvBtn("dom", data)}</div>
      <div class="tw"><table class="t dmt"><thead><tr><th>품목보고번호</th><th>업체명</th><th>품목유형</th><th>소비기한</th><th>제품명</th><th title="처음 품목제조보고를 한 날짜(등록일)예요. 나중에 내용을 고친 최종수정일이 아니에요">보고일<small class="ths2">최초 등록</small></th></tr></thead><tbody>${res.slice(0, shown).map(rowH).join("")}</tbody></table></div>
      ${res.length > shown ? `<button class="more" id="dmmore">더 보기 ${ic("chevron-down")}</button>` : ""}
      `;
    if (keepOpen.length) { const M = new Map(keepOpen); out.querySelectorAll("tr.dmrow").forEach(tr => { const d = M.get(dmKey(tr)); if (d) { tr.after(d); tr.classList.add("open"); } }); }
    { const tw1 = out.querySelector(".tw"); if (tw1 && keepTop) tw1.scrollTop = keepTop; }
    bindCo(); autoMore(res, rowH);
  };
  $("#dmsyn").onchange = e => { exact = !e.target.checked; draw(); };
  $("#dmko").onchange = () => draw(); $("#dmkw").addEventListener("input", deb(() => draw(), 350));
  const exW = () => { const w = $("#dmexw"); if (w) w.style.display = (fld === "n" || fld === "co") ? "" : "none"; };
  $$("#dmf button").forEach(b => b.onclick = () => { fld = b.dataset.k; $$("#dmf button").forEach(x => x.setAttribute("aria-selected", x === b)); setPh(); exW(); draw(); });
  $("#dmo").addEventListener("click", e => { const t = e.target.closest("th[data-sort]"); if (!t) return; sortBy = t.dataset.sort; const sS = $("#dmsortS"); if (sS && [...sS.options].some(o => o.value === sortBy)) sS.value = sortBy; draw(); });
  $("#dmsortS").onchange = e => { sortBy = e.target.value; draw(); };

  perBind("dmspan", () => draw()); $("#dmspan").onchange = e => { span = e.target.value; draw(); };
  
  if ($("#dmsup")) $("#dmsup").onchange = () => draw();
  
  $("#dmq").addEventListener("input", deb(() => { coSel.clear(); coAll = false; draw(); }, 350))
  $$("#dmfld button").forEach(b => b.onclick = () => { if (fld === b.dataset.v) return; fld = b.dataset.v; coSel.clear(); coAll = false; $$("#dmfld button").forEach(x => x.setAttribute("aria-pressed", x === b)); setPh(); exW && exW(); $("#dmq").focus(); draw(); });; setTimeout(() => $("#dmq")?.focus(), 0); draw();
}

let PRODSPEC = null, specLoading = false;
async function fillRaw(el) { if (el.closest("tr.prd")?.hidden || el.dataset.done) return; el.dataset.done = 1; const y = el.dataset.y, A = DOMY[y]; if (!A) { el.textContent = "—"; return; }
  if (!(DOMIDX.rawYears || []).includes(y)) { el.textContent = "식약처 원재료 자료가 없는 연도예요 (최근 10년만)"; return; }
  await loadDomRaw([y]); const j = A.findIndex(o => o.no === el.dataset.no), v = A.raw && j >= 0 ? A.raw[j] : ""; el.style.color = ""; el.textContent = v || "식약처 자료에 원재료가 없어요"; }
const PRODDET = {}, prodDetP = {};
function fillDet(el) { if (el.closest("tr.prd")?.hidden) return; const x = +el.dataset.det, k = Math.floor(x / 2000);
  const show = () => { const d = (PRODDET[k] || [])[x % 2000]; if (!d) { el.textContent = "상세 자료가 없어요."; return; } const [life, look, how, fn, warn, keep, spec, raw] = d, row = (t, v) => v ? `<dt>${t}</dt><dd>${esc(v).replace(/\n/g, "<br>")}</dd>` : "";
    const dl = el.closest("dl"); dl.innerHTML = row("원재료", raw) + row("기능성", fn) + row("섭취량·방법", how) + row("섭취 주의사항", warn) + row("성상", look) + row("소비기한", life) + row("보관방법", keep) + row("기준규격", spec); };
  if (PRODDET[k]) return show(); if (!prodDetP[k]) prodDetP[k] = loadScript(DBU(`제품상세_${k}.js`)).then(() => { PRODDET[k] = window["PRODDET_" + k]; }, () => { PRODDET[k] = []; }); prodDetP[k].then(show); }
function loadProdSpec(cb) { if (PRODSPEC) return cb(); if (specLoading) return; specLoading = true; const s = document.createElement("script"); s.src = DBU("제품규격.js"); s.onload = () => { PRODSPEC = window.PRODSPEC; cb(); }; document.body.appendChild(s); }
const kwMk = (kwId, koId) => { const ws = ($(kwId)?.value || "").trim().split(/[\s,]+/).filter(Boolean), ex = $(koId)?.value === "E"; if (!ws.length) return null; return s => { s = String(s || ""); return ex ? !ws.some(w => s.includes(w)) : ws.every(w => s.includes(w)); }; };
function vProd(v, q, sub) {
  if (sub === "dom") return go("dom", q);
  if (sub === "recall" || sub === "fail") sub = "";  
  if (!PRODR && !prodLoading) { const yy = new Date().getFullYear(); preJS(DBU("제품사례.js"), DBU("제품사례_0.js"), DBU("제품사례_1.js")); if (!DOMIDX) preJS(DBU("국내식품_목록.js"), DBU(`국내식품_${yy}.js`), DBU(`국내식품_${yy - 1}.js`)); }
  
  const m = modOf("prod"); let fld = sub === "co" ? "co" : "n", cat = "all";
  v.innerHTML = head(m) + `<div class="panel"><div class="dmbar"><div class="dmseg" id="prf" role="group" aria-label="무엇으로 찾을지"><button data-v="n" aria-pressed="${fld === "n"}">제품명</button><button data-v="co" aria-pressed="${fld === "co"}">업체명</button></div>${searchBox("prq", "제품명 (예: 홍삼, 밀크씨슬)", q, null)}<div class="dmkw"><select id="prko" title="결과 안에서 다시 찾기"><option value="I">포함 ▾</option><option value="E">제외 ▾</option></select><input id="prkw" placeholder="결과 안에서 다시 찾기 (예: 스틱)"></div></div>
    <div class="dmopt"><span class="dml"><select class="sel sm" id="prsort"><option value="new">최근 신고순</option><option value="old">오래된 순</option></select><select class="sel sm" id="prspan"><option value="1m">최근 1개월</option><option value="1" selected>최근 1년</option><option value="3">최근 3년</option><option value="5">최근 5년</option><option value="all">전체 기간</option>${PEROPT}</select>${perHtml("prspan")}<select class="sel sm" id="prcat" title="구분"><option value="all">구분 전체</option><option value="hf">건강기능식품</option><option value="fd">일반식품</option><option value="ad">식품첨가물</option></select><select class="sel sm" id="prshp" style="max-width:200px"><option value="">유형 전체</option></select></span><span class="dmr"><label id="prsynw"><input type="checkbox" id="prsyn"> 유의어 포함</label>${window.SUPM || window.PODATA ? '<label class="supchk"><input type="checkbox" id="prsup"> 거래 업체만</label>' : ""}</span></div>
    <div id="prout" class="out"><div class="note gray">${ic("loader-2")}<div>신고 제품을 불러오는 중이에요.</div></div></div></div>`;
  {
    const PRD = () => PRODR || PRODL || [], PRN = () => { if (PRODR && !PRODN) PRODN = PRODR.map(r => ({ raw: norm(r.raw), n: norm(r.n), co: norm(r.co) })); return PRODR ? PRODN : PRODLN || []; };
    let shpV = "";
    let shown = 40, sortBy = "new", gen = 0; const OPEN = new Set();  
    const catOf = x => typeof x === "number" ? "hf" : x.ad ? "ad" : "fd";
    const CATN = { hf: "건기식", fd: "일반식품", ad: "식품첨가물" }, CATC = { hf: "green", fd: "gray", ad: "violet" };
    const R = x => typeof x === "number" ? { ...PRD()[x], ty: PRD()[x].shp } : { ...x, ty: x.t };
    const draw = async (keep) => {
      if (!keep) shown = 40; const my = ++gen; window.__prBusy = true;  
      try { await draw2(my); } finally { if (my === gen) window.__prBusy = false; }
    };
    const draw2 = async my => {
      const q = $("#prq").value.trim(), out = $("#prout"), syn = $("#prsyn").checked && fld === "n", mid = fld === "n", fq = t => String(t || "").replace(/\s+/g, "").toLowerCase(), qk = fq(q), span = $("#prspan").value, supOnly = $("#prsup")?.checked;
      const [pf, pt] = perOf("prspan"), cut = span === "c" ? pf : span === "all" ? "" : (() => { const d = new Date(); (/m$/.test(span) ? d.setMonth(d.getMonth() - parseInt(span)) : d.setFullYear(d.getFullYear() - +span)); return d.toISOString().slice(0, 10).replace(/-/g, ""); })();
      const qs = fld === "n" && syn ? expand(q) : [], qn = vnorm(q), scode = fld === "co" && /^\d{5,8}$/.test(q) ? q : "", scHit = new Map(), scOk = co => { if (!scHit.has(co)) { const w = supWhy(co); scHit.set(co, !!(w && w.some(t => t.includes("(" + scode + ")")))); } return scHit.get(co); };
      const pass = (n, nn, co) => { if (q) { if (fld === "co") { if (scode ? !scOk(co) : !vnorm(co).includes(qn)) return false; } else if (syn ? !qs.some(t => nn.includes(t)) : mid ? !fq(n).includes(qk) : !String(n || "").trim().startsWith(q)) return false; } return !(supOnly && !isOurAny(co)); };
      const wait = t => { out.innerHTML = `<div class="note gray">${ic("loader-2")}<div>${t}</div></div>`; };
      let ys = []; const needP = cat === "all" || cat === "hf";
      if (cat !== "hf") {
        if (!DOMIDX) { wait("일반식품·식품첨가물 신고 자료를 불러오는 중이에요."); if (needP) loadProd(() => {}); await loadDomYears([]); if (my !== gen) return; }
        ys = (DOMIDX ? DOMIDX.years.map(x => x[0]) : []).filter(y => +y >= (cut ? +cut.slice(0, 4) : 0) && (!pt || +y <= +pt.slice(0, 4))).sort((a, b) => b - a);
      }
      const later = ys.filter(y => !DOMY[y]);
      if (later.length || (needP && !prodHas(cut))) {
        wait("신고 제품을 불러오는 중이에요."); const rest = Promise.all([needP ? prodTo(cut) : 0, loadDomYears(ys.slice(0, 3))]);
        if (ys.length > 1 && sortBy === "new") {   const y0 = ys[0] + "0101"; await Promise.all([needP ? prodTo(y0) : 0, loadDomYears([ys[0]])]); if (my !== gen || !out.isConnected) return; if (later.some(y => !DOMY[y]) || (needP && !prodHas(cut))) paint(y0 > cut ? y0 : cut, true); }
        await rest; if (ys.length > 3) await loadDomYears(ys);
        if (my !== gen || !out.isConnected) return;
      }
      paint(cut, false);
      function paint(cut, part) {
      const tw0 = out.querySelector(".tw"), keepTop = tw0 && out.dataset.g === String(my) ? tw0.scrollTop : 0; out.dataset.g = my;
      
      const A = [], P = PRD(), N0 = PRN(); if (needP) for (let i = 0; i < P.length; i++) { const r = P[i]; { const d = String(r.dt).replace(/\D/g, ""); if ((cut && d < cut) || (pt && d > pt)) continue; } if (pass(r.n, N0[i].n, r.co)) A.push(i); }
      
      const B = [], useN = syn && q; for (const y of ys) { const Y = DOMY[y] || [], N = useN ? Y.N || [] : []; for (let j = 0; j < Y.length; j++) { const o = Y[j]; if ((cut && String(o.dt) < cut) || (pt && String(o.dt) > pt)) continue; if (cat === "fd" && o.ad) continue; if (cat === "ad" && !o.ad) continue; if (pass(o.n, N[j] ? N[j].n : "", o.co)) B.push(o); } }
      
      let idx = []; { let a = 0, b = 0; const ad = i => String(PRD()[i].dt).replace(/\D/g, ""); while (a < A.length || b < B.length) { if (b >= B.length || (a < A.length && ad(A[a]) >= String(B[b].dt))) idx.push(A[a++]); else idx.push(B[b++]); } }
      { const F = kwMk("#prkw", "#prko"); if (F) idx = idx.filter(x => F(typeof x === "number" ? PRD()[x].n : x.n)); }
      
      const ss = $("#prshp"), sv = shpV, sc = {}; idx.forEach(x => { const s = (typeof x === "number" ? PRD()[x].shp : x.t) || "유형 미기재"; sc[s] = (sc[s] || 0) + 1; });
      ss.innerHTML = `<option value="">유형 전체</option>` + Object.entries(sc).sort((x, y) => y[1] - x[1]).slice(0, 300).map(([s, n]) => `<option value="${esc(s)}"${s === sv ? " selected" : ""}>${esc(s)} (${n.toLocaleString()})</option>`).join("") + (sv && part && !sc[sv] ? `<option value="${esc(sv)}" selected>${esc(sv)}</option>` : "");
      if (sv && !sc[sv]) { if (part) idx = []; else shpV = ""; }
      if (sv && sc[sv]) idx = idx.filter(x => ((typeof x === "number" ? PRD()[x].shp : x.t) || "유형 미기재") === sv);
      if (!idx.length && part) { out.innerHTML = `<div class="note gray">${ic("loader-2")}<div>최근 자료에는 없어요 · 이전 자료를 불러오는 중이에요.</div></div>`; return; }
      if (!idx.length) { out.innerHTML = emptyBox(fld === "co" ? `'${q}' 업체의 신고 제품이 없어요` : "신고 제품에서 찾지 못했어요", fld === "co" ? "업체명 일부로 찾아보세요." : "제품명이 이 글자로 시작하는 것만 나와요. 이름 중간에 들어간 것까지 보려면 '이름 중간 포함'을 켜세요.", null); return; }
      if (sortBy === "old") idx.reverse();
      const cnt = { hf: 0, fd: 0, ad: 0 }; idx.forEach(x => cnt[catOf(x)]++);
      const data = { name: `제품사례_${q || "전체"}`, head: ["구분", "신고일", "제품명", "유형", "업체", "신고번호", "원재료", "기능성", "소비기한"], get rows() { return idx.map(x => { const r = R(x); return [CATN[catOf(x)], fmtDate(r.dt), r.n, r.ty, r.co, r.no, r.raw || "", r.f || "", r.life || ""]; }); } };
      const asOf = (cat === "hf" ? PRD().asOf : DOMIDX && DOMIDX.asOf) || PRD().asOf || "";
      const rowH = x => { const r = R(x), c = catOf(x); const op = OPEN.has(r.no); return `<tr class="prr${op ? " on" : ""}" data-no="${esc(r.no)}"><td class="sm">${fmtDate(r.dt)}</td><td><span class="tag ${CATC[c]}">${CATN[c]}</span></td><td class="nm1" title="${esc(r.n)}">${fld === "n" ? hl(r.n, q) : esc(r.n)}</td><td><span class="tag rose" title="${esc(r.ty || "")}">${esc(r.ty || "-")}</span></td><td class="sm" title="${esc((coInfo(r.co) || [""])[0])}">${coN(r.co, fld === "co" ? hl(r.co, q) : esc(r.co))}</td><td class="sm"><a class="fskno" data-no="${esc(r.no)}" title="번호를 복사하고 식품안전나라 국내식품 검색을 열어요">${esc(r.no)}</a></td><td class="sm prx">${op ? "접기 ▴" : "상세 ▾"}</td></tr><tr class="prd"${op ? "" : " hidden"}><td colspan="7"><dl>${c === "hf" ? `<dt>원재료</dt><dd class="raw">${esc(r.raw)}</dd><dt></dt><dd class="pdet2" data-det="${x}" style="color:var(--ink-3)">상세를 불러오는 중이에요…</dd>` : `<dt>원재료</dt><dd class="draw" data-y="${esc(String(r.dt).slice(0, 4))}" data-no="${esc(r.no)}" style="color:var(--ink-3)">불러오는 중이에요…</dd><dt>품목유형</dt><dd>${esc(r.t || "-")}</dd><dt>소비기한</dt><dd>${esc(r.life || "-")}</dd>${r.use ? `<dt>용도·용법</dt><dd>${esc(r.use)}</dd>` : ""}<dt>보고일</dt><dd>${fmtDate(r.dt)}</dd><dt>생산</dt><dd>${r.end ? "생산 종료" : "생산 중"}</dd>`}</dl>${coLine(r.co)}</td></tr>`; };
      out.innerHTML = `<div class="rhead"><b>총 ${idx.length.toLocaleString()}개 제품</b>${part ? `<span class="tag amber">${ic("loader-2")}이전 자료 불러오는 중</span>` : ""}<span>${Object.entries(cnt).filter(e => e[1]).map(([k, n]) => `${CATN[k]} ${n.toLocaleString()}`).join(" · ")} · 품목제조신고·보고 ${esc(asOf)} 기준</span>${q && fld === "n" ? basketBtn(q) : ""}${csvBtn("prod", data)}</div>
        <div class="tw"><table class="t prt"><thead><tr><th title="처음 품목제조신고·보고를 한 날짜(등록일)예요. 최종수정일이 아니에요">신고일</th><th>구분</th><th>제품명</th><th>유형</th><th>업체</th><th>신고번호</th><th></th></tr></thead><tbody>${idx.slice(0, shown).map(rowH).join("")}</tbody></table></div>
        ${idx.length > shown ? `<button class="more" id="prmore">더 보기 ${ic("chevron-down")}</button>` : ""}`;
      if (keepTop) { const t = out.querySelector(".tw"); if (t) t.scrollTop = keepTop; }
      $$("#prout [data-specload]").forEach(b => b.onclick = () => { b.textContent = "불러오는 중…"; loadProdSpec(() => draw(true)); });
      $$("#prout tr.prd:not([hidden]) .pdet2").forEach(fillDet); $$("#prout tr.prd:not([hidden]) .draw").forEach(fillRaw);   const bindRows = () => $$("#prout tr.prr").forEach(tr => { if (!tr.onclick) tr.onclick = e => { if (e.target.closest("a,button")) return; const d = tr.nextElementSibling, op = d.hidden; d.hidden = !op; if (op) { d.querySelectorAll(".pdet2").forEach(fillDet); d.querySelectorAll(".draw").forEach(fillRaw); } tr.querySelector(".prx").textContent = op ? "접기 ▴" : "상세 ▾"; tr.classList.toggle("on", op); op ? OPEN.add(tr.dataset.no) : OPEN.delete(tr.dataset.no); }; });
      bindRows(); growTbl("#prout", "#prmore", idx, () => shown, n => { shown = n; }, 60, rowH, bindRows);
      }
    };
    const setPh = () => { $("#prq").placeholder = fld === "co" ? "업체명 또는 SAP 공급업체 번호 (예: 대동고려삼)" : "제품명 (예: 홍삼, 밀크씨슬)"; $("#prsynw").style.display = fld === "co" ? "none" : ""; }; setPh();
    $$("#prf button").forEach(b => b.onclick = () => { if (fld === b.dataset.v) return; fld = b.dataset.v; $$("#prf button").forEach(x => x.setAttribute("aria-pressed", x === b)); setPh(); $("#prq").focus(); draw(); });
    $("#prcat").onchange = e => { cat = e.target.value; shpV = ""; draw(); };
    $("#prshp").onchange = e => { shpV = e.target.value; draw(); };
    perBind("prspan", () => draw());
    ["#prsyn", "#prko", "#prspan", "#prsup"].forEach(s => { const e = $(s); if (e) e.onchange = () => draw(); });
    $("#prsort").onchange = e => { sortBy = e.target.value; draw(); };
    $("#prkw").addEventListener("input", deb(() => draw(), 300)); $("#prq").addEventListener("input", deb(() => draw(), 300)); setTimeout(() => $("#prq")?.focus(), 0); draw();
  }
}

function hlAny(text, qs) {
  const t = String(text || ""), out = []; let last = 0;
  
  let n = "", map = [];
  for (let i = 0; i < t.length; i++) { const c = norm(t[i]); for (const ch of c) { n += ch; map.push(i); } }
  const spans = [];
  for (const q of qs) { if (!q) continue; let p = n.indexOf(q); while (p >= 0) { spans.push([map[p], map[p + q.length - 1] + 1]); p = n.indexOf(q, p + q.length); } }
  spans.sort((a, b) => a[0] - b[0]);
  for (const [a, b] of spans) { if (a < last) continue; out.push(esc(t.slice(last, a)), "<mark>", esc(t.slice(a, b)), "</mark>"); last = b; }
  out.push(esc(t.slice(last)));
  return out.join("");
}


const IMPR = window.IMP ? window.IMP.rows.map(r => ({ cn: r[0], cc: r[1], item: r[2], ic: r[3], sc: r[4], st: r[5], mats: (r[6] || []).map(i => window.IMP.mats[i]) })) : [];
const impShort = s => { s = String(s || ""); if (/정밀검사생략/.test(s)) return "정밀검사 생략"; if (/서류검사/.test(s)) return "서류검사"; if (/부산물/.test(s)) return "부산물 수입허용"; if (/전자위생증명서/.test(s)) return "전자위생증명서"; if (/약정국/.test(s)) return "약정국 대상"; return s.replace(/\s*\(.*\)\s*$/, "") || s; };
const impCls = s => /불가/.test(s) ? "red" : /정밀검사생략/.test(s) ? "sky" : /검토/.test(s) ? "amber" : /허용/.test(s) ? "green" : "gray";
let IMHR = null, IMHN = null, IMHL = null, IMHN2 = null, imhLoading = false, imhCbs = [];
function loadImh(cb) {
  if (IMHR) return cb();
  imhCbs.push(cb); if (imhLoading) return; imhLoading = true;
  const s = document.createElement("script"); s.src = DBU("수입이력.js");
  s.onload = () => { const D = window.IMH; IMHR = D.rows.map(r => ({ dcl: r[0], dt: r[1], exp: r[2], itm: r[3], ko: r[4], en: r[5] || "", mc: r[6], xc: r[7] || r[6], mf: r[8], im: r[9], raw: r[10] || "", rw: r[11], k: r[12], n: 1, imd: r[1] })); IMHR.asOf = D.asOf; if (D.N && D.N.length === IMHR.length) IMHN = D.N.map(x => ({ a: x[0], b: x[1] }));   imhCbs.forEach(f => f()); imhCbs = []; };
  s.onerror = () => { imhLoading = false; const o = $("#iout"); if (o) o.innerHTML = emptyBox("수입 실적 데이터를 불러오지 못했어요", "자료\\검색데이터\\수입이력.js 파일이 있는지 확인하세요.", null); };
  document.body.appendChild(s);
}
const KCLS = { "건기식": "green", "일반식품": "sky", "첨가물": "violet" };
function vImp(v, q, sub) {
  const m = modOf("imp"), tab = sub === "allow" ? "allow" : "hist";
  v.innerHTML = head(m) + `<div class="tabs"><button data-go="imp" data-q="${esc(q)}" aria-selected="${tab === "hist"}">${ic("truck-delivery")}수입 실적</button><button data-go="imp" data-sub="allow" data-q="${esc(q)}" aria-selected="${tab === "allow"}">${ic("world")}국가별 수입허용·검사생략</button></div><div class="panel" id="ipv"></div>`;
  return tab === "allow" ? vAllow($("#ipv"), q) : vHist($("#ipv"), q);
}

const fnorm = s => { let t = String(s || "").toUpperCase().replace(/\(.*?\)/g, "").replace(/\bSP\.?\s*Z\s*O\.?\s*O\.?/g, "").replace(/[^A-Z0-9가-힣]/g, ""); for (let i = 0; i < 4; i++) t = t.replace(/(COMPANY|CORPORATION|CORP|INCORPORATED|INC|LIMITED|LIMITE|LIMIT|LTD|LT|GMBH|LLC|SAS|SPA|SRL|BV|AG|SA|CO|PTY|PVT|PRIVATE|PLC|SDNBHD|BHD|KK|NV|OY|AB|AS|SL|SPZOO|주식회사|유한회사)$/, ""); return t; };
let FSUP = null;
const FSUF = /(COMPANY|CORPORATION|CORP|INCORPORATED|INC|LIMITED|LIMITE|LIMIT|LTD|LT|GMBH|KGAA|KG|LLC|LLP|SASU|SAS|SAC|SPA|SRL|SLU|SL|BV|NV|AG|SADECV|SA|PTY|PVT|PRIVATE|PLC|SDNBHD|BHD|KK|OY|AB|AS|APS|SPZOO|CO|THE)$/;
const ftok = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/＆/g, "&").toUpperCase().replace(/\(.*?\)|\[.*?\]/g, " ").replace(/[^A-Z0-9]+/g, " ").trim().split(" ").filter(Boolean).map(w => w === "INTERNATIONAL" || w === "INT" ? "INTL" : w === "NETHERLAND" || w === "NETHERLANDS" ? "NEDERLAND" : w);
 
const fkey = s => { const t = ftok(s); let j = t.join(""); for (let i = 0; i < 6; i++) { const k = j.replace(FSUF, ""); if (k === j || k.length < 3) break; j = k; } const bd = new Set(); let p = 0; for (const w of t) { p += w.length; bd.add(p); } return { j, bd }; };
 
 
 
const AREA = { "02": ["서울"], "031": ["경기"], "032": ["인천"], "033": ["강원"], "041": ["충남"], "042": ["대전"], "043": ["충북"], "044": ["세종"], "051": ["부산"], "052": ["울산"], "053": ["대구"], "054": ["경북"], "055": ["경남"], "061": ["전남"], "062": ["광주", "전남"], "063": ["전북"], "064": ["제주"] };
const rdbHint = b => { const H = rdbHint.H || (rdbHint.H = (() => { const H = new Map(), sk = nm => { const t = String(nm).replace(/\([^)]*\)/g, " ").replace(/주식회사|유한회사|농업회사법인|영농조합법인|㈜|\(주\)/g, " ").trim().split(/\s+/); if (t.length > 1 && SITE.test(vnorm(t[t.length - 1]))) t.pop(); return vnorm(t.join(" ")); };
    const get = k => H.get(k) || H.set(k, { sd: new Set(), sg: new Set() }).get(k);
    for (const r of RDB.rows) { for (const [nm, tel] of [[r[12], r[15]], [r[13], ""]]) { if (!nm || !/[가-힣]/.test(nm)) continue; const h = get(sk(nm)); const m = String(tel || "").replace(/^\s*\+?82[-\s)]*/, "0").match(/^\s*\(?(02|0[3-6][1-5])[)\-\s.]/); if (m) for (const x of AREA[m[1]] || []) h.sd.add(x); for (const p of String(nm).match(/\(([^)]*)\)/g) || []) { const w = p.replace(/[()]/g, "").replace(/(제?\d*공장|지점|사업장|본사)$/, ""); if (/^[가-힣]{2,4}$/.test(w)) h.sg.add(w.replace(/(시|군|구)$/, "")); } } }
    return H; })()); return H.get(b) || null; };
 
const rdbCores = b => { const C = rdbCores.C || (rdbCores.C = new Map()); if (C.has(b)) return C.get(b); const sk = nm => vnorm(String(nm || "").replace(/\([^)]*\)/g, " ").replace(/주식회사|유한회사|농업회사법인|영농조합법인|㈜|\(주\)/g, " "));
  const L = [...new Set(RDB.rows.filter(r => sk(r[12]) === b || sk(r[13]) === b).map(r => norm(String(r[3]).replace(/\([^)]*\)|[®™]/g, " ")).replace(/(추출분말|추출물|추출액|농축분말|농축액|분말|원료|액상|시럽|파우더|powder|extract)$/g, "")).filter(x => x.length >= 3))]; C.set(b, L); return L; };
const rdbEvid = (b, co) => { const L = rdbCores(b); if (!L.length) return false; const T = [];
  if (DOMMK && DOMIDX) { const M = rdbEvid.D || (rdbEvid.D = (() => { const M = new Map(); for (const x of DOMMK) { const c = DOMIDX.cos[x[1]]; if (c) (M.get(c) || M.set(c, []).get(c)).push(x[0]); } return M; })()); T.push(...(M.get(co) || [])); }
  if (typeof IMHR !== "undefined" && IMHR) { const M = rdbEvid.I || (rdbEvid.I = (() => { const M = new Map(); for (const r of IMHR) (M.get(r.im) || M.set(r.im, []).get(r.im)).push(`${r.itm} ${r.ko} ${r.raw}`); return M; })()); T.push(...(M.get(co) || [])); }
  return T.some(t => { const n = norm(t); return L.some(c => n.includes(c)); }); };
 
const rdbSiteOf = (b, co) => { if (!/(공장|지점|사업장)\d*\s*$|(공장|지점)\)?\s*$/.test(String(co)) || !DOMIDX || !DOMCO) return false; const f0 = supForm(co); return DOMIDX.cos.some((c, i) => c !== co && supForm(c) === f0 && (() => { const t = vname(c).replace(/\((본점|본사|지점|[^)]*공장)\)/g, " ").replace(/\(주\)|㈜|\(유\)|주식회사|유한회사|농업회사법인|영농조합법인/g, " ").trim().split(/\s+/); if (t.length > 1 && SITE.test(vnorm(t[t.length - 1]))) t.pop(); return vnorm(t.join(" ")) === b; })() && (rdbPlaceOK(b, ((DOMCO.co[i] || [])[0]) || "") || rdbEvid(b, c))); };
const rdbPlaceOK = (b, addr) => { const h = rdbHint(b), r = regionOf(addr); if (!h || !r) return false; return (r.sd && h.sd.has(r.sd)) || [...r.sg].some(x => h.sg.has(x)); };
const rdbKey = s => String(s || "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/주식회사|유한회사|농업회사법인|영농조합법인|㈜/g, " ").replace(/\b(co|corp|corporation|company|ltd|limited|inc|incorporated|llc|gmbh|ag|sa|s\.a|spa|s\.p\.a|srl|bv|b\.v|nv|plc|pte|pty|kg|oy|ab|as|sas|sl|ltda|group|holdings?)\b\.?/g, " ").replace(/[^a-z0-9가-힣]+/g, "");
const rdbSupOf = n => { const M = rdbSupOf.M || (rdbSupOf.M = (() => { const M = new Map(); if (window.SUPM && SUPM.src === "rdb") for (const [c, nm, kind, live] of SUPM.rows) { const k = rdbKey(nm); if (k.length >= 2) M.set(k, (M.get(k) || []).concat(`${nm} · ${live.slice(0, 3).join(", ")}${live.length > 3 ? " 외" : ""}`)); } return M; })()); if (!M.size) return null; const st = (() => { const t = String(n).replace(/\((본점|본사|지점|[^)]*공장)\)/g, " ").trim().split(/\s+/); if (t.length > 1 && SITE.test(vnorm(t[t.length - 1]))) t.pop(); return t.join(" "); })();   const kk = M.get(rdbKey(n)) ? rdbKey(n) : rdbKey(st), v = M.get(kk); if (v) { if (/[가-힣]/.test(kk) && kk.length <= 3 && window.COAMB && COAMB[kk]) { const ad = (typeof coInfo === "function" && coInfo(n) || [""])[0] || ""; if (!rdbPlaceOK(kk, ad) && !rdbEvid(kk, n)) return null; }   return [...new Set(v)].join("\n"); }
   
  const O = rdbSupOf.O || (rdbSupOf.O = (() => { const O = new Map(), tk = x => String(x).toLowerCase().replace(/\([^)]*\)/g, " ").split(/[^a-z0-9가-힣]+/).filter(Boolean); for (const [c, nm, kind, live] of SUPM.rows) { const t = tk(nm); if (t.length !== 1 || t[0].length < 2 || /[가-힣]/.test(t[0]) || RDB_GEN.has(t[0]) || (t[0].length === 2 && !/^(cj)$/.test(t[0]))) continue; O.set(t[0], (O.get(t[0]) || []).concat(`${nm} · ${live.slice(0, 3).join(", ")}${live.length > 3 ? " 외" : ""}`)); } return O; })());
  const t0 = String(n).toLowerCase().replace(/\([^)]*\)/g, " ").split(/[^a-z0-9가-힣]+/).filter(Boolean); if (t0.length < 2) return null; const w = O.get(t0[0]); return w ? [...new Set(w)].join("\n") : null; };
const RDB_GEN = new Set("china chinese jilin shandong zhejiang hebei jiangsu jiangxi guangdong guangxi henan hunan hubei yunnan sichuan anhui fujian shaanxi shanxi xinjiang gansu ningxia qinghai liaoning heilongjiang hainan guizhou beijing shanghai tianjin chongqing qingdao xian xi inner hong taiwan japan japanese korea korean india indian usa us america american thailand thai vietnam viet indonesia malaysia philippines france french germany german italy italian spain spanish canada australia australian new zealand nz uk england british global international inter natural nature naturals bio biotech food foods health healthy the golden green best pure first royal great asia asian euro europe nutra nutri nutrition nutritional ingredients ingredient chemical chemicals pharma pharmaceutical life world sino jm taylor specialty midlands anderson synergy penta linda stratum molecules nutraceuticals bayer tatura venkatesh grassland biogenic agritrade".split(" "));  
const fSupOf = mf => { if (!window.SUPM) return null; { const r = rdbSupOf(mf); if (r) return r; } if (!FSUP) { FSUP = new Map(); for (const [c, nm, kind, live] of SUPM.rows) { if (/[가-힣]/.test(nm)) continue; const { j } = fkey(nm); if (j.length < 3) continue; const txt = `${nm}${vcode(c)} · ${live.length ? live.slice(0, 3).join(", ") + (live.length > 3 ? " 외" : "") : "SAP 등록 거래처(현재 사용 자재 없음)"}`; const key = j.slice(0, 3); FSUP.set(key, (FSUP.get(key) || []).concat({ j, txt, live: live.length })); }
    const R = new Map(SUPM.rows.map(r => [r[0], r])); for (const [c, names] of Object.entries(window.SUPALIAS || {})) { const r = R.get(c); if (!r) continue; for (const nm of names) { if (/[가-힣]/.test(nm)) continue; const { j } = fkey(nm); if (j.length < 3) continue; const key = j.slice(0, 3); FSUP.set(key, (FSUP.get(key) || []).concat({ j, txt: supTxt(r[0], r[1], r[3]), live: r[3].length })); } } }
  const { j: m, bd } = fkey(mf); if (m.length < 3) return null; const cand = FSUP.get(m.slice(0, 3)); if (!cand) return null; const hits = [];
  for (const e of cand) { const t = e.j; let sc = 0;
    if (t === m) sc = 3;
    else if (m.startsWith(t) && t.length >= 6 && (bd.has(t.length) || t.length >= 10)) sc = 2 + t.length / 1000;
    else if (t.startsWith(m) && m.length >= 10) sc = 1;
    if (sc) hits.push([sc + e.live / 1e6, e]); }
  if (!hits.length) return null; hits.sort((a, b) => b[0] - a[0]); const top = Math.floor(hits[0][0]); return [...new Set(hits.filter(x => Math.floor(x[0]) === top).slice(0, 3).map(x => x[1].txt))].join("\n"); };
const imSupOf = im => { if (!window.SUPM && !window.PODATA) return null; { const r = rdbSupOf(im); if (r) return r; } const k = vnorm(im); if (k.length < 2) return null; SUPBD = bdOf(im); SUPADDR = ""; const e = supAlias(k) || (supBaseK(k).length <= 3 ? null : supSure(im, supInfo().get(k) || supExact(k), ""));   return e ? [...new Set(e.map(x => x.txt))].join("\n") : null; };
const imCell = (s, q, ds, cut) => { let D = String(ds || "").split(", "), L = String(s || "").split(", ").filter(Boolean); if (cut && D.length === L.length) { const k = L.map((x, i) => i).filter(i => !D[i] || D[i] >= cut); L = k.map(i => L[i]); D = k.map(i => D[i]); }    
  const one = (x, i) => { const w = imSupOf(x), t = q ? hl(x, q) : esc(x); return `<div class="imr">${L.length > 1 && D[i] ? `<span class="imd">${fmtDate(D[i])}</span>` : ""}<span class="imn">${w ? `<b class="ours"${rdbAt(w)} title="거래 업체 · ${esc(w)}">${t}</b>` : t}</span></div>`; };
  if (L.length <= 3) return L.map(one).join("");
  return L.slice(0, 3).map(one).join("") + `<details class="imx"><summary>외 ${L.length - 3}곳 ▾</summary>${L.slice(3).map((x, j) => one(x, j + 3)).join("")}</details>`; };
const fSupTag = mf => { const w = fSupOf(mf); return w ? ` <span class="tag supok" title="${esc(w)}">거래 업체</span>` : ""; };
 
let IMIDX_L = null;
 
const imMaybe = s => { const k = vnorm(s); if (k.length < 2) return null; SUPBD = bdOf(s); SUPADDR = ""; const e = supSure(s, supInfo().get(k) || supExact(k), "", true); return e ? [...new Set(e.map(x => x.txt))] : supMaybe(s); };
const sIm = i => { const a = IMIDX_L.supIm; if (a[i] === undefined) { const s = IMIDX.D.im[i]; a[i] = window.SUPM ? imSupOf(s) || (() => { const m = imMaybe(s); return m ? "M|" + m.slice(0, 3).join("\n") : ""; })() : ""; } return a[i]; };
const sMf = i => { const a = IMIDX_L.supMf; if (a[i] === undefined) { const s = IMIDX.D.mf[i]; a[i] = window.SUPM ? fSupOf(s) || (() => { const g = fGroupOf(s); return g ? "G|" + g : ""; })() : ""; } return a[i]; }; const IMMC = {}, IMMP = {};
function loadImIdx() { return window.IMIDX ? Promise.resolve() : loadScript(DBU("수입신고_목록.js")).catch(() => {}); }
function loadImMonth(ym) {
  if (IMMC[ym]) return Promise.resolve();
  return IMMP[ym] || (IMMP[ym] = loadScript(DBU(`수입신고_${ym}.js`)).then(() => { const A = window["IMM_" + ym] || []; try { delete window["IMM_" + ym]; } catch (_) {} for (const r of A) r[12] = String(r[3] || "").toLowerCase(); IMMC[ym] = A; }, () => { IMMC[ym] = []; }));
}
function vHist(box, q) {
  
  let fld = "n", shown = 40, sortBy = "new", gen = 0;
  const PH = { n: "제품명 (한글·영문, 예: 밀크씨슬, MILK THISTLE)", im: "수입업체" + (window.SUPM ? " 또는 SAP 공급업체 번호" : "") + " (예: 씨제이)", mf: "제조/작업/수출업소" + (window.SUPM ? " 또는 SAP 공급업체 번호" : "") + " (예: JOST)", it: "품목(식품)유형 (예: 덱스트린)" };
  box.innerHTML = `<div class="dmbar"><div class="dmseg" id="ifld" role="group" aria-label="무엇으로 찾을지"><button data-v="n" aria-pressed="true">제품명</button><button data-v="im">수입업체</button><button data-v="mf">제조업소</button></div>${searchBox("iq", PH.n, q, null)}<div class="dmkw"><select id="iko" title="결과 안에서 다시 찾기"><option value="I">포함 ▾</option><option value="E">제외 ▾</option></select><input id="ikw" placeholder="결과 안에서 다시 찾기 (예: 분말)"></div></div>
    <div class="dmopt"><span class="dml"><select class="sel sm" id="isort"><option value="new">최근 처리순</option><option value="old">오래된 순</option></select><select class="sel sm" id="ispan"><option value="1m">최근 1개월</option><option value="3m" selected>최근 3개월</option><option value="1">최근 1년</option><option value="3">최근 3년</option><option value="5">최근 5년</option><option value="all">전체 기간</option>${PEROPT}</select>${perHtml("ispan")}<select class="sel sm" id="idcl"><option value="">구분 전체</option></select><select class="sel sm" id="icty"><option value="">제조국 전체</option></select></span><span class="dmr"><label id="isynw" title="한글·영문·학명·유의어로 넓혀 찾기 (원재료까지)"><input type="checkbox" id="isyn"> 유의어 포함</label><label class="rawchk" title="원료로 보이는 수입 건만 (완제품·샘플 제외)"><input type="checkbox" id="iraw"> 원료성만</label>${window.SUPM ? '<label class="supchk"><input type="checkbox" id="isup"> 거래 업체만</label>' : ""}</span></div>
    <div id="iout" class="out"><div class="note gray">${ic("loader-2")}<div>수입신고 자료를 불러오는 중이에요.</div></div></div>`;
  loadImIdx().then(() => {
    if (!$("#iq")) return;
    if (!window.IMIDX) { $("#iout").innerHTML = emptyBox("수입신고 자료가 아직 없어요", "내일 아침 자동 갱신 뒤에 다시 열어 보세요.", null); return; }
    const D = IMIDX.D;
    if (!IMIDX_L) IMIDX_L = { im: D.im.map(s => String(s).toLowerCase()), mf: D.mf.map(s => String(s).toLowerCase()), itm: D.itm.map(s => String(s).toLowerCase()), supIm: new Array(D.im.length), supMf: new Array(D.mf.length) };
    { const ORD = ["농.임산물", "수산물", "축산물", "가공식품", "식품첨가물", "기구또는용기.포장", "건강기능식품"];
      $("#idcl").innerHTML = `<option value="">구분 전체</option>` + D.dcl.map((d, i) => [d, i]).filter(x => x[0]).sort((x, y) => ((ORD.indexOf(x[0]) + 1) || 99) - ((ORD.indexOf(y[0]) + 1) || 99)).map(([d, i]) => `<option value="${i}">${esc(d)}</option>`).join(""); }
    const setOpt = () => { $("#iq").placeholder = PH[fld]; $("#isynw").style.display = fld === "n" ? "" : "none"; };
    const obj = r => ({ dt: String(r[0]), exp: r[1] || "", ko: r[2], en: r[3] || "", dcl: D.dcl[r[4]], im: D.im[r[5]], mf: D.mf[r[6]], itm: D.itm[r[7]], mc: D.c[r[8]], xc: r[9] >= 0 ? D.c[r[9]] : D.c[r[8]], rw: r[10], raw: r[11] });
    const cutDate = span => { if (span === "c") return perOf("ispan")[0]; if (span === "all") return ""; const d = new Date(); (/m$/.test(span) ? d.setMonth(d.getMonth() - parseInt(span)) : d.setFullYear(d.getFullYear() - +span)); return d.toISOString().slice(0, 10).replace(/-/g, ""); };
    const draw = keep => {
      if (!keep) shown = 40;
      const my = ++gen, span = $("#ispan").value, cd = cutDate(span), ce = perOf("ispan")[1], want = IMIDX.months.map(m => m[0]).filter(m => (!cd || m >= cd.slice(0, 6)) && (!ce || m <= ce.slice(0, 6))), need = want.filter(m => !IMMC[m]), out = $("#iout");
      if (need.length) {
        let done = want.length - need.length; const msg = () => `<div class="note gray">${ic("loader-2")}<div>수입신고 ${want.length}개월 자료를 불러오는 중이에요 (${done}/${want.length}).</div></div>`;
        out.innerHTML = msg();
          (async () => { const Q = need.slice(); const one = async () => { while (Q.length && my === gen) { await loadImMonth(Q.shift()); done++; if (my === gen) out.innerHTML = msg(); } }; await Promise.all([one(), one(), one(), one()]); if (my === gen) draw(keep); })(); return;
      }
      const a0 = $("#iq").value.trim(), cn = fld === "n" ? codeName(a0) : null, a = cn ? cn.nm : a0, ourL = fld === "n" && a ? ourLine(a, cn) : "", syn = fld === "n" && $("#isyn").checked, F = kwMk("#ikw", "#iko"), dcl = $("#idcl").value, supOnly = $("#isup")?.checked, rawOnly = $("#iraw")?.checked, cut = +cd || 0;
      const codeQ = (fld === "im" || fld === "mf") && /^\d{5,8}$/.test(a) ? a : "", codeTag = codeQ ? `(${codeQ})` : "";
      const al = a.toLowerCase(), qs = syn && a ? expand(a) : [];
      
      let okSet = null;
      if (a && fld !== "n") { const L = fld === "im" ? IMIDX_L.im : fld === "mf" ? IMIDX_L.mf : IMIDX_L.itm, S = fld === "im" ? sIm : sMf; okSet = new Uint8Array(L.length); for (let i = 0; i < L.length; i++) if (codeQ ? String(S(i) || "").includes(codeTag) : L[i].includes(al)) okSet[i] = 1; }
      const col = fld === "im" ? 5 : fld === "mf" ? 6 : 7, dI = dcl === "" ? -1 : +dcl, res = [];
      for (const ym of want) for (const r of IMMC[ym]) {
        if ((cut && r[0] < cut) || (ce && r[0] > +ce)) continue; if (dI >= 0 && r[4] !== dI) continue; if (rawOnly && !r[10]) continue;
        if (a) { if (okSet) { if (!okSet[r[col]]) continue; }
          else if (syn) { if (r[13] === undefined) r[13] = norm(`${D.itm[r[7]]}|${r[2]}|${r[3]}|${r[11]}`); if (!qs.some(t => r[13].includes(t))) continue; }
          else if (!(String(r[2]).toLowerCase().includes(al) || r[12].includes(al))) continue; }
        if (supOnly && !(sIm(r[5]) || sMf(r[6]))) continue;  
        if (F && !F(r[2] + " " + r[3])) continue; res.push(r); }
      const cs = $("#icty"), cv = cs.value, cc = {}; res.forEach(r => { const c = D.c[r[8]]; if (c) cc[c] = (cc[c] || 0) + 1; });
      cs.innerHTML = `<option value="">제조국 전체</option>` + Object.entries(cc).sort((x, y) => y[1] - x[1]).map(([c, n]) => `<option value="${esc(c)}"${c === cv ? " selected" : ""}>${esc(c)} (${n})</option>`).join("");
      let list = cv && cc[cv] ? res.filter(r => D.c[r[8]] === cv) : res;
      const codeRow = codeQ && window.SUPM ? SUPM.rows.find(x => String(x[0]) === codeQ) : null;
      const codeLine = !codeQ ? "" : `<div class="note" style="margin-bottom:8px">${codeRow ? `SAP ${esc(codeQ)} <b>${esc(codeRow[1])}</b> — ${fld === "mf" ? "제조업소" : "수입업체"} 이름이 SAP 업체명과 같은 건만` : `SAP 거래처 목록에 없는 번호예요`}</div>`;
      const part = IMIDX.have < IMIDX.blocks ? ` · <span style="color:#b45309">처음 받는 중 ${Math.round(IMIDX.have / IMIDX.blocks * 100)}% (나머지는 다음 자동 갱신 때)</span>` : "";
      if (!list.length) { out.innerHTML = ourL + codeLine + emptyBox("수입식품 신고에서 찾지 못했어요", (fld === "n" ? "이름 일부(특징적인 단어)로 찾아보세요. 예: 밀크씨슬, MILK THISTLE" : "이름 일부로 찾아보세요.") + " 기간을 늘려 보세요.", null); return; }
      if (sortBy === "old") list.reverse();
      if (!a && !rawOnly) list = list.filter(x => x[10]).concat(list.filter(x => !x[10]));
      const hq = fld === "n" && !syn ? [a] : qs;
      const data = { name: `수입식품_${a || "최근"}`, head: ["구분", "수입업체", "제품명(한글)", "제품명(영문)", "품목(유형)", "제조/작업/수출업소", "처리일자", "소비기한", "제조국", "수출국"], get rows() { return list.map(x => { const r = obj(x); return [r.dcl, r.im, r.ko, r.en, r.itm, r.mf, r.dt.replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3"), String(r.exp).replace(/(\d{4})(\d{2})(\d{2})/g, "$1-$2-$3").replace("~", " ~ "), r.mc, r.xc]; }); } };
      const sup = (nm, w, hit) => { const t = hit ? hl(nm, a) : esc(nm); if (!w) return t; const m = w.match(/^([GM])\|/); return m ? supMark(t, w.slice(2), m[1]) : `<b class="ours"${rdbAt(w)} title="거래 업체 · ${esc(w)}">${t}</b>`; };
      const rowH = x => { const r = obj(x); return `<tr><td class="sm">${esc(r.dcl)}</td><td class="sm">${sup(r.im, sIm(x[5]), fld === "im")}</td><td${r.raw && r.raw !== r.ko ? ` title="원재료 ${esc(r.raw)}"` : ""}><span style="font-weight:700">${hlAny(r.ko, hq)}</span></td><td class="sm">${hlAny(r.en, hq)}</td><td class="sm">${fld === "it" ? hl(r.itm, a) : esc(r.itm)}</td><td class="sm">${sup(r.mf, sMf(x[6]), fld === "mf")}</td><td class="sm">${r.dt.replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3")}</td><td class="sm">${esc(String(r.exp).replace(/(\d{4})(\d{2})(\d{2})/g, "$1-$2-$3").replace("~", " ~ "))}</td><td class="sm">${esc(r.mc)}</td><td class="sm">${esc(r.xc)}</td></tr>`; };
      out.innerHTML = ourL + codeLine + `<div class="rhead"><b>총 ${list.length.toLocaleString()}건</b><span>${rawOnly ? "원료성 수입 건만 · " : ""}수입식품정보마루 수입식품조회와 같은 자료 · ${esc(IMIDX.asOf)} 기준${part}</span>${a && fld === "n" ? basketBtn(a) : ""}${csvBtn("imh", data)}</div>
        <div class="tw"><table class="t imt"><thead><tr><th>구분</th><th>수입업체</th><th>제품명(한글)</th><th>제품명(영문)</th><th>품목(유형)</th><th>제조/작업/수출업소</th><th>처리일자</th><th>소비기한</th><th>제조국</th><th>수출국</th></tr></thead><tbody>${list.slice(0, shown).map(rowH).join("")}</tbody></table></div>
        ${list.length > shown ? `<button class="more" id="imore">더 보기 ${ic("chevron-down")}</button>` : ""}`;
      { const mb = $("#imore"), tw = $("#iout .tw"), tb = $("#iout tbody"); if (mb && tw && tb) { let busy = false; const more = () => { if (busy || shown >= list.length) return; busy = true; const add = list.slice(shown, shown + 100); shown += add.length; tb.insertAdjacentHTML("beforeend", add.map(rowH).join("")); if (shown >= list.length) mb.remove(); setTimeout(() => busy = false, 30); }; mb.onclick = more; tw.addEventListener("scroll", () => { if (tw.scrollTop + tw.clientHeight > tw.scrollHeight - 400) more(); }, { passive: true }); } }
    };
    $$("#ifld button").forEach(b => b.onclick = () => { if (fld === b.dataset.v) return; fld = b.dataset.v; $$("#ifld button").forEach(x => x.setAttribute("aria-pressed", x === b)); setOpt(); $("#iq").focus(); draw(); });
    $("#iq").addEventListener("input", deb(() => draw(), 300)); $("#ikw").addEventListener("input", deb(() => draw(), 300));
    perBind("ispan", () => draw());
    ["#isyn", "#iko", "#ispan", "#icty", "#idcl", "#isup", "#iraw"].forEach(s => { const e = $(s); if (e) e.onchange = () => draw(); });
    $("#isort").onchange = e => { sortBy = e.target.value; draw(); };
    setOpt(); draw(); setTimeout(() => $("#iq")?.focus(), 0);
  });
}
function vRev(v, q) {
  setTimeout(() => { if (!q) return; const el = [...$$("[data-rc]")].find(e => e.dataset.rc === q); if (el) { el.scrollIntoView({ block: "start" }); el.style.outline = "2px solid #e3b341"; setTimeout(() => el.style.outline = "", 2500); } }, 50);
  const its = ITEMS.filter(x => x.delay).map(x => { const ours = (analyzeMat(x.name).ours || []).filter(o => !o.end); return { x, d: revDiff(x.code), ours }; }).sort((a, b) => (b.ours.length > 0) - (a.ours.length > 0) || String(a.x.code).localeCompare(String(b.x.code), "ko", { numeric: true }));
  v.innerHTML = `<div class="sx">${its.map(({ x, d, ours }) => `<div class="card" style="margin-bottom:12px" data-rc="${esc(x.code)}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b style="font-size:15px">${esc(x.name)}</b> <span class="code sm">${esc(x.code)}</span> ${ours.length ? '<span class="tag orange">우리 자재</span>' : ""}</div><div style="font-size:12.5px;color:var(--ink-3)">${esc(x.delay.no)} · ${esc(x.delay.when)}</div></div>${d.length ? d.map(z => `<div class="revr"><div><span>지금</span>${esc(z.before)}</div><div><span>바뀜</span><b>${esc(z.after)}</b></div></div>`).join("") : '<div class="none" style="margin-top:6px">바뀌는 문장을 원문에서 못 찾았어요 — 원문에서 확인</div>'}${ours.length ? `<div style="font-size:12.5px;color:var(--ink-3);margin-top:6px">우리 자재: ${ours.slice(0, 4).map(o => esc(o.name)).join(" · ")}${ours.length > 4 ? " 외" : ""}</div>` : ""}<div class="actions" style="margin-top:8px"><button class="abtn" data-go="card" data-q="${esc(x.name)}">${ic("file-description")}통합조회</button><button class="abtn" data-go="spec" data-q="${esc(x.name)}">${ic("list-details")}규격 원문</button></div></div>`).join("") || '<div class="none">시행 예정 개정이 없어요</div>'}</div>`;
}

const CCN = { US: "미국", CN: "중국", IN: "인도", JP: "일본", TH: "태국", DK: "덴마크", PL: "폴란드", FR: "프랑스", DE: "독일", MX: "멕시코", IT: "이탈리아", MY: "말레이시아", NZ: "뉴질랜드", SG: "싱가포르", TW: "대만", ES: "스페인", IL: "이스라엘", CR: "코스타리카", AU: "호주", CA: "캐나다", BR: "브라질", NO: "노르웨이", EU: "EU", CO: "콜롬비아", ID: "인도네시아", AT: "오스트리아", CH: "스위스", VN: "베트남", WS: "사모아", KR: "한국", PH: "필리핀", GB: "영국", NL: "네덜란드", BE: "벨기에", CL: "칠레", PE: "페루", IE: "아일랜드", FI: "핀란드", SE: "스웨덴" };
function vCty(box) {
  const IR = window.IMP ? IMP.rows : [], act = OURM.filter(o => o.imp && !o.end && o.co && o.co !== "KR"), G = {};
  act.forEach(o => (G[o.co] = G[o.co] || []).push(o));
  const rows = Object.entries(G).map(([cc, ms]) => { const ir = IR.filter(x => x[1] === cc); return { cc, cn: (ir[0] && ir[0][0]) || CCN[cc] || cc, ms, skip: ir.filter(x => /생략/.test(x[5])), ban: ir.filter(x => /불가/.test(x[5])) }; }).sort((a, b) => b.ms.length - a.ms.length);
  box.innerHTML = `<div style="font-size:13px;color:var(--ink-3);margin-bottom:10px">지금 쓰는 우리 수입원료(SAP 자재마스터, 단종 제외)를 원산국별로 묶었어요. 정밀검사 생략·수입불가는 식약처 국가별 수입식품 품목정보 중 우리 원료와 맞닿는 품목이에요.</div><div class="tw"><table class="t"><thead><tr><th>원산국</th><th>우리 수입원료</th><th>정밀검사 생략 품목</th><th>수입불가 품목</th></tr></thead><tbody>${rows.map(x => `<tr><td class="nm">${esc(x.cn)} <span class="code sm">${esc(x.cc)}</span></td><td><details class="upd" style="margin:0"><summary style="color:var(--ink-2)">${x.ms.length}종 · ${esc(x.ms.slice(0, 2).map(o => cleanMat(o.name).slice(0, 18)).join(", "))}${x.ms.length > 2 ? " …" : ""}</summary>${x.ms.map(o => `<div><a data-go="card" data-q="${esc(findRawName(o.name) || cleanMat(o.name))}" style="cursor:pointer">${esc(o.name)}</a> <span class="code sm">${esc(o.code)}</span></div>`).join("")}</details></td><td>${x.skip.length ? `<details class="upd" style="margin:0"><summary><span class="tag sky">${x.skip.length}</span></summary>${x.skip.map(s => `<div>${esc(s[2])}</div>`).join("")}</details>` : '<span style="color:var(--ink-3)">-</span>'}</td><td>${x.ban.length ? `<details class="upd" style="margin:0"><summary><span class="tag red">${x.ban.length}</span></summary>${x.ban.map(s => `<div>${esc(s[2])}</div>`).join("")}</details>` : '<span style="color:var(--ink-3)">-</span>'}</td></tr>`).join("")}</tbody></table></div>`;
}
function vAllow(box, q) {
  let st = "", shownA = 200;
  box.innerHTML = `<div class="sbar alw"><label class="sbox">${ic("search")}<input id="iq" placeholder="품목 · 우리 자재 · 국가 (예: 강낭콩, 10003007, 중국)" value="${esc(q)}" autocomplete="off"></label><div class="tabs" style="margin:0" id="ist">${[["", "전체"], ["sky", "정밀검사 생략"], ["green", "수입허용"], ["red", "수입불가"], ["gray", "기타(전자위생증명서 등)"]].map(([k, n], i) => `<button data-k="${k}" aria-selected="${!i}">${k ? `<span class="dot ${k}"></span>` : ""}${n}</button>`).join("")}</div></div><div class="dmopt"><span></span><span class="dmr"><label class="supchk"><input type="checkbox" id="iours"> 우리 자재만</label></span></div><div id="iout" class="out"></div>`;
  $$("#ist button").forEach(b => b.onclick = () => { st = b.dataset.k; $$("#ist button").forEach(x => x.setAttribute("aria-selected", x === b)); draw(); });
  const src = `<div style="font-size:12.5px;color:var(--ink-3)">식약처 국가별 수입식품 품목정보 · ${window.IMP ? esc(window.IMP.asOf) : ""} 기준 · 전체 ${IMPR.length.toLocaleString()}건 · 우리 자재는 SAP 수입원료와 품목 이름이 맞닿는 것 · 품목은 원물 기준이라 가공 원료는 관할청 확인</div>`;
  const draw = keep => {
    if (!keep) shownA = 200;
    const iRaw = $("#iq").value.trim(), cRaw = "", iqs = iRaw ? expand(iRaw) : [], cq = norm(iRaw), out = $("#iout");
    const onlyOurs = $("#iours")?.checked; const rows = IMPR.filter(r => (!onlyOurs || r.mats.length) && (!st || impCls(r.st) === st) && (!iRaw || matchQ(iqs, r.item + "|" + r.mats.map(m => m[1]).join("|")) || r.mats.some(m => String(m[0]) === iRaw) || norm(r.cn) === cq || String(r.cc).toUpperCase() === iRaw.toUpperCase() || (cq.length >= 2 && norm(r.cn).startsWith(cq))));
    if (!rows.length) { out.innerHTML = emptyBox("국가별 수입식품 품목정보에서 찾지 못했어요", "품목은 원물 이름이에요(예: 포도, 강낭콩). 원료가 들어온 기록은 수입 실적 탭에서 찾아보세요.", iRaw ? suggest(iRaw, [...new Set(IMPR.map(r => r.item))]) : suggest(cRaw, [...new Set(IMPR.map(r => r.cn))])) + `<div class="actions"><button class="abtn pri" data-go="imp" data-q="${esc(iRaw)}">${ic("truck-delivery")}원료 수입이력에서 찾기</button></div>` + src; return; }
    rows.sort((x, y) => (y.mats.length ? 1 : 0) - (x.mats.length ? 1 : 0));
    const data = { name: "수입허용_우리원료", head: ["국가", "국가코드", "품목", "품목코드", "구분", "우리 자재"], rows: rows.map(r => [r.cn, r.cc, r.item, r.ic, r.st, r.mats.map(m => `${m[0]} ${m[1]}`).join(" / ")]) };
    const rowH = r => `<tr><td class="nm">${hl(r.cn, cRaw)} <span class="code sm">${esc(r.cc)}</span></td><td>${hlAny(r.item, iqs)}</td><td><span class="tag ${impCls(r.st)}" style="white-space:nowrap" title="${esc(r.st)}">${esc(impShort(r.st))}</span></td><td class="sm">${r.mats.map(m => `<div class="imr"><span class="mcode">${esc(m[0])}</span>${hlAny(m[1], iqs)}</div>`).join("")}</td></tr>`;
    out.innerHTML = `${iRaw ? synLine(iRaw, iqs) : ""}<div class="rhead"><b>${rows.length.toLocaleString()}건</b>${csvBtn("imp", data)}</div><div class="tw"><table class="t alt"><colgroup><col style="width:14%"><col style="width:24%"><col style="width:12%"><col style="width:50%"></colgroup><thead><tr><th>국가</th><th>품목</th><th>구분</th><th>우리 자재</th></tr></thead><tbody>${rows.slice(0, shownA).map(rowH).join("")}</tbody></table></div>${rows.length > shownA ? `<button class="more" id="almore">더 보기</button>` : ""}${src}`;
    growTbl("#iout", "#almore", rows, () => shownA, n => { shownA = n; }, 200, rowH);
  };
  $("#iq").addEventListener("input", deb(() => draw())); $("#iours").onchange = () => draw(); draw(); setTimeout(() => $("#iq")?.focus(), 0);
}


function cmpView(box) {
  const names = getCmp(), xs = names.map(n => ITEMS.find(x => x.name === n)).filter(Boolean);
  if (!xs.length) { box.innerHTML = `<div class="note gray">${ic("bulb")}<div>원료 카드의 <b>${ic("plus")}</b> 버튼이나 규격 화면의 <b>비교에 담기</b>로 최대 4개까지 담으면, 함량·규격·섭취량·기능성을 나란히 보여줘요.</div></div>`; return; }
  const F = [["코드", x => "제3. " + x.code], ["구분", x => x.kind], ["기능성분(지표성분) 함량", x => x.content], ["규격 · 원료성 제품", x => x.spraw], ["규격 · 최종제품", x => x.spfin], ["일일섭취량", x => x.intake], ["기능성", x => x.func], ["원재료", x => x.rawm], ["섭취 시 주의사항", x => x.caution], ["시행 예정 개정", x => x.delay ? `${x.delay.no} · ${x.delay.when}` : ""]];
  const data = { name: "원료비교", head: ["항목", ...xs.map(x => x.name)], rows: F.map(([k, f]) => [k, ...xs.map(x => f(x) || "")]) };
  box.innerHTML = `<div class="rhead"><b>${xs.length}개 원료 비교</b><span>최대 4개 · 이 PC 브라우저에 저장돼요</span>${csvBtn("cmp", data)}<button class="xbtn" id="cmpClr">${ic("trash")}모두 빼기</button></div>
    <div class="tw"><table class="t cmp"><thead><tr><th></th>${xs.map(x => `<th><button class="lnk" data-go="spec" data-q="${esc(x.name)}">${esc(x.name)}</button> ${cmpBtn(x.name, true)}</th>`).join("")}</tr></thead><tbody>${F.map(([k, f]) => `<tr><th>${k}</th>${xs.map(x => `<td>${esc(f(x) || "—").replace(/\n/g, "<br>")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  $("#cmpClr").onclick = () => { store.set("pg_cmp", "[]"); cmpView(box); const n = $("#cmpN"); if (n) n.textContent = 0; };
  box.querySelectorAll("[data-cmp]").forEach(b => b.addEventListener("click", () => setTimeout(() => cmpView(box), 0)));
}


const CHECK = [["아스타잔틴","","식품원료 목록에 없음","고시형 원료","2-27"],["실리마린","","식품원료 목록에 없음","고시형 원료","2-14"],["대두단백","","식품원료 등재","고시형 원료","2-53"],["비타민B1","","식품첨가물 품목","고시형 원료","1-6"],["석류피","","목록 미등재","제조 사용 불가 원료",""],["모란껍질","모란","부위 확인 필요","제조 사용 불가 원료",""],["브루신","","목록 미등재","제조 사용 불가 원료",""],["커피","","식품원료 등재","개별인정형 원료",""],["산화마그네슘","","식품첨가물 품목","고시형 원료","1-16"],["젖산칼슘","","식품첨가물 품목","고시형 원료","1-15"],["비타민K2","","식품첨가물 품목","고시형 원료","1-5"],["감","","식품원료 등재","개별인정형 원료",""],["배","","식품원료 등재","인정 이력 없음",""],["글루코사민","","식품첨가물 품목","고시형 원료","2-30"],["홍삼","","식품원료 등재","고시형 원료","2-2"],["홍삼농축액","홍삼","식품원료 등재","고시형 원료","2-2"],["홍삼껍질추출물","홍삼","부위 확인 필요","고시형 원료","2-2"],["인삼","","식품원료 등재","고시형 원료","2-1"],["red ginseng","","식품원료 등재","고시형 원료","2-2"],["루테인","","식품원료 목록에 없음","고시형 원료","2-26"],["밀크씨슬","","식품원료 등재","고시형 원료","2-14"],["밀크시슬","","식품원료 등재","고시형 원료","2-14"],["루꿀라","","식품원료 등재","인정 이력 없음",""],["루콜라","","식품원료 등재","인정 이력 없음",""],["pine bark","","식품원료 등재","개별인정형 원료",""],["굴","","식품원료 등재","개별인정형 원료",""],["굴추출물","굴","식품원료 등재","개별인정형 원료",""],["oyster extract","oyster","식품원료 등재","개별인정형 원료",""],["꿀","","식품원료 등재","인정 이력 없음",""],["요거트분말","요거트","목록 미등재","인정 이력 없음",""],["콤부차분말","콤부차","목록 미등재","인정 이력 없음",""],["석류","","식품원료 등재","개별인정형 원료",""],["감수","","목록 미등재","제조 사용 불가 원료",""],["마황","","목록 미등재","제조 사용 불가 원료",""],["요힘베","","목록 미등재","제조 사용 불가 원료",""],["알로에","","식품원료 등재","고시형 원료","2-47"],["가르시니아","","제한적 사용 원료","고시형 원료","2-25"],["프로바이오틱스","","균종별 확인 필요","고시형 원료","2-51"],["비타민C","","식품첨가물 품목","고시형 원료","1-14"],["아연","","식품첨가물 품목","고시형 원료","1-18"],["오메가3","","식품원료 목록에 없음","고시형 원료","2-16"],["히알루론산","","식품첨가물 품목","고시형 원료","2-57"],["녹차추출물","","식품원료 등재","고시형 원료","2-6"],["강황","","제한적 사용 원료","개별인정형 원료",""],["흑마늘","마늘","식품원료 등재","고시형 원료","2-60"],["쏘팔메토","","식품원료 목록에 없음","고시형 원료","2-28"],["코엔자임Q10","","식품원료 목록에 없음","고시형 원료","2-9"],["MSM","","식품원료 목록에 없음","고시형 원료","2-55"],["대두이소플라본","","식품원료 목록에 없음","고시형 원료","2-10"],["포스파티딜세린","","식품원료 목록에 없음","고시형 원료","2-29"],["보스웰리아","","제한적 사용 원료","개별인정형 원료",""],["포도씨","포도","식품원료 등재","개별인정형 원료",""],["포도씨추출물","포도","식품원료 등재","개별인정형 원료",""],["적포도","포도","식품원료 등재","개별인정형 원료",""],["유기농강황","강황","제한적 사용 원료","개별인정형 원료",""],["백수오","","제한적 사용 원료","개별인정형 원료",""],["굴 추출물 분말","굴","식품원료 등재","개별인정형 원료",""],["홍삼 농축액","홍삼","식품원료 등재","고시형 원료","2-2"],["포도씨 추출물","포도","식품원료 등재","개별인정형 원료",""],["석류껍질추출물","석류","부위 확인 필요","개별인정형 원료",""],["당근씨","당근","부위 확인 필요","인정 이력 없음",""]];
function vCheck(v) {
  const rows = CHECK.map(([q, b, fd, hf, cd]) => { const A = analyzeMat(q), got = [A.base || "", A.food[2], A.hf[2], A.g3.map(x => x.code).join("/")], exp = [b, fd, hf, cd]; return { q, got, exp, ok: got.every((x, i) => x === exp[i]) }; });
  const bad = rows.filter(r => !r.ok);
  v.innerHTML = `<div class="panel"><h2 id="chk-sum">정답표 점검 — ${rows.length}개 중 ${bad.length ? `<b style="color:var(--red,#c00)">${bad.length}개 다름</b>` : "모두 같음"}</h2><table class="tbl"><thead><tr><th>원료</th><th>판단 기준</th><th>식품원료</th><th>건기식</th><th>고시형</th></tr></thead><tbody>${rows.map(r => `<tr style="${r.ok ? "" : "background:#fde8e8"}"><td>${esc(r.q)}</td>${r.got.map((x, i) => `<td>${esc(x)}${x !== r.exp[i] ? ` <small>(정답 ${esc(r.exp[i]) || "없음"})</small>` : ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

 
let _TU = null; const testUsers = () => { if (_TU) return _TU; _TU = new Map(); GJ.forEach(d => { if (d.g === "시험법" || !/개별기준/.test(d.g)) return; const nm = d.t.replace(/_.*$/, ""); for (const m of d.x.matchAll(/제\s?4\.\s?(\d+-\d+)/g)) { const L = _TU.get(m[1]) || []; if (!L.includes(nm)) L.push(nm); _TU.set(m[1], L); } }); return _TU; };
function vTest(v, q, sub) {
  const m = modOf("test"), list = GJ.map((d, i) => ({ d, i })).filter(o => o.d.g === "시험법");
  if (sub) { const o = list.find(x => String(x.i) === sub); if (o) return testDetail(v, o.d, q); }
  v.innerHTML = head(modOf("law")) + lawTabs("test") + `<div class="panel">${searchBox("tq", "시험법·성분명", q, ["붕해", "비타민씨", "진세노사이드", "식이섬유", "프로바이오틱스"])}<div id="tout" style="margin-top:14px"></div></div>`;
  const NX = list.map(o => norm(o.d.x));
  bindSearch("tq", () => {
    const q = $("#tq").value.trim(), qs = q ? expand(q) : [];
    let rows = list.map((o, k) => ({ ...o, t: !q || matchQ(qs, o.d.t), b: q && qs.some(t => NX[k].includes(t)) })).filter(o => !q || o.t || o.b);
    rows.sort((a, b) => b.t - a.t);
    const U = testUsers(), SEC = { "1": "1. 일반원칙", "2": "2. 일반 시험법 (붕해·중금속·미생물 등)", "3": "3. 성분별 시험법" };
    $("#tout").innerHTML = (q ? synLine(q, qs) : "") + (rows.length ? Object.keys(SEC).map(s => { const rs = rows.filter(o => String(o.d.c).split("-")[0] === s); return rs.length ? `<div class="tsec">${SEC[s]} <small>${rs.length}</small></div><div class="tw"><table class="t tstt"><thead><tr><th>번호</th><th>시험법</th><th>이 시험법을 쓰는 원료</th><th></th></tr></thead><tbody>${rs.map(o => { const us = U.get(o.d.c) || [], eq = (o.d.x.match(/\[수식:/g) || []).length; return `<tr class="clk" data-go="test" data-sub="${o.i}" data-q="${esc(q)}"><td class="code">${esc(o.d.c)}</td><td><b>${hl(o.d.t, q)}</b>${!o.t && o.b ? ' <span class="tag amber">본문에 언급</span>' : ""}</td><td class="tus" title="${esc(us.join(", "))}">${us.length ? esc(us.join(", ")) : ""}</td><td class="tnum">${eq ? `계산식 ${eq}` : ""}</td></tr>`; }).join("")}</tbody></table></div>` : ""; }).join("") : emptyBox("공전 시험법에서 찾지 못했어요", "식품공전 일반시험법일 수 있어요 — 공전 원문 → 관련 고시에서 찾아보세요.", suggest(q, list.map(o => o.d.t))));
  });
}
function testDetail(v, d, q) {
  v.innerHTML = `<button class="back" data-go="test" data-q="${esc(q)}">${ic("arrow-left")}시험법 목록</button><div class="panel"><div class="dhead"><h2>${esc(d.t)}</h2><span class="code">제4. ${esc(d.c)}</span></div><div style="color:var(--ink-3);font-size:13px;margin-bottom:12px">「건강기능식품의 기준 및 규격」 ${GJNO}</div><div class="law">${lawHtml(d.x.split("\n"), q)}</div></div>`;
  const mk = v.querySelector("mark"); if (mk) setTimeout(() => mk.scrollIntoView({ block: "center" }), 0);
}


let LAWL = null, lawCbs = [], lawLoading = false;
function loadLaw(cb) { if (LAWL) return cb && cb(); if (cb) lawCbs.push(cb); if (lawLoading) return; lawLoading = true; const s = document.createElement("script"); s.src = DBU("고시.js"); s.onload = () => { LAWL = window.LAW.map(d => ({ ...d, lines: d.x.split("\n") })); lawCbs.forEach(f => f()); lawCbs = []; }; document.body.appendChild(s); }
const LISTS = [
  { id: "a1", name: "식품에 사용할 수 있는 원료", src: "식품공전 [별표 1]", rows: () => M.filter(r => r.source === "식품원료(별표1)"), cols: [["고유번호", r => r.id, "code"], ["명칭", r => r.name, "nm"], ["이명", r => dash(r.aliases)], ["학명", r => dash(r.latin)], ["사용부위", r => dash(r.part)]] },
  { id: "a2", name: "제한적으로 사용할 수 있는 원료", src: "식품공전 [별표 2]", rows: () => M.filter(r => r.source === "식품원료(별표2)"), cols: [["고유번호", r => r.id, "code"], ["명칭", r => r.name, "nm"], ["이명", r => dash(r.aliases)], ["사용부위", r => dash(r.part)], ["사용조건", r => dash(r.condition)]] },
  { id: "a3", name: "한시적 기준에서 전환된 원료", src: "식품공전 [별표 3]", rows: () => M.filter(r => r.source === "식품원료(별표3)"), cols: [["고유번호", r => r.id, "code"], ["명칭", r => r.name, "nm"], ["사용부위", r => dash(r.part)], ["제조·사용조건", r => dash(r.condition)]] },
  { id: "ind", name: "건기식 개별인정 원료", src: "식약처 인정현황 API", rows: () => INDIV, cols: [["원료명", r => r.n, "nm"], ["인정번호", r => r.no, "code"], ["업체", r => r.co || ""], ["기능성", r => r.f], ["섭취량", r => r.d]] },
  { id: "g5", name: "건기식 제조 사용불가 원료", src: "건기식 공전 [별표 5]", rows: () => M.filter(r => /금지/.test(r.source)), cols: [["원료명", r => r.name, "nm"], ["학명", r => dash(r.latin)], ["이명", r => dash(r.aliases)]] }
];
const lawTabs = tab => `<div class="tabs">${[["toc", "공전 본문"], ["annex", "별표"], ["test", "시험법"], ["rev", "개정·시행 예정"], ["lists", "사용가부 목록"], ["search", "관련 고시 검색"]].map(([k, n]) => `<button ${k === "test" ? 'data-go="test"' : `data-go="law" data-sub="${k}"`} aria-selected="${tab === k}">${n}</button>`).join("")}</div>`;
function vLaw(v, q, sub) {
  const m = modOf("law"), tab = (sub || "toc").split(":")[0];
  v.innerHTML = head(m) + lawTabs(tab) + `<div id="lv"></div>`;
  const box = $("#lv");
  if (tab === "toc") {
    const groups = [...new Set(GJ.map(d => d.g))].filter(g => g !== "별표" && g !== "개정·부칙");
    const NAME = { "총칙·공통기준": "총칙 · 공통 기준", "개별기준 · 개요": "개별 기준 개요", "개별기준 · 영양성분": "1. 영양성분", "개별기준 · 기능성 원료": "2. 기능성 원료", "시험법": "제4. 시험법" };
    box.innerHTML = `<div class="two"><div class="side">${groups.map(g => { const ds = GJ.map((d, i) => ({ d, i })).filter(o => o.d.g === g); return `<details ${g === "총칙·공통기준" ? "open" : ""}><summary>${ic("folder")}${esc(NAME[g] || g)}<span class="n">${ds.length}</span></summary>${ds.map(o => `<button data-doc="${o.i}">${/\d-/.test(o.d.c) ? `<span class="c">${esc(o.d.c)}</span>` : ""}${esc(o.d.t.replace(/_삭제_/, "<삭제>").replace(/_/g, "/"))}</button>`).join("")}</details>`; }).join("")}</div><div class="panel law" id="doc"></div></div>`;
    const open = i => { const d = GJ[i]; $$("#lv .side button").forEach(b => b.setAttribute("aria-current", +b.dataset.doc === i)); $("#doc").innerHTML = `<div class="dhead"><h2 style="font-size:24px">${esc(d.t.replace(/_/g, "/"))}</h2>${/\d-/.test(d.c) ? `<span class="code">${esc(d.c)}</span>` : ""}</div><div style="color:var(--ink-3);font-size:13px;margin-bottom:8px">「건강기능식품의 기준 및 규격」 ${GJNO}</div>${lawHtml(d.x.split("\n"), q)}`; };
    $("#lv .side").onclick = e => { const b = e.target.closest("[data-doc]"); if (b) { open(+b.dataset.doc); if (innerWidth < 980) $("#doc").scrollIntoView({ behavior: "smooth" }); } };
    open(GJ.findIndex(d => d.t === "총칙"));
  } else if (tab === "annex") {
    const an = GJ.map((d, i) => ({ d, i })).filter(o => o.d.g === "별표");
    const ANDESC = { 1: "검체 채취 시 무작위 추출", 2: "라벨 '1일 영양성분 기준치 대비 %' 계산 기준", 3: "영양소별 권장·상한 섭취량", 4: "공전 시험법 대신 식품공전 등 다른 시험법을 쓰는 항목", 5: "건강기능식품 원료로 쓸 수 없는 동·식물" };
    const at = o => { const m = o.d.x.match(/\[별표\s*(\d)\]\s*([^\n]+)/); return m ? [m[1], m[2].trim()] : ["", o.d.t]; };
    box.innerHTML = `<div class="antabs">${an.map(o => { const [k, t] = at(o); return `<button data-an="${o.i}" aria-selected="false" title="${esc(ANDESC[k] || "")}">[별표 ${k}] ${esc(t)}</button>`; }).join("")}<span class="anlk">식품공전 <button data-go="law" data-sub="lists:a1">식품원료 목록 ${ic("arrow-right")}</button><button data-go="pest">농약 잔류기준 ${ic("arrow-right")}</button></span></div><div class="panel law" id="anv" hidden style="margin-top:12px"></div>`;
    $$("#lv [data-an]").forEach(b => b.onclick = () => { $$("#lv [data-an]").forEach(x => x.setAttribute("aria-selected", x === b)); const d = GJ[+b.dataset.an]; const p = $("#anv"); p.hidden = false; { const [k, t] = at({ d }); p.innerHTML = `<div class="dhead"><h2 style="font-size:22px">[별표 ${k}] ${esc(t)}</h2></div>${ANDESC[k] ? `<div style="color:var(--ink-3);font-size:13px;margin:-4px 0 10px">${esc(ANDESC[k])}</div>` : ""}${lawHtml(d.x.split("\n").slice(1), "")}`; } });
    { const k = (sub || "").split(":")[1]; if (k) { const o = an.find(o => new RegExp("^별표" + k + "_").test(o.d.t)); if (o) $(`#lv [data-an="${o.i}"]`)?.click(); } else $("#lv [data-an]")?.click(); }
  } else if (tab === "rev" && (sub || "").split(":")[1] !== "hist") {
    const nUp = ITEMS.filter(x => x.delay).length;
    box.innerHTML = `<div class="tabs sm" id="rvsub"><button data-go="law" data-sub="rev" aria-selected="true">시행 예정 ${nUp}</button><button data-go="law" data-sub="rev:hist" aria-selected="false">개정 이력</button></div><div id="rvup"></div>`;
    vRev($("#rvup"), q);
  } else if (tab === "rev") {
    const plan = I ? I.related.filter(r => r.stage === "시행예정") : [];
    box.innerHTML = `<div class="tabs sm" id="rvsub"><button data-go="law" data-sub="rev" aria-selected="false">시행 예정 ${ITEMS.filter(x => x.delay).length}</button><button data-go="law" data-sub="rev:hist" aria-selected="true">개정 이력</button></div>${plan.length ? `<div class="note warn" style="margin-bottom:14px">${ic("calendar-event")}<div><b>아직 시행 전인 관련 고시</b> ${plan.map(r => `「${esc(r.name)}」 제${esc(r.no)}호 (${fmtDate(r.eff)} 시행)`).join(" · ")}</div></div>` : ""}<div class="panel"><div class="sbar"><label class="sbox">${ic("search")}<input id="rvq" placeholder="원료명·조항·연도" autocomplete="off"></label></div><div id="rvo" class="out"></div></div>`;
    const draw = () => { const qq = $("#rvq").value.trim(); const rows = REV.filter(r => !qq || (r.no + r.body).toLowerCase().includes(qq.toLowerCase())); $("#rvo").innerHTML = rows.slice(0, 30).map(r => { const [main, ...b] = r.body.split(/부\s*칙/); const dl = [...new Set(futureDates(b.join(" ")).map(x => x.txt))]; return `<div class="item" style="background:var(--card)"><div class="h"><span class="nm">${hl(r.no, qq)}</span>${dl.map(x => `<span class="tag orange">${esc(x)}</span>`).join("")}</div><div style="font-size:14px;margin-top:6px">${hl(main.replace(/\s*○\s*/g, "\n· ").trim(), qq).replace(/\n/g, "<br>")}</div>${b.length ? `<details class="acc"><summary>부칙 <small>시행일·적용례·경과조치</small></summary><div class="in" style="font-size:13.5px">${hl("부칙" + b.join("부칙"), qq)}</div></details>` : ""}</div>`; }).join("") || emptyBox("찾지 못했어요", "", null); };
    $("#rvq").addEventListener("input", deb(draw)); draw();
  } else if (tab === "lists") {
    const lid = (sub || "").split(":")[1] || "a1", L = LISTS.find(x => x.id === lid) || LISTS[0], rows = L.rows();
    box.innerHTML = `<div class="ltiles">${LISTS.map(x => `<button data-go="law" data-sub="lists:${x.id}" data-q="${esc(q)}" aria-selected="${x.id === L.id}" class="lt ${x.id}"><span class="lsrc">${esc(x.src)}</span><b>${esc(x.name)}</b><span class="lcnt">${x.rows().length.toLocaleString()}<small>건</small></span></button>`).join("")}</div><div class="panel"><div style="font-size:13px;color:var(--ink-3);margin-bottom:8px">${esc(L.src)} · ${rows.length.toLocaleString()}건</div>${searchBox("lq", "이 목록에서 찾기", q, null)}<div id="lo" class="out"></div></div>`;
    const HAY = rows.map(r => norm(L.cols.map(([, f]) => f(r)).join("|")));
    let shown = 200;
    const draw = () => { const qq = $("#lq").value.trim(), qs = qq ? expand(qq) : [], idx = []; HAY.forEach((h, i) => { if (!qq || qs.some(t => h.includes(t))) idx.push(i); }); $("#lo").innerHTML = idx.length ? `${qq ? synLine(qq, qs) : ""}<div class="rhead"><b>${idx.length.toLocaleString()}건</b>${csvBtn("list", { name: L.name, head: L.cols.map(c => c[0]), rows: idx.map(i => L.cols.map(([, f]) => f(rows[i]))) })}</div><div class="tw"><table class="t lst"><thead><tr>${L.cols.map(([h]) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${idx.slice(0, shown).map(i => `<tr>${L.cols.map(([, f, c]) => `<td${c ? ` class="${c}"` : ""}>${hl(f(rows[i]), qq)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${idx.length > shown ? `<button class="more" id="lmore">200건 더 보기 ${ic("chevron-down")}</button>` : ""}` : emptyBox("이 목록에서 찾지 못했어요", "", suggest(qq, rows.map(r => L.cols[1][1](r)))); const mb = $("#lmore"); if (mb) mb.onclick = () => { shown += 200; draw(); }; };
    bindSearch("lq", draw);
  } else {
    box.innerHTML = `<div class="panel"><div class="sbar"><label class="sbox">${ic("search")}<input id="gq" placeholder="키워드" value="${esc(q)}" autocomplete="off"></label><select class="sel" id="gdoc"><option value="">전체 (공전 + 관련 고시)</option><option value="gj">건기식 공전</option></select></div><div class="two" style="margin-top:14px;grid-template-columns:340px minmax(0,1fr)"><div class="hits" id="gh" style="max-height:calc(100vh - 260px);overflow:auto"></div><div class="panel law" id="gv" style="max-height:calc(100vh - 260px);overflow:auto;box-shadow:none"><div class="empty">${ic("file-search")}<b>왼쪽 결과를 누르면 원문이 열려요</b></div></div></div></div>`;
    const NX = GJ.map(d => d.x.toLowerCase()); let NXN = null;
    const snip = (raw, lq, qs) => { const p = Math.max(0, raw.toLowerCase().indexOf(lq)); return hlAny(raw.slice(Math.max(0, p - 30), p + 90).replace(/^\|\s*|\s*\|$/g, "").replace(/\s*\|\s*/g, " · ").replace(/\s+/g, " "), qs); };
    const draw = () => {
      const qq = $("#gq").value.trim(), lq = qq.toLowerCase(), f = $("#gdoc").value, out = $("#gh"), qs = qq ? expand(qq) : [];
      if (!NXN) NXN = GJ.map(d => norm(d.x));
      if (!lq) { out.innerHTML = `<div class="note gray">${ic("bulb")}<div>공전과 식품공전·식품첨가물공전·기능성원료 인정규정·표시기준·건기식법령 원문에서 찾아요.</div></div>`; return; }
      let h = "";
      if (!f || f === "gj") { const hits = GJ.map((d, i) => ({ d, i })).filter(o => qs.some(t => NXN[o.i].includes(t))); if (hits.length) h += `<div style="font-weight:700;font-size:13px;margin:4px 2px 8px;color:var(--indigo)">건기식 공전 · ${hits.length}개 항목</div>` + hits.slice(0, 80).map(o => `<button class="hit" data-gj="${o.i}"><b>${esc(o.d.c)} ${esc(o.d.t.replace(/_/g, "/"))}</b><div class="s">…${snip(o.d.x, lq, qs)}…</div></button>`).join(""); }
      if (LAWL && f !== "gj") { let n = 0; const hits = []; LAWL.forEach((d, di) => { if (f && d.k + "|" + d.s !== f) return; if (!d.nl) d.nl = d.lines.map(norm); d.nl.forEach((l, li) => { if (qs.some(t => l.includes(t))) { n++; if (hits.length < 200) hits.push({ di, li }); } }); }); if (n) { h += `<div style="font-weight:700;font-size:13px;margin:12px 2px 8px;color:var(--indigo)">관련 고시 · ${n.toLocaleString()}곳${n > 200 ? " (200곳 표시)" : ""}</div>`; let prev = -1; for (const x of hits) { const d = LAWL[x.di], l = d.lines[x.li]; if (x.di !== prev) { h += `<div style="font-size:12.5px;color:var(--ink-2);margin:8px 2px 4px">${ic("file-text")} ${esc(d.n)}${d.s === "시행예정" ? ' <span class="tag orange">시행예정</span>' : ""}</div>`; prev = x.di; } h += `<button class="hit" data-law="${x.di}:${x.li}"><div class="s">…${snip(l, lq, qs)}…</div></button>`; } } }
      out.innerHTML = h ? synLine(qq, qs) + h : emptyBox("찾지 못했어요", "다른 표현으로 찾아보세요.", null);
    };
    const openLaw = (di, li, before = 30, after = 100) => { const d = LAWL[di], qq = $("#gq").value.trim(), [a, b] = (() => { let a = Math.max(0, li - before), b = Math.min(d.lines.length, li + after); const T = i => (d.lines[i] || "").trim().startsWith("|"); for (let k = 0; k < 400 && a > 0 && T(a) && T(a - 1); k++) a--; for (let k = 0; k < 400 && b < d.lines.length && T(b) && T(b - 1); k++) b++; return [a, b]; })()  , p = $("#gv"); p.innerHTML = `<div class="dhead"><h2 style="font-size:20px">「${esc(d.n)}」</h2>${d.s === "시행예정" ? `<span class="tag orange">시행예정 ${fmtDate(d.eff)}</span>` : '<span class="tag green">시행중</span>'}</div><div style="color:var(--ink-3);font-size:13px">제${esc(d.no)}호 · ${esc(d.f)} · ${a + 1}–${b}줄</div>${a > 0 ? `<button class="more" id="gu">${ic("chevron-up")}위로 더 보기</button>` : ""}${lawHtml(d.lines.slice(a, b), qq, a + 1)}${b < d.lines.length ? `<button class="more" id="gd">${ic("chevron-down")}아래로 더 보기</button>` : ""}`; const u = $("#gu"), dn = $("#gd"); if (u) u.onclick = () => openLaw(di, li, before + 150, after); if (dn) dn.onclick = () => { const st = p.scrollTop; openLaw(di, li, before, after + 250); p.scrollTop = st; }; if (before === 30 && after === 100) { const mk = p.querySelector("mark"); p.scrollTop = mk ? mk.offsetTop - p.offsetTop - 80 : 0; } };
    $("#gh").onclick = e => { { const s = e.target.closest("[data-gj],[data-law]"); if (s) $("#gh").dataset.sel = s.dataset.gj !== undefined ? `[data-gj="${s.dataset.gj}"]` : `[data-law="${s.dataset.law}"]`; } const g = e.target.closest("[data-gj]"); if (g) { const d = GJ[+g.dataset.gj], qq = $("#gq").value.trim(); $("#gv").innerHTML = `<div class="dhead"><h2 style="font-size:20px">${esc(d.t.replace(/_/g, "/"))}</h2><span class="code">${esc(d.c)}</span></div>${lawHtml(d.x.split("\n"), qq)}`; const mk = $("#gv mark"); if (mk) $("#gv").scrollTop = mk.offsetTop - $("#gv").offsetTop - 80; return; } const l = e.target.closest("[data-law]"); if (l) { const [a, b] = l.dataset.law.split(":").map(Number); openLaw(a, b); } };
    loadLaw(() => { if (!$("#gdoc")) return; const seen = new Map(); LAWL.forEach(d => { const k = d.k + "|" + d.s; if (!seen.has(k)) seen.set(k, d); }); $("#gdoc").insertAdjacentHTML("beforeend", [...seen].map(([k, d]) => `<option value="${esc(k)}">${esc(d.n)}${d.s === "시행예정" ? " (시행예정)" : ""}</option>`).join("")); draw(); });
    $("#gq").addEventListener("input", deb(() => { const qv = $("#gq").value.trim(); if (route.q !== qv) { route.q = qv; try { history.replaceState(history.state, "", "#" + [route.m, qv, route.sub].map(s => encodeURIComponent(s || "")).join("/").replace(/\/+$/, "")); } catch (e) {} } draw(); }, 300)); $("#gdoc").onchange = draw; draw(); setTimeout(() => $("#gq")?.focus(), 0);
  }
}


const fromHash = () => { const hp = location.hash.slice(1).split("/").map(s => { try { return decodeURIComponent(s); } catch (e) { return s; } }); if (hp[0] && /^[a-z]+$/.test(hp[0])) { try { go(hp[0], hp[1] || "", hp[2] || ""); return true; } catch (e) {} } return false; };
window.addEventListener("hashchange", () => { go.fromHist = true; const st = history.state || {}; go.restoreY = st.y || 0; go.restoreVS = st.vs || null; go.depth = st.d !== undefined ? st.d : Math.max(0, (go.depth || 0) - 1); const cur = "#" + [route.m, route.q, route.sub].map(s => encodeURIComponent(s || "")).join("/").replace(/\/+$/, ""); if (location.hash !== cur) fromHash(); });
if (!fromHash()) go("home");  

(() => {
   
  let lastAct = Date.now(); ["pointerdown", "keydown", "wheel", "touchmove", "hashchange"].forEach(e => window.addEventListener(e, () => { lastAct = Date.now(); }, { passive: true }));
  const nap = async () => { await new Promise(r => setTimeout(r, 0)); while (window.__dxBusy || window.__prBusy || (window.WEBVER && Date.now() - lastAct < 3000)) await new Promise(r => setTimeout(r, 120)); };  
  const warm = async () => {
    try {
      
      await nap(); const pImh = new Promise(r => loadImh(r)); await pImh; await nap();
      const pRest = (async () => { for (const f of [loadDomCo, () => DOMIDX ? 0 : loadDomYears([]), loadDomMk, loadForec]) { await nap(); await f(); } })();
      if (!IMHN) { const N = []; for (let i = 0; i < IMHR.length; i += 4000) { await nap(); if (IMHN) break; for (const r of IMHR.slice(i, i + 4000)) N.push({ a: norm(`${r.itm}|${r.ko}|${r.en}|${r.raw}`), b: norm(`${r.mc}|${r.xc}|${r.mf}|${r.im}`) }); } if (!IMHN && N.length === IMHR.length) IMHN = N; }
      await pRest; if (window.SUPM && SUPM.src === "rdb") { supReset(); SUPWC.clear(); rdbEvid.D = rdbEvid.I = null; }   window.__warmMs = Math.round(performance.now());  
       
      if (window.WEB_LIGHT) return; const allY = (DOMIDX && DOMIDX.years || []).map(x => x[0]).sort((a, b) => b - a);
      for (const c of [allY.slice(0, 2), allY.slice(2, 8), allY.slice(8)]) { if (c.length) { await loadDomYears(c); await nap(); } }
      await nap(); await new Promise(r => loadProd(r)); window.__warm2Ms = Math.round(performance.now());
    } catch (e) {}
  };
  (window.requestIdleCallback ? requestIdleCallback(warm, { timeout: 800 }) : setTimeout(warm, 300));
})();
