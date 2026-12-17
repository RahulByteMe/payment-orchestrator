# FailoverPay — 10-day MVP plan

Focused portfolio project, not a production payment platform. Work on `chore/mvp-scope`; merge through a pull request.

| Day | Deliverable | Done when |
|---|---|---|
| 1 | TypeScript setup, PostgreSQL, Prisma | API boots; schema validates; health test passes |
| 2 | Merchant provisioning + API-key auth | High-entropy keys are hashed; requests are tenant-scoped |
| 3 | Payment create/status + idempotency | Same key/same payload reuses result; changed payload conflicts |
| 4 | Razorpay test adapter | Provider order is normalized into common response |
| 5 | Mock adapter + contract tests | Deterministic success/failure tests pass |
| 6 | Raw-body webhook + state machine | Signature and duplicate-event tests pass |
| 7 | Attempt tracking + safe failover | Definitive failures retry; ambiguous outcomes do not |
| 8 | Minimal React dashboard | Payment list and attempt details render |
| 9 | Integration/security tests | Tenant isolation and critical failure cases pass |
| 10 | README, architecture, demo/deploy | Clean setup documented; only measured results claimed |

## Must-have
- [ ] TypeScript Express API
- [ ] PostgreSQL + Prisma
- [ ] Merchant API-key authentication (hash only)
- [ ] `POST /v1/payments` and `GET /v1/payments/:id`
- [ ] Merchant-scoped idempotency
- [ ] Razorpay test + mock adapters
- [ ] Raw-body webhook verification and event deduplication
- [ ] Explicit payment state machine
- [ ] Attempt records and safe failover
- [ ] Minimal React dashboard
- [ ] Tests, setup guide, architecture diagram

## Deferred
- [ ] Cashfree
- [ ] Redis, BullMQ, Kafka, worker services
- [ ] Circuit breaker and dynamic success-rate routing
- [ ] Refunds and reconciliation scheduler
- [ ] Merchant callback retry platform and alerts
- [ ] Public npm SDK and demo shop
- [ ] Advanced analytics, subscriptions, payouts, FX, fraud tooling

## Engineering guardrails
1. **Timeout is not failure.** Mark ambiguous outcomes `UNKNOWN`; reconcile via provider status/webhook before another charge.
2. **DB-backed idempotency.** Unique `(merchantId, idempotencyKey)`; compare request fingerprints on reuse.
3. **Tenant isolation.** Every merchant payment query includes authenticated `merchantId`.
4. **Idempotent webhooks.** Unique `(gateway, eventId)`; state updates tolerate retries.
5. **No card data.** Hosted checkout and test credentials only.
6. Keep a modular monolith; add no infrastructure without an MVP requirement.

## Git workflow
- Base: `main` (stable); working branch: `chore/mvp-scope`.
- Use focused commits and a pull request; do not push project work directly to `main`.
