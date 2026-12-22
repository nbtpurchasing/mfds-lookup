// PC에서 받아 넘긴 국가별 수입허용 자료(law 가지의 PC/)가 보관된 것보다 새것이면 바꿔 넣는다 (GitHub에서 직접 받기가 실패하는 날 대비)
//   node pc_import.js <law 폴더> <data 폴더> <engine 폴더>
const fs = require("fs"), path = require("path");
const [, , law, data, eng] = process.argv, F = "수입허용현황_스냅샷.json";
const src = path.join(law, "PC", F), dst = path.join(eng, "데이터", F), read = p => JSON.parse(fs.readFileSync(p, "utf8"));
if (!fs.existsSync(src)) { console.log("수입허용: PC 자료 없음, 보관된 것 사용"); process.exit(0); }
const at = read(path.join(law, "PC", "받은시각.json")).at, tf = path.join(data, "_받은시각.json");
const have = fs.existsSync(dst) && fs.existsSync(tf) ? read(tf)["데이터/" + F] || 0 : 0;
if (at <= have) { console.log("수입허용: 보관된 것이 더 새것"); process.exit(0); }
const n = read(src).length; if (!(n > 5000)) { console.log(`수입허용: PC 자료가 ${n}건뿐이라 쓰지 않음`); process.exit(0); }
fs.copyFileSync(src, dst); fs.utimesSync(dst, new Date(at), new Date(at));
console.log(`수입허용: PC에서 받은 ${n}건 사용 (${new Date(at + 9 * 3600e3).toISOString().slice(0, 16).replace("T", " ")})`);
