# FailoverPay — MVP Product Requirements

**Version:** 1.0 | **Status:** In development | **Target:** 7–10 days

## 1. Problem and goal

Merchants integrating multiple payment gateways must maintain separate request, status, and webhook logic. FailoverPay provides one API and a common adapter contract. The portfolio MVP demonstrates payment orchestration, idempotency, webhook safety, and conservative failover.

## 2. MVP goals
1. Create and retrieve payments through a unified merchant API.
2. Prevent duplicate creation with merchant-scoped idempotency.
3. Support Razorpay test mode and a deterministic mock gateway.
4. Verify webhooks using raw request bytes and deduplicate events.
5. Track gateway attempts and expose payment status.
6. Fail over only after a definitive gateway failure.
7. Provide a minimal dashboard for payments and attempts.

## 3. Explicit non-goals

Cashfree, circuit breaker, Redis/BullMQ, microservices, partial refunds, reconciliation scheduler, merchant callback retry engine, alerts, public SDK, advanced analytics, subscriptions, payouts, FX, fraud detection, and mobile SDKs are deferred.

## 4. Functional requirements

### Merchant access
- Provision a merchant and issue a high-entropy API key.
- Persist only the API-key hash (optionally a non-secret prefix).
- Authenticate merchant requests and scope payment reads/writes to that merchant.

### Payments
- `POST /v1/payments` accepts `orderRef`, integer `amount` (paise), and `currency`.
- Require an `Idempotency-Key`.
- Same merchant + key + same request returns the existing payment.
- Same merchant + key + different request returns a conflict.
- `GET /v1/payments/:id` returns only payments owned by the authenticated merchant.
- Enforce explicit state transitions; late events must not downgrade success.

### Gateways
- Common adapter contract: create payment, verify webhook, parse webhook, fetch status.
- Implement Razorpay test adapter and mock adapter.
- Record gateway, result, error code, and latency for each attempt.

### Webhooks
- Mount webhook routes before JSON parsing and preserve raw bytes.
- Verify signatures before trusting payload data.
- Deduplicate by gateway + provider event ID.
- Apply state transitions safely and idempotently.

### Failover
- A definitive gateway rejection may proceed to the next adapter.
- Timeout, dropped connection, or ambiguous response becomes `UNKNOWN` / `REQUIRES_RECONCILIATION`.
- Never create another gateway payment while the first attempt may have succeeded.
- Do not claim guaranteed zero duplicate charges; document provider limitations.

### Dashboard
- Minimal transaction table with payment ID, amount, status, gateway, and attempt history.

## 5. Non-functional requirements
- Validate external input with Zod.
- Store money as integer minor units.
- Keep gateway secrets in environment variables.
- Never accept or store raw card data.
- Use DB uniqueness constraints for idempotency and webhook deduplication.
- Test idempotency, state transitions, webhook verification, tenant isolation, and safe failover.

## 6. Core data model

`Merchant`, `Payment`, `PaymentAttempt`, and `WebhookEvent`. Refunds are deferred.

## 7. MVP API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Service health |
| POST | `/v1/payments` | Create idempotent payment |
| GET | `/v1/payments/:id` | Retrieve merchant-owned payment |
| POST | `/v1/webhooks/razorpay` | Verify/process provider event |

## 8. Acceptance criteria
- Merchant can create a mock payment and retrieve its status.
- Same key + same payload does not create another payment.
- Same key + changed payload is rejected.
- Invalid webhook signature is rejected; duplicate valid events are processed once.
- Definitive failure may move to the next adapter; ambiguous timeout never triggers blind failover.
- Tests and setup instructions work from a clean checkout.

## 9. Compliance boundary

Sandbox/portfolio demonstration only, not a licensed Payment Aggregator. Do not pool, collect, or hold third-party funds. Use hosted checkout and merchant-owned gateway accounts.
