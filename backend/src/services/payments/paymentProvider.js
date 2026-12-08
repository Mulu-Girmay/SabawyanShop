/**
 * Payment Provider Interface (FR-92).
 * Future providers (Telebirr, Chapa, CBE Birr, Cards) implement this interface
 * so order, rental, and custom-order flows remain unchanged.
 */
export class PaymentProvider {
  constructor(name) {
    this.name = name;
  }

  async createPaymentRecord(_params) {
    throw new Error(`${this.name}: createPaymentRecord not implemented`);
  }

  async markPaid(_payment, _params) {
    throw new Error(`${this.name}: markPaid not implemented`);
  }

  async confirmPayment(_payment, _params) {
    throw new Error(`${this.name}: confirmPayment not implemented`);
  }

  async refundPayment(_payment, _params) {
    throw new Error(`${this.name}: refundPayment not implemented`);
  }

  async verifyWebhook(_req) {
    throw new Error(`${this.name}: verifyWebhook not implemented`);
  }
}
