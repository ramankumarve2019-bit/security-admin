const fs = require("fs");
const path = require("path");
const dir = path.join(process.cwd(), ".next-dev", "dev", "server");
const targets = ["server-reference-manifest.js", "middleware-build-manifest.js", "middleware-react-loadable-manifest.js"];
for (const t of targets) {
  const dest = path.join(dir, t);
  if (!fs.existsSync(dest)) { console.log(t, ": missing"); continue; }
  const tmp = path.join(dir, `probe.${t}.tmp`);
  fs.writeFileSync(tmp, fs.readFileSync(dest));
  try { fs.renameSync(tmp, dest); console.log(t, ": rename OK"); }
  catch (e) { console.log(t, ": rename FAILED", e.code); try { fs.unlinkSync(tmp); } catch {} }
}
