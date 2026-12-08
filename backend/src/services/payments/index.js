import { SimulatedPaymentProvider } from "./simulatedPaymentProvider.js";

const providers = {
  simulated: new SimulatedPaymentProvider(),
};

export const getPaymentProvider = (providerName = "simulated") => {
  return providers[providerName] || providers.simulated;
};

export const registerPaymentProvider = (name, instance) => {
  providers[name] = instance;
};
