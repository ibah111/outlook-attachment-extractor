import {
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from "@nestjs/swagger";
import type { Response } from "express";
import { memoryStorage } from "multer";

import {
  EXTRACTED_ARCHIVE_FILE_NAME,
  ZIP_CONTENT_TYPE,
} from "../../consts/app.const";
import {
  MAX_UPLOAD_FILE_COUNT,
  MAX_UPLOAD_FILE_SIZE_BYTES,
  MULTIPART_FILES_FIELD_NAME,
  MULTIPART_FOLDER_FIELD_NAME,
} from "../../consts/extraction.const";
import { ExtractService } from "./extract.service";
import { ExtractUploadDto } from "./dto/extract-upload.dto";

@ApiTags("Extract")
@Controller("extract")
export class ExtractController {
  constructor(private readonly extractService: ExtractService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Extract attachments from Outlook email files",
    description:
      'Accepts .eml/.msg files either as an array in "files" or as folder contents in "folder" and returns a single extracted.zip archive.',
  })
  @ApiConsumes("multipart/form-data")
  @ApiProduces(ZIP_CONTENT_TYPE)
  @ApiBody({
    description:
      'Upload either "files", "folder", or both. Each uploaded item must be a .eml or .msg email file.',
    schema: {
      type: "object",
      properties: {
        files: {
          type: "array",
          items: {
            type: "string",
            format: "binary",
          },
          description: 'Multiple .eml/.msg files uploaded as an array.',
        },
        folder: {
          type: "array",
          items: {
            type: "string",
            format: "binary",
          },
          description: 'Files uploaded from one folder. Only .eml/.msg files are accepted.',
        },
      },
    },
  })
  @ApiOkResponse({
    description:
      'Zip archive containing extracted attachment folders grouped by source email file name.',
    schema: {
      type: "string",
      format: "binary",
    },
  })
  @ApiBadRequestResponse({
    description:
      'Returned when no files are uploaded, unsupported file types are provided, or no attachments are found.',
  })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: MULTIPART_FILES_FIELD_NAME, maxCount: MAX_UPLOAD_FILE_COUNT },
        { name: MULTIPART_FOLDER_FIELD_NAME, maxCount: MAX_UPLOAD_FILE_COUNT },
      ],
      {
        storage: memoryStorage(),
        limits: {
          files: MAX_UPLOAD_FILE_COUNT,
          fileSize: MAX_UPLOAD_FILE_SIZE_BYTES,
        },
      },
    ),
  )
  async extract(
    @UploadedFiles() uploadedFiles: ExtractUploadDto,
    @Res() response: Response,
  ): Promise<void> {
    const archiveBuffer = await this.extractService.extractToZip(uploadedFiles ?? {});

    response.setHeader("Content-Type", ZIP_CONTENT_TYPE);
    response.setHeader(
      "Content-Disposition",
      `attachment; filename="${EXTRACTED_ARCHIVE_FILE_NAME}"`,
    );
    response.setHeader("Content-Length", archiveBuffer.byteLength.toString());
    response.send(archiveBuffer);
  }
}
