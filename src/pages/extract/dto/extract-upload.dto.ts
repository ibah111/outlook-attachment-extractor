import { ApiPropertyOptional } from "@nestjs/swagger";

export class ExtractUploadDto {
  @ApiPropertyOptional({
    description: 'Array of uploaded .eml or .msg files.',
    type: "string",
    format: "binary",
    isArray: true,
  })
  files?: Express.Multer.File[];

  @ApiPropertyOptional({
    description: 'Files coming from a single uploaded folder, limited to .eml or .msg.',
    type: "string",
    format: "binary",
    isArray: true,
  })
  folder?: Express.Multer.File[];
}
