import * as container from "./main/container";
import { createApp } from "./presentation/http/createApp";

export = createApp(
  container,
  container.allowedOrigins,
  container.trustProxy,
);
