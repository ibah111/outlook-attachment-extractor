import { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

import { AppModule } from "./app.module";
import { APP_PORT } from "./consts/app.const";
import {
  SWAGGER_DESCRIPTION,
  SWAGGER_JSON_ROUTE,
  SWAGGER_ROUTE,
  SWAGGER_TITLE,
  SWAGGER_VERSION,
} from "./consts/swagger.const";

export async function createApplication(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    cors: true,
  });

  setupSwagger(app);

  return app;
}

function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle(SWAGGER_TITLE)
    .setDescription(SWAGGER_DESCRIPTION)
    .setVersion(SWAGGER_VERSION)
    .addServer(`http://localhost:${APP_PORT}`, "Local development")
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);

  SwaggerModule.setup(SWAGGER_ROUTE, app, documentFactory, {
    jsonDocumentUrl: SWAGGER_JSON_ROUTE,
    customSiteTitle: SWAGGER_TITLE,
    explorer: true,
  });
}
