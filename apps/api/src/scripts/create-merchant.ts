import { randomBytes, createHash } from "node:crypto";
import { prisma } from "../lib/prisma.js";

const name = process.argv.slice(2).join(" ").trim();
if (!name) {
  console.error('Usage: npm run merchant:create -- "Demo Merchant"');
  process.exit(1);
}

const apiKey = `fp_live_${randomBytes(32).toString("hex")}`;
const apiKeyHash = createHash("sha256").update(apiKey).digest("hex");
const merchant = await prisma.merchant.create({
  data: {
    name,
    apiKeyHash,
    apiKeyPrefix: apiKey.slice(0, 12)
  },
  select: { id: true, name: true, apiKeyPrefix: true }
});

console.log("Merchant created:", merchant);
console.log("Copy this API key now. It is shown only once:");
console.log(apiKey);
await prisma.$disconnect();
