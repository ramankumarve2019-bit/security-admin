import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const env = readFileSync(".env", "utf8");
const secret = env.split(/\r?\n/).find((line) => line.startsWith("BETTER_AUTH_SECRET="))?.split("=").slice(1).join("=").trim();
const token = process.argv[2];
const b64url = createHmac("sha256", secret).update(token).digest("base64url");
console.log(`${token}.${b64url}`);
