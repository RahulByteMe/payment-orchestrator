import { randomUUID } from "node:crypto";
import {
  BaseGateway,
  type CreatePaymentInput,
  type CreatePaymentResult,
  type GatewayFailure
} from "./base.gateway.js";

type MockGatewayOptions = { failRate?: number };

export class MockGateway extends BaseGateway {
  private readonly failRate: number;

  constructor({ failRate = 0 }: MockGatewayOptions = {}) {
    super("mock");
    if (failRate < 0 || failRate > 1) {
      throw new Error("failRate must be between 0 and 1");
    }
    this.failRate = failRate;
  }

  async createPayment(_input: CreatePaymentInput): Promise<CreatePaymentResult> {
    if (Math.random() < this.failRate) {
      const error = new Error("MOCK_GATEWAY_FAILURE") as GatewayFailure;
      error.code = "MOCK_GATEWAY_FAILURE";
      error.definitive = true;
      throw error;
    }
    const id = randomUUID();
    return {
      gatewayOrderId: `mock_${id}`,
      checkoutUrl: `http://localhost:3000/mock-checkout/${id}`
    };
  }
}
