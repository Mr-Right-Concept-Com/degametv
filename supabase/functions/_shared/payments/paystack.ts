import { createPaymentProviderAdapter } from "./adapter-factory.ts";
/** paystack protocol adapter; credentials and endpoint URLs are supplied only by the runtime Vault binding. */
export const paystackPaymentAdapter = createPaymentProviderAdapter("paystack","paystack");
