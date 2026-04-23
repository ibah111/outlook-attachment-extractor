import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { HealthcheckResponseDto } from "./dto/healthcheck-response.dto";
import { HealthcheckService } from "./healthcheck.service";

@ApiTags("Healthcheck")
@Controller("healthcheck")
export class HealthcheckController {
  constructor(private readonly healthcheckService: HealthcheckService) {}

  @Get()
  @ApiOperation({
    summary: "Application healthcheck",
    description: "Returns the current service status and runtime port.",
  })
  @ApiOkResponse({
    description: "Healthcheck payload.",
    type: HealthcheckResponseDto,
  })
  getHealthcheck(): HealthcheckResponseDto {
    return this.healthcheckService.getStatus();
  }
}
