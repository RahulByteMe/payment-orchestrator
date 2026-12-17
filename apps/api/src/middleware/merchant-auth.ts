import { createHash, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";

export type MerchantRequest = Request & {
  merchant?: { id: string; name: string };
};

export async function requireMerchant(
  req: MerchantRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const header = req.header("authorization");
    const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token) {
      res.status(401).json({ error: "Missing merchant API key" });
      return;
    }

    const hash = createHash("sha256").update(token).digest("hex");
    const merchant = await prisma.merchant.findUnique({
      where: { apiKeyHash: hash },
      select: { id: true, name: true, apiKeyHash: true }
    });

    if (!merchant) {
      res.status(401).json({ error: "Invalid merchant API key" });
      return;
    }

    // Compare equal-length digests in constant time as a defense-in-depth check.
    const supplied = Buffer.from(hash, "hex");
    const stored = Buffer.from(merchant.apiKeyHash, "hex");
    if (supplied.length !== stored.length || !timingSafeEqual(supplied, stored)) {
      res.status(401).json({ error: "Invalid merchant API key" });
      return;
    }

    req.merchant = { id: merchant.id, name: merchant.name };
    next();
  } catch (error) {
    next(error);
  }
}
