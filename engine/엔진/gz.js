const fs = require("fs"), zlib = require("zlib");
const exists = p => fs.existsSync(p + ".gz") || fs.existsSync(p);
const real = p => fs.existsSync(p + ".gz") ? p + ".gz" : p;
const read = p => fs.existsSync(p + ".gz") ? zlib.gunzipSync(fs.readFileSync(p + ".gz")).toString("utf8") : fs.readFileSync(p, "utf8");

function write(p, data, mtime) {
  const tmp = p + ".gz.tmp";
  fs.writeFileSync(tmp, zlib.gzipSync(typeof data === "string" ? Buffer.from(data, "utf8") : data, { level: 6 }));
  fs.renameSync(tmp, p + ".gz");
  if (mtime) fs.utimesSync(p + ".gz", mtime, mtime);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

function pack(p) { if (!fs.existsSync(p)) return false; const m = fs.statSync(p).mtime; write(p, fs.readFileSync(p), m); return true; }
module.exports = { exists, real, read, write, pack };
