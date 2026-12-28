import { errorSummary } from "../../application/errorSummary";

const POLL_INTERVAL_MS = 30_000;

export function startOutboxPoller(outbox: {
  processPending(): Promise<void>;
}): void {
  const poll = (): void => {
    void outbox.processPending().catch((error: unknown) => {
      console.error(
        "Falló el procesamiento de la outbox de pagos.",
        errorSummary(error),
      );
    });
  };

  poll();
  setInterval(poll, POLL_INTERVAL_MS).unref();
}
