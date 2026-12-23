// 정부 문서(PDF) 안의 원료 표를 다시 뽑음: 일본·러시아·인도네시아·베트남
// node relist.js fetch <해외기준 폴더> [--raw=이미 받은 폴더]   → 뽑은목록.json (건수가 이상하거나 꼭 있어야 할 원료가 없으면 바꾸지 않고 '확인 필요'로 적음)
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync } = require("child_process");
const kst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), rd = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return null; } };
const J = a => a.join(" ").replace(/- (?=[a-z])/g, "-").replace(/\s+/g, " ").trim(), split = t => t.replace(/\r|\f/g, "").split("\n").map(s => s.trim());
async function get(u, pdf) { let e; for (let i = 0; i < 3; i++) try { if (i) await new Promise(r => setTimeout(r, 3000)); const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; law-source-check/1.0)" }, signal: AbortSignal.timeout(120000) }); if (r.status !== 200) throw new Error("응답 " + r.status); const b = Buffer.from(await r.arrayBuffer()); if (!pdf) return b.toString("utf8"); if (!b.slice(0, 1024).includes("%PDF")) throw new Error("PDF가 아님"); return b; } catch (x) { e = x; } throw new Error(/timeout/i.test(e.name + e.message) ? "시간 초과" : /응답|PDF/.test(e.message) ? e.message : "접속 안 됨"); }
function text(b, raw) { const f = path.join(os.tmpdir(), "rl" + process.pid + Math.random().toString(36).slice(2) + ".pdf"); fs.writeFileSync(f, b); try { execFileSync("pdftotext", ["-enc", "UTF-8", ...(raw === "table" ? ["-table"] : raw ? ["-raw"] : []), f, f + ".txt"], { stdio: "ignore", timeout: 180000 }); return fs.readFileSync(f + ".txt", "utf8"); } finally { for (const x of [f, f + ".txt"]) try { fs.unlinkSync(x); } catch (e) {} } }
/* 일본: 별첨1(의약품)·별첨2(비의약품), 각각 1 식물 / 2 동물 / 3 그 밖 */
function jp(t) {
  const L = split(t), at = (re, from) => { const i = L.findIndex((l, k) => k > from && re.test(l)); if (i < 0) throw new Error("일본 표 구획을 못 찾음 " + re); return i; };
  const skip = l => l && !/^(（例）|名　　　称|注[１-９]|　|※|\d{1,3}$)/.test(l), kana = /^[＜＞぀-ヿ一-鿿・ー－･（）()Ａ-Ｚ]+$/, lat = /^[A-Z][a-zë]+(?:-[a-z]+)? (?:(?:x|×|X) ?)?(?:[a-z][a-zë-]{2,}|spp?\.)/;
  const out = { jp: [], jpa: [], jpc: [] }; let p0 = at(/^○\s*専ら医薬品として使用される成分本質/, 0);
  for (const k of ["m", "n"]) {
    if (k === "n") p0 = at(/^○\s*医薬品的効能効果を標ぼうしない限り/, p0);
    const a = at(/^１．\s*植物由来/, p0 - 1), b = at(/^２．\s*動物由来/, a), c = at(/^３．\s*その他/, b), e = at(/^注１）/, c), n1 = at(/^注１）/, a), n2 = at(/^注１）/, b), X = L.slice(a + 1, n1).filter(skip); let cur = null;
    for (let p = 0; p < X.length; p++) { const l = X[p], m = l.match(/^([^\sA-Za-z\/「」、。]+) (.+)$/);
      if (m && kana.test(m[1]) && lat.test(m[2])) { cur = [k, m[1], m[2]]; out.jp.push(cur); }
      else if (lat.test(l) && p > 0 && (cur || p <= 3)) { let nm = [], q = p - 1; while (q >= 0 && nm.length < 3 && kana.test(X[q]) && !/[「」]/.test(X[q])) { nm.unshift(X[q]); q--; if ([...nm[0]].length >= 9) break; }
        if (nm.length && [...nm[0]].length >= 8) { for (const z of nm.slice().reverse()) if (cur) cur[2] = cur[2].endsWith(z) ? cur[2].slice(0, -z.length).trim() : cur[2]; cur = [k, nm.join(""), l]; out.jp.push(cur); } else if (cur) cur[2] += " " + l; }
      else if (cur) cur[2] += " " + l; }
    out.jpa.push([k, L.slice(b + 1, n2).filter(skip)]); out.jpc.push([k, L.slice(c + 1, e).filter(skip)]);
  }
  { const X = out.jpa[0][1], i = X.findIndex(l => /^ロクジョウ/.test(l)); if (i >= 0 && /Cervus/.test(X.slice(i, i + 4).join(" "))) out.jp.push(["m", "ロクジョウ", "Cervus spp. Cervus nippon，Cervus elaphus，Cervus canadensis又はその他同属動物(Cervidae) 雄の幼角"]); }
  out.jp = out.jp.map(x => [x[0], x[1], x[2].replace(/\s+/g, " ").slice(0, 300)]);
  // 성분·동물(식물 아님): 우리가 아는 한글 이름이 표에 있을 때만
  const K = rd(path.join(__dirname, "abroad_seed", "jp_names.json")), jc = [], nf = x => x.normalize("NFKC"), cont = /(ディス|メ|二ナ|モノヌ|ホスホコリ|リン酸|メチオ|ノイ)$/;
  for (const [ko, j] of K) for (const S of [out.jpc, out.jpa]) for (const [k, X] of S) { const i = X.findIndex(l => { const a = nf(l), b = nf(j); if (!a.startsWith(b)) return false; const r = a.slice(b.length); return !r || /^[ <＜(（]/.test(r) || cont.test(j); }); if (i >= 0) jc.push([ko, k, j, X[i].slice(0, 140)]); }
  const up = (t.match(/(20\d\d)[.．](\d{1,2})[.．](\d{1,2})\s*更新/) || []).slice(1); return { jp: out.jp, jc, eff: up.length ? `${up[0]}-${up[1].padStart(2, "0")}-${up[2].padStart(2, "0")}` : "" };
}
/* 러시아: 기술규정 021/2011 부속서 7 */
function ru(t) {
  const R = split(t), i = R.lastIndexOf("Приложение 7"), e = R.findIndex((l, k) => k > i && /^1\.2\. Растения/.test(l)), e3 = R.findIndex((l, k) => k > e && /^1\.3\. Органы/.test(l)); if (i < 0 || e < 0 || e3 < 0) throw new Error("러시아 부속서 7을 못 찾음");
  const sk = l => !/^(\d{3}$|№|п\/п|Русское название|Название растения|Латинское название|растения$|Части$|растений$)/.test(l);
  const seq = L => { const o = []; let n = 1, cur = null; for (const l of L) { const m = l.match(/^(\d{1,3})\.?\s+([А-ЯЁ*].*)$/); if (m && (+m[1] === n || +m[1] === n + 1)) { n = +m[1] + 1; cur = [m[2]]; o.push(cur); } else if (/^\*/.test(l)) cur = []; else if (cur) cur.push(l); } return o.map(J); };
  return { ru: seq(R.slice(i, e).filter(sk)).map(s => ["x", s]).concat(seq(R.slice(e + 2, e3).filter(sk)).map(s => ["s", s])) };
}
/* 인도네시아: 건강보조제 등록 규정 부속서의 금지 식물 */
function idn(t) {
  const I = split(t), i = I.map((l, k) => /^BAHAN YANG DILARANG DIGUNAKAN DALAM SUPLEMEN/.test(l) ? k : -1).filter(k => k >= 0).pop(), h = I.findIndex((l, k) => k > i && /^B\. Hewan/.test(l)); if (i === undefined || h < 0) throw new Error("인도네시아 금지 식물 표를 못 찾음");
  const sk = l => !/^(-\s*\d+\s*-|No\.?|Nama Tumbuhan|\(spesies\)|Nama Umum|Bagian$|yang$|Dilarang|Nama Simplisia|Nama Hewan|jdih|\d{2,3}$)/.test(l), o = []; let n = 1, cur = null;
  for (const l of I.slice(i, h).filter(sk)) { const m = l.match(/^(\d{1,3})\.(?:\s+(.*))?$/); if (m && +m[1] === n) { cur = [m[2] || ""]; o.push(cur); n++; } else if (cur) cur.push(l); } return { id: o.map(J) };
}
/* 베트남: 시행규칙 10/2021 금지 물질 */
function vn(t) {
  const v = []; let n = 1, at = t.indexOf("Tên khoa học"), miss = 0; if (at < 0) throw new Error("베트남 표를 못 찾음");
  while (n <= 200 && miss < 3) { const re = new RegExp("(?:^|\\s)" + n + " ([A-Z0-9][A-Za-z0-9,\\- ]*?)(?= " + (n + 1) + " [A-Z]|\\s*\\n| 5-\\[| \\()", "g"); re.lastIndex = at; const m = re.exec(t); if (!m) { miss++; n++; continue; } miss = 0; v.push(m[1].trim()); at = m.index + m[0].length; n++; }
  const o = v.map(x => x.replace(/ 3-$/, "")); const m = t.slice(t.indexOf("Tên khoa học")).match(/(?:^|\n)(\d+) Aromatase/); if (m && !o.some(x => /^Aromatase/.test(x))) o.splice(+m[1] - 1, 0, "Aromatase inhibitor (aminoglutethimide, formestane, anastrozole, letrozole, vorozole, exemestane)"); return { vn: o };
}
// 1,2,3… 번호를 순서대로 찾아 묶음으로 나눔 (dot: "1." 꼴)
function seq(L, dot) { const o = []; let n = 1, cur = null; for (const l of L) { const m = l.match(dot ? /^(\d{1,3})\.(?:\s+(.*))?$/ : /^(\d{1,3})(?:\s+(.*))?$/); if (m && +m[1] === n && (!dot || !/^\d+(\s|$)/.test(m[2] || ""))) { cur = [m[2] || ""]; o.push(cur); n++; } else if (cur) cur.push(l); } return o; }
const exp = s => { let g = ""; return s.replace(/\b([A-Z][a-z]{3,})\b(?= [a-z])|\b([A-Z])\. ?([a-z-]{3,})/g, (m, full, ab, sp) => { if (full) { g = full; return m; } return g && g[0] === ab ? g + " " + sp : m; }); }; // G. hanburyi → Garcinia hanburyi
/* 싱가포르 금지·제한 원료 지침 부속서 A */
function sg(t) {
  const sgc = c => { if (!c || !/[a-z]/i.test(c)) return c; const o = [], m = c.match(/not provide more than\s*([\d.,]+\s*[a-zA-Zµ]+)/); if (m) o.push("하루 " + m[1].replace(/([\d.,])\s*([a-zA-Zµ])/, "$1 $2") + " 이하"); if (/less than 1% lovastatin/.test(c)) o.push("로바스타틴 1% 미만"); if (/Cautionary Statement/.test(c)) o.push("정해진 경고 문구 표시"); if (!o.length || /Maximum Strength/.test(c) && !/lovastatin/.test(c)) o.push("함량 기준은 원문 확인"); return o.join(" · "); };
  let L = split(t); const i = L.findIndex((l, k) => /^Annex A: List/.test(l) && /^conditions$/.test(L[k + 1])), e = L.findIndex((l, k) => k > i && /^Annex B/.test(l)); if (i < 0) throw new Error("싱가포르 부속서 A를 못 찾음");
  L = L.slice(i + 2, e < 0 ? undefined : e).filter(l => !/^(S\/N Ingredient|Prohibition$|\/$|Restriction$|Conditions for use of|restricted ingredient$|Guidelines on prohibited|HEALTH SCIENCES AUTHORITY)/.test(l));
  const o = seq(L, true).map(a => { const t = J(a), k = t.search(/Prohibited|Restricted/), name = t.slice(0, k).trim(), rest = t.slice(k), x = /^Prohibited (in )?HS/.test(rest), r = /^Restricted use in HS/.test(rest); return [x ? "x" : r ? "r" : "?", name, rest.replace(/^(Prohibited in HS( and TM)?|Restricted use in HS( and TM)?)\s*/, "").replace(/^Restricted use in TM.*$/, "").replace(/^-\s*$/, "").trim()]; });
  if (o.some(r => r[0] === "?")) throw new Error("싱가포르 표에 금지·제한을 못 읽은 줄이 있음, 확인 필요"); return { sg: o.map(r => [r[0], exp(r[1]).replace(/jimsonwe ed/g, "jimsonweed"), r[0] === "x" ? "" : sgc(r[2])]) };
}
/* 말레이시아 DRGD 부록 18 */
function my(t) {
  const L = split(t).filter(l => !/^(Drug Registration Guidance|Appendix 18:|Page \d|NO\. PROHIBITED ACTIVE)/.test(l)); let i = L.findLastIndex(l => /^a\) Prohibited Active Ingredients/.test(l)), e = L.findLastIndex(l => /^b\) Prohibited Combinations/.test(l)); if (i < 0 || e < i) throw new Error("말레이시아 부록 18 표를 못 찾음");
  const x = seq(L.slice(i + 1, e), true).map(J); i = L.findIndex((l, k) => k > e && /^Specific Active Ingredients Not Allowed/.test(l)); e = L.findIndex((l, k) => k > i && /^(b\) Restricted Comb|Combinations|2\. LIST|2\.1)/i.test(l)); const r = seq(L.slice(i, e).filter(l => !/^(Specific Active|Preparation\(s\))/.test(l)), true).map(J);
  return { my: x.map(n => ["x", n === "Bacillus Coagulans" ? n + " (Heyndrickxia coagulans, Weizmannia coagulans)" : n, ""]).concat(r.map(t => ["r", /^Lovastatin/.test(t) ? "Lovastatin (red yeast rice, Monascus)" : t, /^Lovastatin/.test(t) ? "홍국 제품은 로바스타틴 1% 초과, 하루 10 mg 초과 금지" : "원문의 조건 확인"]),
    [["r", "Glucosamine", "건강보조제로는 등록할 수 없고 일반의약품만 돼요"]], ["Aristolochia spp.", "Piper methysticum (kava kava)", "Symphytum spp. (comfrey)", "Hydrastis canadensis (goldenseal)"].map(n => ["x", n, "천연물 제품(Natural product) 금지 식물"])).filter(x => !/^Magnesium Ascorb/.test(x[1])) };
}
/* 태국 고시 424호 금지 식물·동물 */
function thb(t) { let L = split(t); const i = L.findIndex(l => /^List of Plants, Animals/.test(l)); if (i < 0) throw new Error("태국 금지 표를 못 찾음"); L = L.slice(i).filter(l => !/^(-\d+-|No\.|Name of Plant, Animal|Part of Plant or Animal|Scientific Name Common Name)$/.test(l)); return { thb: seq(L, true).map(J).slice(1).map(t => exp(t.replace(/ -\d+- /g, " "))) }; }
/* 태국 식품보충제 원료 안내 목록 */
function th(t) {
  const TH = /[\u0E00-\u0E7F]/, UN = { "มิลลิกรัม": "mg", "กรัม": "g", "ไมโครกรัม": "µg", "หน่วยสากล": "IU" }, fix = s => s.replace(/๎/g, "้").replace(/ํ(?![า])/g, "่").replace(/๑/g, "์"), L = split(t).map(fix).filter(l => !/^- \d+ -$|^ล าดับ ชื่อ|^กรรมวิธีการผลิต\/$|^สารละลายที่ใช้ใน$|^กระบวนการสกัด$|^เงื่อนไข$/.test(l));
  return { th: seq(L, false).map(J).map(t => { const k = t.search(TH), lat = k > 0 ? t.slice(0, k).trim() : "", rest = t.slice(Math.max(k, 0)), m = rest.match(/[A-Za-z(][A-Za-z0-9 .,'’\-–/()βαγω&;+×:]*/g) || [], en = (m.find(x => /[A-Za-z]{3}/.test(x)) || "").replace(/\s*-\s*(\d\.)?\s*$/, "").replace(/\s+\d\.?$/, "").replace(/[ /(\-]+$/, "").trim(), lim = [];
    for (const x of rest.matchAll(/ปริมาณ((?:(?!ปริมาณ).){0,160}?)ไม่เกิน\s*([\d.,]+)\s*(มิลลิกรัม|ไมโครกรัม|กรัม|หน่วยสากล)\s*ต่อวัน/g)) { const s = x[1], b = (s.match(/\(([A-Za-z][^)]*)\)/) || [])[1]; lim.push((/สารสกัด/.test(s) ? "추출물" : /บดผง/.test(s) ? "분말" : /ใยอาหาร/.test(s) ? "식이섬유" : b || (lat ? "정해진 성분" : "이 원료")) + " 하루 " + x[2] + " " + UN[x[3]] + " 이하"); }
    return [lat, en, [...new Set(lim)].join(" · "), /ห้าม|คำเตือน|ค าเตือน/.test(rest) ? 1 : 0]; }) };
}
/* 호주·뉴질랜드 FSANZ 새 원료 문의 판단 기록: [이름, n 신소재로 봄 / o 신소재 아님으로 봄 / c 원문 확인, 이유] */
function fz(t) {
  const out = [], top = L => { const f = {}; L.forEach(x => f[x] = (f[x] || 0) + 1); return +Object.entries(f).sort((a, b) => b[1] - a[1])[0][0]; }; let cur = null, cb = 0, cj = 0;
  for (const pg of t.split("\f")) { const L = pg.replace(/\r/g, "").split("\n"), b = L.map(l => l.indexOf("•")).filter(x => x > 5); if (b.length) cb = top(b);
    const h = L.find(l => /Outcome View/.test(l) && /Justification/.test(l)); if (h) cj = h.indexOf("Justification");
    const js = L.map(l => { const i = l.indexOf("•"); if (i < 5) return 0; const m = l.slice(i).match(/food\s{2,}(\S)/); return m ? i + m.index + m[0].length - 1 : 0; }).filter(Boolean); if (js.length) cj = top(js);
    for (const l of L) { if (!l.trim() || /^\s*(Record of views formed|December \d{4}|[A-Z][a-z]+ 20\d\d\s+\d|Food Standards Australia|Food or food|ingredient\s*$|\d{1,3}\s*$)|Outcome View/.test(l)) continue;
      const i = l.indexOf("•"), n = l.slice(0, i > 5 ? i : cb).trim(), v = (i > 5 ? l.slice(i + 1, Math.max(cj, i + 2)) : l.slice(cb, cj)).replace(/\s+/g, " ").trim(), j = l.slice(cj).trim();
      if (i > 5 && /^(non-?\s?)?traditional/i.test(v)) { cur = { n: [], o: [], j: [] }; out.push(cur); } if (!cur) continue; if (n) cur.n.push(n); if (v) cur.o.push(v); if (j) cur.j.push(j); } }
  const all = (t.match(/•\s*(non-?\s*)?traditional/gi) || []).length; if (out.length !== all) throw new Error(`호주 기록의 줄 수가 안 맞음 ${out.length}/${all}`);
  return { fz: out.map(r => { const n = r.n.join(" ").replace(/\s+/g, " ").replace(/\) [A-Z][a-z]+ \([^)]*\) – see ‘[^’]*’$/, ")").replace(/\s+See ‘Justification.*$| Plant colloidal minerals \(see .*$|\s*\d{1,2} Refer to information.*?(?=$| \(20)/g, "").replace(/ (20[012]\d)(?= \(20)/, "").replace(/^(.{4,}?)\s+(20[012]\d)(?:\D.*)?$/, "$1 ($2)"), o = r.o.join(" "), one = (r.o.join("|").match(/(^|\|)\s*(not )?novel/gi) || []).length === 1 && !/regulate as|no view/i.test(o); return [n, !one ? "c" : /not novel/i.test(o) ? "o" : "n", r.j.join(" ").replace(/\s+/g, " ").slice(0, 260)]; }) };
}
const A = "abroad_seed/more.json";
// 태국 안내 목록: 식품보충제 법규 페이지에서 같은 이름의 가장 새 파일(번호가 큰 것)
const thUrl = async () => { const P = "https://food.fda.moph.go.th/food-law/f2-food-supplement", h = await get(P), m = [...new Set([...h.matchAll(/href="([^"]*media\.php\?id=(\d+)&(?:amp;)?name=Advice_positiveList[^"]*)"/g)].map(x => x[2] + " " + new URL(x[1].replace(/&amp;/g, "&"), P).href))].sort((a, b) => BigInt(b.split(" ")[0]) > BigInt(a.split(" ")[0]) ? 1 : -1).map(x => x.slice(x.indexOf(" ") + 1)); return [...m, "https://food.fda.moph.go.th/media.php?id=509717771454652416&name=Advice_positiveList.pdf"]; };
const SRC = {
  jp: { n: "일본", raw: 1, f: jp, keys: ["jp", "jc"], must: o => ["Panax ginseng", "Aloe ferox", "Curcuma longa", "Ginkgo", "Camellia sinensis"].every(z => o.jp.some(x => x[2].includes(z))) && o.jc.some(x => x[0] === "녹용" && x[1] === "m"),
    async url(news) { const c = news.filter(x => /食薬区分における成分本質/.test(x.t) && /\.pdf$/i.test(x.u)).map(x => x.u.replace(/^http:/, "https:")); return [...new Set([...c, "https://www.mhlw.go.jp/hourei/doc/tsuchi/T260807I0020.pdf"])].sort((a, b) => a.split("/").pop() < b.split("/").pop() ? 1 : -1); } },
  ru: { n: "러시아", raw: 1, f: ru, keys: ["ru"], must: o => ["Ephedra", "Aristolochia", "Atropa"].every(z => o.ru.some(x => x[1].includes(z))),
    async url() { const P = "https://eec.eaeunion.org/comission/department/deptexreg/tr/PischevayaProd.php", h = await get(P), m = [...h.matchAll(/<a\b[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/gi)].find(x => /Технический регламент.*021\/2011/.test(x[2].replace(/<[^>]+>|&nbsp;/g, " ").replace(/\s+/g, " "))); if (!m) throw new Error("러시아 문서 주소를 못 찾음"); return [new URL(m[1], P).href]; } },
  id: { n: "인도네시아", raw: 1, f: idn, keys: ["id"], must: o => ["Aconitum", "Ephedra", "Aristolochia"].every(z => o.id.some(x => x.includes(z))),
    async url(news) { const c = news.filter(x => /Registrasi Suplemen Kesehatan/i.test(x.t) && /\/regulasi\/perbpom/.test(x.u)).map(x => [+(x.u.match(/tahun-(\d{4})/) || [0, 0])[1], +(x.u.match(/no-?(\d+)/) || [0, 0])[1], x.u]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(x => x[2]); return [...new Set([...c, "https://standar-otskk.pom.go.id/regulasi/perbpom-no-19-tahun-2026"])].slice(0, 2); } },
  sg: { n: "싱가포르", raw: 1, f: sg, keys: ["sg"], must: o => ["Aconitum", "Ephedra"].every(z => o.sg.some(x => x[1].includes(z))), async url() { return ["https://file.go.gov.sg/hsa-chp-prohibited-restricted-ing-guidelines.pdf"]; } },
  my: { n: "말레이시아", raw: 1, f: my, keys: ["my"], must: o => o.my.some(x => /Lovastatin/.test(x[1])) && o.my.some(x => /DMAA/.test(x[1])), async url() { return ["https://www.npra.gov.my/easyarticles/images/users/1153/drgd_appendices/APPENDIX-18-List-of-Permitted-Prohibited-and-Restricted-Substances.pdf"]; } },
  thb: { n: "태국 금지", raw: 1, f: thb, keys: ["thb"], must: o => ["Abrus precatorius", "Aconitum"].every(z => o.thb.some(x => x.includes(z))), async url() { return ["https://exfood.fda.moph.go.th/law/data/announ_moph/P424_E.pdf"]; } },
  th: { n: "태국 안내", raw: 1, f: th, keys: ["th"], must: o => ["Curcuma", "Camellia sinensis", "Garcinia"].every(z => o.th.some(x => x[0].includes(z))), url: thUrl },
  fz: { n: "호주·뉴질랜드 판단 기록", raw: "table", f: fz, keys: ["fz"], must: o => o.fz.length > 300 && ["Withania somnifera", "Garcinia mangostana", "Theanine"].every(z => o.fz.some(x => x[0].includes(z))),
    async url() { const P = "https://www.foodstandards.gov.au/business/novel/novelrecs", h = await get(P), m = [...h.matchAll(/href="([^"]+\.pdf[^"]*)"/g)].map(x => new URL(x[1], P).href).find(u => /Record/i.test(u)); if (!m) throw new Error("호주 기록 주소를 못 찾음"); return [m]; } },
  vn: { n: "베트남", f: vn, keys: ["vn"], must: o => ["sibutramin", "sildenafil"].every(z => o.vn.some(x => x.toLowerCase().includes(z))),
    async url() { return ["https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2021/6/34025/36302-1-2021677-67810-2021-tt-byt.pdf"]; } },
};
async function main(dir) {
  const F = path.join(dir, "뽑은목록.json"), old = rd(F) || {}, seed = { ...rd(path.join(__dirname, "abroad_seed", "asia.json")), ...rd(path.join(__dirname, A)) }, news = []; for (const f of ["새법규_gh.json", "새법규_pc.json"]) { const s = rd(path.join(dir, f)); if (s) news.push(...Object.values(s.it)); }
  let bad = 0; const only = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
  await Promise.all(Object.keys(SRC).filter(k => !only || k === only).map(async k => { const s = SRC[k], o = old[k] || {}; try {
    let v, u, err; for (u of await s.url(news)) try { v = s.f(text(await get(u, 1), s.raw)); if (!s.must(v)) throw new Error("꼭 있어야 할 원료가 표에 없음"); break; } catch (e) { err = e; v = null; } if (!v) throw err;
    const was = o.v || seed; for (const c of s.keys) { const a = (was[c] || []).length, b = v[c].length; if (a && (b < a * 0.9 || b > a * 1.3)) throw new Error(`건수가 이상함 (${a} → ${b}), 확인 필요`); }
    const sig = JSON.stringify(s.keys.map(c => was[c])), now = JSON.stringify(s.keys.map(c => v[c])); if (sig !== now) { o.chg = kst(); const W = new Set((was[s.keys[0]] || []).map(x => JSON.stringify(x))), N = new Set(v[s.keys[0]].map(x => JSON.stringify(x))); o.add = [...N].filter(x => !W.has(x)).slice(0, 20); o.del = [...W].filter(x => !N.has(x)).slice(0, 20); console.log(s.n, "목록이 달라짐: 더해짐", [...N].filter(x => !W.has(x)).length, "빠짐", [...W].filter(x => !N.has(x)).length, o.add.slice(0, 3).join(" ").slice(0, 200)); }
    old[k] = { ...o, at: kst(), u, v }; delete old[k].err; console.log(`${s.n} 목록: ${s.keys.map(c => v[c].length).join(" · ")}건`);
  } catch (e) { bad++; old[k] = { ...o, err: e.message, errAt: kst() }; console.log(`${s.n} 목록 못 바꿈, 전에 것 유지: ${e.message}`); } }));
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(F, JSON.stringify(old)); process.exitCode = bad ? 1 : 0;
}
module.exports = { jp, ru, idn, vn, SRC };
if (require.main === module) { if (process.argv[2] === "fetch") main(process.argv[3]).catch(e => { console.error(e); process.exit(1); }); else process.exit(2); }
