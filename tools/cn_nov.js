// 중국 신식품원료(공식 조회 시스템에서 받은 것)를 화면용 줄로 바꿈
// 줄: ["n", 중국어 이름, 학명[], 한글[], 영문[], "공고 · 하루 섭취량 · 못 먹는 사람", 공고 주소, 부위·형태 한정(0 전체, 1 씨·잎·추출물처럼 일부 형태만, 2 균주 확인, 3 늘 일부 형태만)]
const base = s => s.replace(/[（(].*$/, "").replace(/\s/g, "");
const PART = /[油叶花籽]|多酚|花色苷|培养物|原球茎|种仁|极性脂质|菌丝体|蛋白$|凝胶|桃胶/, BACT = /bacill|bifidob|coccus|leuconostoc|lactis|staphyl|propionib/i;
const ONLY = b => { for (const [k, v] of [[/多酚$/, "폴리페놀만"], [/花色苷$/, "안토시아닌만"], [/籽油$/, "씨 기름만"], [/油$/, "기름만"], [/叶$/, "잎만"], [/花粉$/, "꽃가루만"], [/花$/, "꽃만"], [/籽$|种仁$/, "씨만"], [/凝胶$/, "겔만"], [/培养物$/, "배양물만"]]) if (k.test(b)) return v; return ""; };
const who = s => { if (!s) return ""; const o = []; for (const [k, v] of [["婴幼儿", "영유아"], ["儿童", "어린이"], ["孕", "임신부"], ["哺乳", "수유부"], ["孕产妇", "수유부"], ["真菌过敏|食用菌过敏", "버섯 알레르기"], ["花粉过敏", "꽃가루 알레르기"], ["海鲜过敏", "해산물 알레르기"], ["乳制品过敏", "우유 알레르기"], ["过敏体质", "알레르기 체질"]]) if (new RegExp(k).test(s) && !o.includes(v)) o.push(v); return o.length ? o.join("·") + " 제외" : ""; };
const dose = s => { if (!s) return ""; const m = [...s.replace(/（[^（）]*(?:（[^（）]*）[^（）]*)*）|\([^()]*\)/g, "").matchAll(/(鲜品|干品)?\s*[≤<＜]\s*([\d.]+)\s*(毫克|克|毫升)\/天/g)]; if (!m.length) return "하루 섭취량은 원문 확인"; const u = { 毫克: "mg", 克: "g", 毫升: "mL" }; return "하루 " + [...new Set(m.map(x => (x[1] === "鲜品" ? "생것 " : x[1] ? "말린 것 " : "") + x[2] + u[x[3]]))].slice(0, 2).join(", ") + " 이하"; };
const latin = s => { const t = s.replace(/（/g, "(").replace(/）/g, ")"), o = []; for (const m of t.matchAll(/([A-Z][a-z]{3,})[ .]+([A-Za-z][a-z]{3,})(?: ?subsp\. ?([A-Za-z]+))?/g)) { if (/^(Leaf|Seed|Vera Gel)$/.test(m[2])) continue; const b = m[1] + " " + m[2].toLowerCase(); o.push(b); if (m[3]) o.push(b + " subsp. " + m[3].toLowerCase()); } return [...new Set(o)]; };
const eng = s => { const t = s.replace(/（/g, "(").replace(/）/g, ")").toLowerCase().trim(); if (!t) return []; const n = t.replace(/\([^()]*\)/g, " ").replace(/\s+/g, " ").trim(); return [...new Set([n, ...n.split("/").map(x => x.trim()), ...[...t.matchAll(/\(([a-z]{3,6})\)/g)].map(m => m[1])])].filter(x => x.length > 2 && !/^\d/.test(x)); };
const OLD = [["番茄籽油","2014년 제20호"],["阿拉伯半乳聚糖","2014년 제20호"]], OLDU = "https://www.nhc.gov.cn/sps/c100088/202305/a7c8df3563e442e0a5c86c43b882be7b/files/1734002782910_52858.pdf"; // 2023년 정부 목록에만 있는 것
module.exports = (nov, map) => {
  const G = new Map(), num = s => { const m = String(s).match(/(\d{4})년 제(\d+)호/); return m ? +m[1] * 1000 + +m[2] : 0; };
  for (const r of nov) { const k = base(r[1]) + (BACT.test(r[2] || "") ? "|" + (latin(r[2])[0] || "") : ""); if (!G.has(k)) G.set(k, []); G.get(k).push(r); }
  const R = [];
  for (const L of G.values()) {
    L.sort((a, b) => num(b[0]) - num(a[0])); const r = L[0], old = r.length < 4, b = base(r[1]), m = map.find(x => base(x.cn) === b) || map.find(x => x.lat && x.auto && latin(r[2] || "").includes(x.lat[0])) || {}, L2 = old ? [] : L.flatMap(x => latin(x[2])), E = old ? [] : L.flatMap(x => eng(x[3])), bact = BACT.test(L.map(x => x[2]).join(" "));
    const pv = bact ? 2 : m.p !== undefined ? m.p : PART.test(b) ? 1 : 0, note = [r[0], pv === 1 || pv === 3 ? ONLY(b) : "", dose(r[4]), who(r[5]), bact ? "균주가 정해진 공고일 수 있어 원문 확인" : "", L.length > 1 ? "다른 공고도 있음: " + [...new Set(L.slice(1).map(x => x[0]))].filter(x => x !== r[0]).join(", ") : ""].filter(x => x && !/: $/.test(x)).join(" · ");
    R.push(["n", r[1], [...new Set([...(m.lat || []), ...L2])], m.ko || [], [...new Set([...(m.en || []), ...E])], note, r[6] || "", pv]);
  }
  for (const [cn, g] of OLD) { if (G.has(base(cn))) continue; const m = map.find(x => base(x.cn) === base(cn)); if (m) R.push(["n", m.cn, m.lat, m.ko, m.en, g + " · 2023년 정부 목록에는 있지만 지금 조회 시스템에서는 안 나와 원문 확인", OLDU, 3]); }
  return R;
};
