import { createHash } from "node:crypto";
import type { CheckoutProvider } from "../../application/ports/services";

type CheckoutConfig = {
  publicKey: string | undefined;
  integrityKey: string | undefined;
};

export function createWompiCheckout(config: CheckoutConfig): CheckoutProvider {
  return {
    openSession() {
      const publicKey = config.publicKey?.trim();
      const integrityKey = config.integrityKey?.trim();
      if (!publicKey || !integrityKey) return null;

      return {
        publicKey,
        sign: (reference, amountInCents) =>
          createHash("sha256")
            .update(`${reference}${amountInCents}COP${integrityKey}`)
            .digest("hex"),
      };
    },
  };
}
