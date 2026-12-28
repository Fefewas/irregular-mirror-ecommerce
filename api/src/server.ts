import app = require("./app");
import env = require("./infrastructure/config/env");
import { startOutboxPoller } from "./infrastructure/scheduling/outboxPoller";
import { paymentEmailOutboxService } from "./main/container";

app.listen(env.port, () => {
  startOutboxPoller(paymentEmailOutboxService);
  console.log(`
=====================================
  Irregular Mirror API iniciada
  Puerto: ${env.port}
  http://localhost:${env.port}
=====================================
`);
});
