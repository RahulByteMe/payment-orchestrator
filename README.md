# FailoverPay

A student-built payment orchestration service: one merchant API, gateway adapters, idempotent payment creation, verified webhooks, and safe failover.

> **Status:** MVP in development. Sandbox/demo use only; not a production payment processor or licensed payment aggregator.

## Current implementation status

Implemented on the `chore/mvp-scope` branch:
- TypeScript Express API foundation and PostgreSQL/Prisma schema.
- Merchant API-key authentication (high-entropy keys stored as SHA-256 hashes).
- Mock-backed `POST /v1/payments` and merchant-scoped `GET /v1/payments/:id`.
- Merchant-scoped idempotency with request fingerprint conflict detection.
- Payment attempt records and mock gateway tests.

Still to implement:
- Razorpay test adapter and raw-body webhook verification.
- Full payment state machine and safe failover orchestration.
- React + Tailwind dashboard.
- Full API integration tests and deployment.

## MVP goals

- One API for merchant payment creation and status.
- Common adapter contract for Razorpay test mode and a deterministic mock.
- Idempotency and duplicate webhook protection.
- Attempt-level observability and conservative failover.
- Minimal transaction dashboard.

## Deliberately deferred

Cashfree, Redis/BullMQ, Kafka, microservices, circuit breaker, partial refunds, reconciliation scheduler, alerts, public npm SDK, advanced analytics, subscriptions, payouts, FX, and fraud tooling.

**Payment safety:** a timeout does not prove that a gateway rejected a payment. Ambiguous attempts must become `UNKNOWN` / `REQUIRES_RECONCILIATION`; never blindly fail over while the first attempt may have succeeded.

## Architecture

```mermaid
flowchart LR
  M[Merchant app] --> API[Express API]
  API --> AUTH[API-key auth]
  AUTH --> PAY[Payment service]
  PAY --> DB[(PostgreSQL)]
  PAY --> ROUTER[Gateway router]
  ROUTER --> RZ[Razorpay test adapter - planned]
  ROUTER --> MOCK[Mock adapter]
  RZ --> WH[Webhook endpoint]
  WH --> DB
  DB --> DASH[React dashboard - planned]
```

## Stack

- API: Node.js, Express, TypeScript, Zod
- Database: PostgreSQL + Prisma
- Gateways: mock implemented; Razorpay test adapter planned
- Dashboard: React + Tailwind (planned)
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
npm run db:generate
npm run db:migrate
npm run dev
```

Health check: `http://localhost:3000/health`.

Create a local demo merchant (the API key is printed once):

```bash
npm run merchant:create -- "Demo Merchant"
```

## Payment API

```http
POST /v1/payments
Authorization: Bearer <MERCHANT_API_KEY>
Idempotency-Key: order-1001
Content-Type: application/json
```

```json
{ "orderRef": "order-1001", "amount": 49900, "currency": "INR" }
```

Amounts are integer minor units (paise for INR), never floats. Same key + same request returns the existing result; same key + different request is rejected.

Retrieve a payment with `GET /v1/payments/:id`. A merchant can only retrieve their own payments.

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

See [PRD.md](PRD.md), [ROADMAP.md](ROADMAP.md), and [docs/architecture.md](docs/architecture.md). Only mark features complete after tests pass.
