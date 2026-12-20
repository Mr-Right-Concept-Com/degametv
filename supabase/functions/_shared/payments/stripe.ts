import { createPaymentProviderAdapter } from "./adapter-factory.ts";
/** stripe protocol adapter; credentials and endpoint URLs are supplied only by the runtime Vault binding. */
export const stripePaymentAdapter = createPaymentProviderAdapter("stripe","stripe");
