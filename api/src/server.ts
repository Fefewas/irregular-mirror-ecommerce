import env = require("./config/env");
import app = require("./app");
import paymentEmailOutboxService = require("./services/paymentEmailOutboxService");

app.listen(env.port, () => {
  paymentEmailOutboxService.start();
  console.log(`
=====================================
  Irregular Mirror API iniciada
  Puerto: ${env.port}
  http://localhost:${env.port}
=====================================
`);
});
