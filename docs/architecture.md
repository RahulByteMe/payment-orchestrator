# MVP architecture

FailoverPay is a modular monolith. API routes, payment services, gateway adapters, webhook handlers, and the dashboard use one PostgreSQL database. Redis and a message broker are not needed for the first release.

## Request path
1. Merchant sends a payment request with bearer API key and idempotency key.
2. Authentication resolves the merchant; validation checks integer minor-unit amount and currency.
3. The service reserves the merchant-scoped idempotency key in PostgreSQL.
4. The router calls the selected adapter and records a payment attempt.
5. The API returns a normalized payment response.

## Safe failover

```mermaid
flowchart TD
  A[Create gateway attempt] --> B{Gateway response}
  B -->|Definitive rejection| C[Record failed attempt]
  C --> D{Next adapter available?}
  D -->|Yes| E[Try next adapter]
  D -->|No| F[Mark payment failed]
  B -->|Accepted / success| G[Mark pending]
  B -->|Timeout / ambiguous| H[Mark unknown]
  H --> I[Wait for webhook or status check]
  I --> J[Reconciliation required if unresolved]
```

A timeout is not proof that no payment was created. Never issue another gateway create request while the first attempt may have succeeded.

## Webhook handling

Webhook routes must capture raw bytes before JSON parsing. Verify the provider signature first, parse the event, insert it under a unique gateway/event ID constraint, and apply a valid state transition. Duplicate delivery must be harmless.

## Data ownership

Every merchant-facing payment query includes both payment ID and authenticated merchant ID. Admin/dashboard access is separate from merchant API-key access.

## Deferred infrastructure

Queues, workers, circuit breakers, reconciliation schedulers, callback retry services, and microservices are intentionally deferred until the core flow is proven.
