import { Module } from "@nestjs/common";

import { ExtractModule } from "./pages/extract/extract.module";
import { HealthcheckModule } from "./pages/healthcheck/healthcheck.module";

@Module({
  imports: [HealthcheckModule, ExtractModule],
})
export class AppModule {}
