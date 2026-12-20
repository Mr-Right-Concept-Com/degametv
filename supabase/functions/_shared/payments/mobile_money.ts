import { createPaymentProviderAdapter } from "./adapter-factory.ts";
/** mobile_money protocol adapter; credentials and endpoint URLs are supplied only by the runtime Vault binding. */
export const mobileMoneyPaymentAdapter = createPaymentProviderAdapter("mobile_money","generic");
