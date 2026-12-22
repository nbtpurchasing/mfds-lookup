// 원본 자료(data 가지) 넣고 빼기 — GitHub는 파일 하나가 100MB를 넘으면 받지 않아서 큰 파일은 압축해 둔다
//   node data_io.js unpack <data 폴더> <engine 폴더>   : data 가지 → engine\데이터·원본자료 (압축 풀기)
//   node data_io.js pack   <engine 폴더> <data 폴더>   : engine\데이터·원본자료 → data 가지 (큰 파일 압축)
// 팀 전용 파일(SAP·자재 대응·실행 기록·로그)은 절대 넣지 않는다
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const [, , mode, from, to] = process.argv;
const DIRS = ["데이터", "원본자료"], BIG = 80 * 1048576, SUF = ".gh.gz";
const NEVER = /^(우리자재_SAP\.json|자재원료대응\.json|실행기록\.json|.*\.log|api_keys\.json)$/;
const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
// 화면의 '○○ 기준' 날짜는 파일 시각으로 정해짐 → 받은 시각을 같이 보관해서, 못 받은 날에 오늘 날짜로 보이지 않게
const TF = "_받은시각.json", times = mode === "unpack" && fs.existsSync(path.join(from, TF)) ? JSON.parse(fs.readFileSync(path.join(from, TF), "utf8")) : {};
let n = 0, big = 0;
for (const D of DIRS) for (const p of walk(path.join(from, D))) {
  const rel = path.relative(from, p), base = path.basename(p);
  if (NEVER.test(base)) { if (mode === "pack") continue; }
  let dst = path.join(to, rel), buf = fs.readFileSync(p);
  if (mode === "unpack" && rel.endsWith(SUF)) { dst = dst.slice(0, -SUF.length); buf = zlib.gunzipSync(buf); big++; }
  if (mode === "pack" && buf.length > BIG) { dst += SUF; buf = zlib.gzipSync(buf, { level: 6 }); big++; }
  fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, buf); n++;
  const key = (mode === "pack" ? rel : path.relative(to, dst)).split(path.sep).join("/");
  if (mode === "pack") times[key] = Math.round(fs.statSync(p).mtimeMs); else if (times[key]) fs.utimesSync(dst, new Date(times[key]), new Date(times[key]));
}
if (mode === "pack") fs.writeFileSync(path.join(to, TF), JSON.stringify(times));
console.log(`${mode}: 파일 ${n}개 (큰 파일 압축/풀기 ${big}개)`);
