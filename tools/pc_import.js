// PC에서 받아 넘긴 국가별 수입허용 자료(law 가지의 PC/)가 보관된 것보다 새것이면 바꿔 넣는다 (GitHub에서 직접 받기가 실패하는 날 대비)
//   node pc_import.js <law 폴더> <data 폴더> <engine 폴더>
const fs = require("fs"), path = require("path");
const [, , law, data, eng] = process.argv, F = "수입허용현황_스냅샷.json";
{ // 중국 원료 기준(해외기준/cn.json): 더 새것이면 바꿔 넣음
  const s = path.join(law, "PC", "해외기준_cn.json"), d = path.join(eng, "데이터", "해외기준", "cn.json");
  if (fs.existsSync(s)) { const v = JSON.parse(fs.readFileSync(s, "utf8")), o = fs.existsSync(d) ? JSON.parse(fs.readFileSync(d, "utf8")) : { at: "" };
    if (v.at > o.at && v.add.length > 250 && v.foodmed.length > 80) { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); console.log("중국 기준: PC에서 받은 " + v.at + " 자료 사용"); } else console.log("중국 기준: 보관된 것 사용"); }
}
for (const f of ["법규_pc.json", "새법규_pc.json", "해외기준_ca.json"]) { // 나라별 법규 원문·새 법규: PC에서 확인한 기록(GitHub에서 안 열리는 곳이 있어 둘을 합쳐 씀)
  const s = path.join(law, "PC", f), d = path.join(eng, "데이터", "해외기준", f);
  if (fs.existsSync(s)) { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); console.log(f + ": PC 확인 기록 사용"); }
}
{ // 수입신고 최근 14일: PC에서 받은 날짜별 자료. import_months.js seed 가 더 새것만 넣음
  const s = path.join(law, "PC", "수입신고_일별"), d = path.join(eng, "데이터", "수입신고_월별", "_pc");
  if (fs.existsSync(s)) { fs.mkdirSync(d, { recursive: true }); const L = fs.readdirSync(s); for (const f of L) fs.copyFileSync(path.join(s, f), path.join(d, f)); console.log("수입신고: PC가 받은 " + L.length + "일 자료 준비"); }
}
const src = path.join(law, "PC", F), dst = path.join(eng, "데이터", F), read = p => JSON.parse(fs.readFileSync(p, "utf8"));
if (!fs.existsSync(src)) { console.log("수입허용: PC 자료 없음, 보관된 것 사용"); process.exit(0); }
const at = read(path.join(law, "PC", "받은시각.json")).at, tf = path.join(data, "_받은시각.json");
const have = fs.existsSync(dst) && fs.existsSync(tf) ? read(tf)["데이터/" + F] || 0 : 0;
if (at <= have) { console.log("수입허용: 보관된 것이 더 새것"); process.exit(0); }
const n = read(src).length; if (!(n > 5000)) { console.log(`수입허용: PC 자료가 ${n}건뿐이라 쓰지 않음`); process.exit(0); }
fs.copyFileSync(src, dst); fs.utimesSync(dst, new Date(at), new Date(at));
console.log(`수입허용: PC에서 받은 ${n}건 사용 (${new Date(at + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ")})`);
