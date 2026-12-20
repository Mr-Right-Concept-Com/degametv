import { createPaymentProviderAdapter } from "./adapter-factory.ts";
/** flutterwave protocol adapter; credentials and endpoint URLs are supplied only by the runtime Vault binding. */
export const flutterwavePaymentAdapter = createPaymentProviderAdapter("flutterwave","flutterwave");
