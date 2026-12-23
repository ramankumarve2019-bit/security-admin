const fs = require("fs");
const path = require("path");
const dir = path.join(process.cwd(), ".next-dev", "dev", "server");
try { fs.mkdirSync(dir, { recursive: true }); } catch (e) { console.log("mkdir:", e.code); }
let fails = 0;
for (let i = 0; i < 50; i++) {
  const tmp = path.join(dir, `probe.tmp.${Date.now()}.${i}`);
  const dest = path.join(dir, "probe-manifest.js");
  fs.writeFileSync(tmp, "x");
  try { fs.renameSync(tmp, dest); } catch (e) { fails++; console.log("rename fail:", e.code); try { fs.unlinkSync(tmp); } catch {} }
}
console.log("fails:", fails);
try { fs.unlinkSync(path.join(dir, "probe-manifest.js")); } catch {}
