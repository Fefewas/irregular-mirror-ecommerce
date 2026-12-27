const env = require("./config/env");
const app = require("./app");

app.listen(env.port, () => {
  console.log(`
=====================================
  Irregular Mirror API iniciada
  Puerto: ${env.port}
  http://localhost:${env.port}
=====================================
`);
});
