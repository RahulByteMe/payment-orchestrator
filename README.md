# FailoverPay

A student-built payment orchestration MVP: one merchant API, a common gateway adapter interface, idempotent payment creation, verified webhooks, and safe failover.

> **Status:** MVP in development. Sandbox/demo use only; not a production payment processor or licensed payment aggregator.

## MVP features
- Merchant API-key authentication; store only API-key hashes.
- Unified payment create/status API with merchant-scoped idempotency.
- Razorpay test adapter + deterministic mock adapter.
- Raw-body webhook signature verification and duplicate-event protection.
- Payment state machine, attempt history, and safe failover.
- Minimal React + Tailwind transaction dashboard.

## Deliberately deferred
Cashfree, Redis/BullMQ, Kafka, microservices, circuit breaker, partial refunds, reconciliation scheduler, alerts, public npm SDK, advanced analytics, subscriptions, payouts, FX, and fraud tooling.

**Payment safety:** a timeout does not prove that a gateway rejected a payment. Ambiguous attempts become `UNKNOWN` / `REQUIRES_RECONCILIATION`; never blindly fail over while the first attempt may have succeeded.

## Architecture

```mermaid
flowchart LR
  M[Merchant app] --> API[Express API]
  API --> AUTH[API-key auth]
  AUTH --> PAY[Payment service]
  PAY --> DB[(PostgreSQL)]
  PAY --> ROUTER[Gateway router]
  ROUTER --> RZ[Razorpay test adapter]
  ROUTER --> MOCK[Mock adapter]
  RZ --> WH[Webhook endpoint]
  WH --> DB
  DB --> DASH[React dashboard]
```

## Stack
- API: Node.js, Express, TypeScript, Zod
- Database: PostgreSQL + Prisma
- Gateways: Razorpay test mode + mock
- Dashboard: React + Tailwind
- Tests: Vitest + Supertest
- Local infrastructure: Docker Compose (PostgreSQL only)

## Quick start

Requirements: Node.js 20+ and Docker.

```bash
git clone https://github.com/RahulByteMe/payment-orchestrator.git
cd payment-orchestrator
docker compose up -d
cd apps/api
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

Health check: `http://localhost:3000/health`.

## Payment API target

```http
POST /v1/payments
Authorization: Bearer <MERCHANT_API_KEY>
Idempotency-Key: order-1001
Content-Type: application/json
```

```json
{ "orderRef": "order-1001", "amount": 49900, "currency": "INR" }
```

Amounts are integer minor units (paise for INR), never floats. Same key + same request returns the original result; same key + different request is rejected.

## Payment states

```
CREATED -> PENDING -> SUCCEEDED
                   -> FAILED
                   -> UNKNOWN -> REQUIRES_RECONCILIATION
SUCCEEDED -> REFUNDED
```

## Security boundary
- Never collect or store raw card numbers, CVVs, or payment credentials.
- Use gateway-hosted checkout and sandbox credentials.
- Scope every merchant payment query by authenticated merchant ID.
- Funds must settle directly into the merchant's own gateway account. This is an orchestration demo, not a licensed Payment Aggregator.

See [PRD.md](PRD.md) and [ROADMAP.md](ROADMAP.md). Only mark features complete after tests pass.
