import { ApiProperty } from "@nestjs/swagger";

export class HealthcheckResponseDto {
  @ApiProperty({
    example: "ok",
    description: "Application status.",
  })
  status!: string;

  @ApiProperty({
    example: "2026-04-22T20:10:00.000Z",
    description: "Response timestamp in ISO-8601 format.",
  })
  timestamp!: string;

  @ApiProperty({
    example: 45044,
    description: "HTTP application port.",
  })
  port!: number;
}
