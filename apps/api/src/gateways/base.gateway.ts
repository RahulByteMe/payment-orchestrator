export type CreatePaymentInput = {
  amount: number;
  currency: string;
  orderRef: string;
};

export type CreatePaymentResult = {
  gatewayOrderId: string;
  checkoutUrl: string;
};

export type GatewayFailure = Error & {
  code: string;
  definitive: boolean;
};

/**
 * Provider-specific adapters normalize gateway requests and responses.
 * A non-definitive failure (for example, a network timeout) must never
 * trigger automatic failover: the provider may already have created a payment.
 */
export abstract class BaseGateway {
  protected constructor(public readonly name: string) {}

  abstract createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
}
