// 나라별 법규 원문 확인: 정부 사이트를 열어 (1) 인용한 문장이 그대로 있는지 (2) 전에 본 것과 달라졌는지 적음
// node law_watch.js check <상태.json> [--texts=폴더] [--only=글자]   /  node law_watch.js build <out> <상태.json>...
const fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto"), { execFileSync } = require("child_process");
const SRC = JSON.parse(fs.readFileSync(path.join(__dirname, "law_sources.json"), "utf8"));
const kst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), read = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return null; } };
const arg = k => (process.argv.find(a => a.startsWith("--" + k + "=")) || "").slice(k.length + 3);
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…" };
const plain = h => h.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<\/(p|div|li|tr|h\d|td|th|section|article|dd|dt)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] || m);
// 비교용: 빈칸·문장부호를 빼고 소문자로 (PDF 는 줄바꿈과 빈칸이 제멋대로라서)
const key = s => String(s).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const hash = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 8);
const has = (k, q) => { let at = 0; for (const p of q.split("…").map(key).filter(Boolean)) { const i = k.indexOf(p, at); if (i < 0) return false; at = i + p.length; } return true; };
// 바뀜 비교용 줄: 35자 넘는 줄만, 날짜·숫자만 다른 것과 조회 수 같은 짧은 줄은 뺌
const lines = t => [...new Set(t.split(/\n/).map(x => x.replace(/\s+/g, " ").trim()).filter(x => key(x).length >= 35))];

// 화면 주소와 자료 주소가 다른 곳: EU 법령은 EU 출판국의 공식 자료 주소로, 호주 법령은 본문이 나뉜 파일을 모두 이어서 읽음
async function open(u) {
  const ce = u.match(/eur-lex\.europa\.eu.*CELEX:([\dA-Z-]+)/); if (ce) return { ...(await open1("https://publications.europa.eu/resource/celex/" + ce[1])), fr: false };
  const r = await open1(u); if (!/^https:\/\/www\.legislation\.gov\.au\/.*\/text$/.test(u)) return r;
  const m = r.raw.match(/https:\/\/www\.legislation\.gov\.au\/[^" ]*epub\/OEBPS\/document_/); if (!m) throw new Error("본문 파일을 못 찾음");
  const o = []; for (let n = 1; n <= 40; n++) { try { o.push((await open1(`${m[0]}${n}/document_${n}.html`)).pages[0]); } catch (e) { if (n > 1 && /404/.test(e.message)) break; throw e; } } return { ...r, pages: [o.join("\n")] };
}
async function open1(u) {
  let err; for (let i = 0; i < 2; i++) { try {
    const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; law-source-check/1.0)", ...(/publications\.europa/.test(u) ? { Accept: "application/xhtml+xml, text/html", "Accept-Language": "eng" } : { "Accept-Language": "en,ko;q=0.8,*;q=0.5" }) }, redirect: "follow", signal: AbortSignal.timeout(60000) });
    const b = Buffer.from(await r.arrayBuffer()); if (r.status !== 200) { err = "응답 " + r.status; if (r.status === 403 || r.status === 404 || r.status === 202) break; continue; }
    const h = r.headers, xfo = h.get("x-frame-options"), csp = h.get("content-security-policy") || "", at = /attachment/i.test(h.get("content-disposition") || "");
    const pdf = b.slice(0, 1024).includes("%PDF"), fr = !xfo && !/frame-ancestors/i.test(csp) && !at && /^https:/.test(r.url);
    let pages, raw = ""; if (pdf) { const f = path.join(os.tmpdir(), "lw" + hash(u) + ".pdf"), o = f + ".txt"; fs.writeFileSync(f, b); try { execFileSync("pdftotext", ["-enc", "UTF-8", f, o], { stdio: "ignore", timeout: 120000 }); pages = fs.readFileSync(o, "utf8").split("\f"); } finally { for (const x of [f, o]) try { fs.unlinkSync(x); } catch (e) {} } }
    else { const cs = ((h.get("content-type") || "").match(/charset=([\w-]+)/i) || b.slice(0, 3000).toString("latin1").match(/charset=["']?([\w-]+)/i) || [, "utf-8"])[1]; let s; try { s = new TextDecoder(cs).decode(b); } catch (e) { s = b.toString("utf8"); } raw = s; pages = [plain(s)]; }
    return { pdf, fr, pages, raw };
  } catch (e) { err = /timeout/i.test(e.name + e.message) ? "시간 초과" : "접속 안 됨"; } } throw new Error(err);
}
async function check(file) {
  const S = read(file) || {}, only = arg("only"), txt = arg("texts"), L = Object.keys(SRC.D).filter(u => !only || u.includes(only)), day = kst();
  if (txt) fs.mkdirSync(txt, { recursive: true });
  const groups = {}; L.forEach(u => (groups[new URL(u).host] = groups[new URL(u).host] || []).push(u)); // 한 사이트에는 한 번에 하나씩
  let ok = 0, bad = 0, chg = 0; const G = Object.values(groups);
  await Promise.all([...Array(10)].map(async () => { for (let g; (g = G.shift());) for (const u of g) {
    const o = S[u] = S[u] || {}; try {
      const r = await open(u), all = r.pages.join("\n"), k = key(all); if (k.length < 200) throw new Error("글자를 읽지 못함");
      if (txt) fs.writeFileSync(path.join(txt, hash(u) + ".txt"), u + "\n" + r.pages.join("\n\f"));
      o.at = day; o.pdf = r.pdf ? 1 : 0; o.fr = r.fr ? 1 : 0; delete o.err; o.q = {};
      SRC.Q.forEach((x, i) => { if (x[2] !== u) return; const id = hash(x[0] + x[1] + x[4]); if (!has(k, x[4])) { o.q[id] = 0; return; } let pg = 1; if (r.pdf) { const f = key(x[4].split("…")[0]); const j = r.pages.findIndex(p => key(p).includes(f)); pg = j < 0 ? 1 : j + 1; } o.q[id] = pg; });
      const ls = lines(all), hs = ls.map(x => hash(key(x))), old = o.ln;
      if (old && old.length) { const A = new Set(old), B = new Set(hs), add = ls.filter((x, i) => !A.has(hs[i])), del = old.filter(x => !B.has(x)).length;
        // 법령·PDF 는 한 줄만 달라도, 안내 페이지는 3줄 넘게 달라질 때 바뀐 것으로 봄
        const lim = r.pdf || SRC.D[u].k === "법" ? 0 : 3; if (add.length + del > lim) { o.chg = day; o.add = add.slice(0, 5).map(x => x.slice(0, 240)); o.n = [add.length, del]; chg++; console.log("바뀜", SRC.D[u].t, add.length, del); } }
      o.ln = hs; ok++;
    } catch (e) { o.err = e.message; o.errAt = day; bad++; console.log("못 엶", e.message, u.slice(0, 110)); }
  } }));
  for (const u of Object.keys(S)) if (!SRC.D[u]) delete S[u];
  fs.writeFileSync(file, JSON.stringify(S)); const miss = []; SRC.Q.forEach(x => { const o = S[x[2]]; if (o && o.q && o.q[hash(x[0] + x[1] + x[4])] === 0) miss.push(x); });
  console.log(`법규 원문 ${L.length}곳: 열림 ${ok}, 못 엶 ${bad}, 바뀜 ${chg}, 인용문 안 맞음 ${miss.length}`); miss.forEach(x => console.log("  인용문 없음:", x[0], x[1], x[4].slice(0, 90)));
}
// 화면 자료: 여러 곳(GitHub·PC)에서 확인한 것 가운데 가장 새것
function build(out, files) {
  const SS = files.map(read).filter(Boolean), D = {}, Q = [];
  for (const u in SRC.D) { const a = SS.map(s => s[u]).filter(Boolean), good = a.filter(o => o.at).sort((x, y) => y.at < x.at ? -1 : 1)[0], c = a.filter(o => o.chg).sort((x, y) => y.chg < x.chg ? -1 : 1)[0];
    const { o, ...src } = SRC.D[u]; D[u] = { ...src, man: (SRC.man || {})[u], at: good ? good.at : "", pdf: good ? good.pdf : /\.pdf/i.test(u) ? 1 : 0, fr: good ? good.fr : 0, ...(c ? { chg: c.chg, add: c.add, n: c.n } : {}) }; }
  SRC.Q.forEach(x => { const id = hash(x[0] + x[1] + x[4]), r = SS.map(s => s[x[2]]).filter(o => o && o.q && id in o.q).sort((a, b) => b.at < a.at ? -1 : 1)[0]; Q.push([x[0], x[1], x[2], x[3], x[4], r ? r.q[id] : (SRC.man || {})[x[2]] ? -2 : -1]); }); // 0=원문에 없음, 1이상=있음(쪽), -1=자동 확인 못 함, -2=사람이 열어 확인
  // 새 법규(law_new.js)와 다시 뽑은 목록(relist.js)의 상태
  const dir = path.dirname(files[0]), NEW = require("./law_new.js").pack(["새법규_gh.json", "새법규_pc.json"].map(f => path.join(dir, f))), RL = {}, x = read(path.join(dir, "뽑은목록.json")) || {}, NM = { jp: "일본", ru: "러시아", id: "인도네시아", vn: "베트남", sg: "싱가포르", my: "말레이시아", th: "태국", thb: "태국", fz: "호주" };
  for (const k in x) { const n = NM[k], o = x[k]; (RL[n] = RL[n] || []).push({ at: o.at || "", err: o.err || "", chg: o.chg || "", add: (o.add || []).length, del: (o.del || []).length }); }
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, "법규근거.js"), "window.LAWS=" + JSON.stringify({ asOf: kst(), rev: SRC.rev, done: SRC.done || [], D, Q, SITE: SRC.SITE, NEW, RL }) + ";\n");
  console.log("법규근거.js", Object.keys(D).length, "문서, 인용", Q.length, "확인됨", Q.filter(x => x[5] > 0).length);
}
const [, , cmd, a, ...rest] = process.argv;
if (cmd === "check") check(a).catch(e => { console.error(e); process.exit(1); }); else if (cmd === "build") build(a, rest); else process.exit(2);
