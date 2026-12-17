import { createHash } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { requireMerchant, type MerchantRequest } from "../middleware/merchant-auth.js";
import { MockGateway } from "../gateways/mock.gateway.js";

const router = Router();
const mockGateway = new MockGateway();

const createPaymentSchema = z.object({
  orderRef: z.string().trim().min(1).max(100),
  amount: z.number().int().positive().max(100_000_000),
  currency: z.string().trim().length(3).transform((value) => value.toUpperCase()).default("INR")
});

router.use(requireMerchant);

router.post("/", async (req: MerchantRequest, res, next) => {
  try {
    const parsed = createPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid payment request", details: parsed.error.flatten() });
      return;
    }

    const idempotencyKey = req.header("idempotency-key")?.trim();
    if (!idempotencyKey || idempotencyKey.length > 128) {
      res.status(400).json({ error: "A valid Idempotency-Key header is required" });
      return;
    }

    const merchantId = req.merchant!.id;
    const input = parsed.data;
    const requestFingerprint = createHash("sha256")
      .update(JSON.stringify(input))
      .digest("hex");

    let payment;
    try {
      payment = await prisma.payment.create({
        data: {
          merchantId,
          orderRef: input.orderRef,
          amount: input.amount,
          currency: input.currency,
          idempotencyKey,
          requestFingerprint,
          status: "CREATED"
        }
      });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
        throw error;
      }
      const existing = await prisma.payment.findUnique({
        where: { merchantId_idempotencyKey: { merchantId, idempotencyKey } },
        include: { attempts: true }
      });
      if (!existing) throw error;
      if (existing.requestFingerprint !== requestFingerprint) {
        res.status(409).json({ error: "Idempotency key was already used with a different request" });
        return;
      }
      res.status(200).json(existing);
      return;
    }

    const startedAt = Date.now();
    try {
      const gatewayResult = await mockGateway.createPayment(input);
      const updated = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "PENDING",
          gateway: mockGateway.name,
          gatewayOrderId: gatewayResult.gatewayOrderId,
          attempts: {
            create: {
              gateway: mockGateway.name,
              gatewayOrderId: gatewayResult.gatewayOrderId,
              status: "PENDING",
              latencyMs: Date.now() - startedAt
            }
          }
        },
        include: { attempts: true }
      });
      res.status(201).json({ ...updated, checkoutUrl: gatewayResult.checkoutUrl });
    } catch (error) {
      const code = error instanceof Error ? error.message : "GATEWAY_ERROR";
      const failed = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          attempts: {
            create: {
              gateway: mockGateway.name,
              status: "FAILED",
              errorCode: code,
              latencyMs: Date.now() - startedAt
            }
          }
        },
        include: { attempts: true }
      });
      res.status(502).json({ error: "Payment gateway rejected the request", payment: failed });
    }
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req: MerchantRequest, res, next) => {
  try {
    const payment = await prisma.payment.findFirst({
      where: { id: req.params.id, merchantId: req.merchant!.id },
      include: { attempts: { orderBy: { createdAt: "asc" } } }
    });
    if (!payment) {
      res.status(404).json({ error: "Payment not found" });
      return;
    }
    res.json(payment);
  } catch (error) {
    next(error);
  }
});

export default router;
