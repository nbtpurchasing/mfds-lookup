// 화면 묶음(app\) + 공공 자료(검색데이터) → 웹사이트 폴더
// 실행: node make_site.js --app=<app 폴더> --data=<검색데이터 폴더> --out=<사이트 폴더> [--ournames=<파일>]
//   GitHub에서는 매일 이 파일로 사이트를 만든다. PC(make_web.js)도 같은 파일을 쓴다.
// 원칙: 허용 목록에 있는 파일만 넣는다 · 수입.js의 우리 자재 연결은 뺀다 · 마지막에 내부 정보 단어로 다시 훑는다
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const sha = b => crypto.createHash("sha1").update(b).digest("hex").slice(0, 12);
// 한 번 받은 자료는 브라우저에 두고 바로 씀. 주소의 v= 가 파일 내용의 지문이라, 내용이 바뀐 파일만 새로 받음.
// 받은 내용의 지문이 주소와 다르면(배포가 퍼지는 중) 저장하지 않음 → 옛 자료가 남지 않게
const SW = `const C = "db1";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), v = u.searchParams.get("v");
  if (e.request.method !== "GET" || u.origin !== location.origin || !/^[0-9a-f]{12}$/.test(v || "")) return;
  e.respondWith((async () => {
    let c = null; try { c = await caches.open(C); const hit = await c.match(e.request.url); if (hit) return hit; } catch (_) {}
    const r = await fetch(e.request.url);
    if (c && r.ok) { const k = r.clone(); e.waitUntil((async () => { try { const b = await k.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest("SHA-1", b))].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 12); if (h !== v) return; for (const q of await c.keys()) if (new URL(q.url).pathname === u.pathname) await c.delete(q); await c.put(e.request.url, new Response(b, { headers: { "Content-Type": k.headers.get("Content-Type") || "text/javascript; charset=utf-8" } })); } catch (_) {} })()); }
    return r;
  })());
});
`;

const ALLOW = /^(정보|원료|공전|농약|개별인정|첨가물|동물약|수입|최신|안전|동명업체|고시|국내식품_\d{4}|국내식품_목록|국내식품_원료제품|국내식품원재료_\d{4}|국내업체|해외회수|수입신고_\d{6}|수입신고_목록|해외|법규근거|수입이력|제품규격|제품사례|제품사례_\d+|제품상세_\d+)\.js$/;
const TEAM_ONLY = new Set(["우리자재.js", "자재원료대응.js", "거래업체.js", "거래업체_별칭.js", "원료DB.js"]);
const ATTR = "자료 출처: 식품의약품안전처(식품안전나라 Open API), 공공데이터포털(data.go.kr), 법제처 국가법령정보센터 — 매일 자동으로 받아 정리한 공공 데이터예요. 이 기관들의 공식 사이트가 아니에요. 최종 판단 전에 원문을 확인해 주세요.";
const BAD_CODE = /엔비티|이윤진|박찬호|윤가람|장도금|이지연|김진주|박범|김지연|172\d{6}|ZN[A-Z]{2}R\d{3,}|원료구매팀|글로벌소싱|외자\(|OneDrive|팀 공용|[Aa]pi[_-]?[Kk]ey|serviceKey|\b[A-Z]:[\\/](?!\/)/;
const BAD_DATA = /OneDrive|팀 공용|_자동화 엔진|serviceKey=|api[_-]?key|D:[\\/]원료|SAP [0-9]{4}-|자재마스터/i;

function makeSite({ app, data, out, ourNames = [], ourHint = null, ver }) {
  const fail = m => { throw new Error(m); };
  let changed = 0;
  const put = (p, d) => { const buf = Buffer.isBuffer(d) ? d : Buffer.from(d, "utf8");
    if (fs.existsSync(p) && fs.readFileSync(p).equals(buf)) return; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p + ".tmp", buf); for (let k = 0; ; k++) try { fs.renameSync(p + ".tmp", p); break; } catch (e) { if (k >= 10) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300); } /* 백신·동기화가 잠깐 잡고 있으면 다시 */ changed++; };
  const shell = JSON.parse(fs.readFileSync(path.join(app, "shell.json"), "utf8"));
  const DOUT = path.join(out, "자료", "검색데이터");
  const pub = [], skipped = [], HV = {}; let impOurs = null;
  for (const f of fs.readdirSync(data).sort()) {
    if (!f.endsWith(".js")) continue;
    if (!ALLOW.test(f)) { skipped.push(f + (TEAM_ONLY.has(f) ? " (팀 전용)" : " (허용 목록에 없음)")); continue; }
    let buf = fs.readFileSync(path.join(data, f));
    if (f === "수입.js") {
      const w = {}; new Function("window", buf.toString("utf8"))(w); const I = w.IMP;
      const hits = [], seen = new Map();
      for (const r of I.rows) { const k = r.slice(0, 6).join("|"); if (seen.has(k) && JSON.stringify(seen.get(k)) !== JSON.stringify(r[6])) fail("수입.js 같은 품목 줄이 다른 우리 자재를 가짐: " + k); seen.set(k, r[6]); if (r[6] && r[6].length) hits.push([k, r[6]]); }
      impOurs = { ours: I.ours, oursAsOf: I.oursAsOf, mats: I.mats, hits };
      I.ours = 0; I.oursAsOf = ""; I.mats = []; for (const r of I.rows) r[6] = [];
      buf = Buffer.from(`window.IMP=JSON.parse(${JSON.stringify(JSON.stringify(I))});\n`, "utf8");
    }
    put(path.join(DOUT, f), buf); pub.push(f); HV[f] = sha(buf);
  }
  for (const need of ["정보.js", "원료.js", "공전.js", "국내식품_목록.js", "수입.js"]) if (!pub.includes(need)) fail("꼭 있어야 할 자료가 없음: " + need);
  let del = 0; if (fs.existsSync(DOUT)) for (const f of fs.readdirSync(DOUT)) if (!pub.includes(f)) { fs.unlinkSync(path.join(DOUT, f)); del++; }
  const PUB_STATIC = shell.static.filter(f => pub.includes(f));
  const VER = ver || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace(/\D/g, "");
  put(path.join(out, "app.css"), fs.readFileSync(path.join(app, "app.css")));
  put(path.join(out, "app.js"), fs.readFileSync(path.join(app, "app.js")));
  const hA = sha(fs.readFileSync(path.join(app, "app.js"))), hC = sha(fs.readFileSync(path.join(app, "app.css")));
  put(path.join(out, "version.js"), `window.WEBVER="${VER}";window.WEBH=${JSON.stringify({ ...HV, "app.js": hA, "app.css": hC })};\n`);
  put(path.join(out, "sw.js"), SW);
  put(path.join(out, "index.html"), `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>원료 통합조회</title>
${shell.head}
<link rel="stylesheet" href="app.css?v=${hC}">
</head>
<body class="web">
${shell.body}
<div class="webfoot">${ATTR}</div>
<script>window.WEBVER="${VER}"; window.WEB_LIGHT=true; window.WEBH=${JSON.stringify(HV)}; if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});</script>
${PUB_STATIC.map(f => `<script src="자료/검색데이터/${f}?v=${HV[f]}"></script>`).join("\n")}
<script src="app.js?v=${hA}"></script>
</body>
</html>
`);
  put(path.join(out, ".nojekyll"), "");
  const report = [];
  for (const f of [...fs.readdirSync(out).filter(x => /\.(html|js|css)$/.test(x)), ...pub.map(x => "자료/검색데이터/" + x)]) {
    const t = fs.readFileSync(path.join(out, f), "utf8"), code = !f.includes("/");
    const m = t.match(code ? BAD_CODE : BAD_DATA);
    const hitName = (!ourHint || ourHint.test(t)) && ourNames.find(n => t.includes(n));
    report.push({ f, size: Buffer.byteLength(t), gz: zlib.gzipSync(t, { level: 6 }).length, bad: m ? m[0] + " … " + t.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, " ") : null, ourName: hitName || null });
  }
  const bad = report.filter(r => r.bad || r.ourName);
  return { VER, pub, PUB_STATIC, skipped, impOurs, report, bad, changed, del };
}
module.exports = { makeSite, ATTR };

if (require.main === module) {
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || "").split("=").slice(1).join("=");
  const ourNames = arg("ournames") && fs.existsSync(arg("ournames")) ? JSON.parse(fs.readFileSync(arg("ournames"), "utf8")) : [];
  try {
    const r = makeSite({ app: arg("app"), data: arg("data"), out: arg("out"), ourNames });
    const tot = r.report.reduce((s, x) => s + x.size, 0), gz = r.report.reduce((s, x) => s + x.gz, 0);
    console.log(`사이트: 파일 ${r.report.length}개 · ${(tot / 1048576).toFixed(1)}MB (압축 약 ${(gz / 1048576).toFixed(1)}MB) · 바뀐 파일 ${r.changed}개 · 버전 ${r.VER}`);
    console.log(`넣지 않은 파일: ${r.skipped.join(", ") || "없음"}`);
    if (r.bad.length) { console.error("내부 정보 의심:\n" + r.bad.map(x => `  ${x.f}: ${x.bad || ""} ${x.ourName || ""}`).join("\n")); process.exit(2); }
    console.log("내부 정보 검사: 통과");
  } catch (e) { console.error("실패: " + e.message); process.exit(1); }
}
