import { Injectable } from "@nestjs/common";

import { APP_PORT } from "../../consts/app.const";
import { HealthcheckResponseDto } from "./dto/healthcheck-response.dto";

@Injectable()
export class HealthcheckService {
  getStatus(): HealthcheckResponseDto {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      port: APP_PORT,
    };
  }
}
