import { describe, expect, it } from "vitest";
import { MockGateway } from "./mock.gateway.js";

describe("MockGateway", () => {
  it("returns a normalized checkout result", async () => {
    const gateway = new MockGateway();
    const result = await gateway.createPayment({
      amount: 49900,
      currency: "INR",
      orderRef: "order-1"
    });
    expect(result.gatewayOrderId).toMatch(/^mock_/);
    expect(result.checkoutUrl).toContain("mock-checkout");
  });

  it("simulates a definitive rejection when failRate is 1", async () => {
    const gateway = new MockGateway({ failRate: 1 });
    await expect(gateway.createPayment({
      amount: 100,
      currency: "INR",
      orderRef: "order-2"
    })).rejects.toMatchObject({
      code: "MOCK_GATEWAY_FAILURE",
      definitive: true
    });
  });

  it("rejects invalid failure rates", () => {
    expect(() => new MockGateway({ failRate: 2 })).toThrow();
  });
});
