import "reflect-metadata";

import { Logger } from "@nestjs/common";

import { createApplication } from "./bootstrap";
import { APP_HOST, APP_PORT } from "./consts/app.const";

async function bootstrap(): Promise<void> {
  const app = await createApplication();

  await app.listen(APP_PORT, APP_HOST);

  Logger.log(`HTTP server is listening on http://localhost:${APP_PORT}`, "Bootstrap");
}

void bootstrap();
