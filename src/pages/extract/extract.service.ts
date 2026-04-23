import { BadRequestException, Injectable } from "@nestjs/common";

import { ArchiveEntryDto } from "../../modules/zip-archive/dto/archive-entry.dto";
import { EmailSourceFileDto } from "../../modules/email-attachment/dto/email-source-file.dto";
import { EmailAttachmentService } from "../../modules/email-attachment/email-attachment.service";
import { ZipArchiveService } from "../../modules/zip-archive/zip-archive.service";
import { isSupportedEmailFile } from "../../utils/email-file.util";
import { toZipEntryPath } from "../../utils/file-name.util";
import { flattenUploadedFiles } from "../../utils/upload-files.util";
import { ExtractUploadDto } from "./dto/extract-upload.dto";

@Injectable()
export class ExtractService {
  constructor(
    private readonly emailAttachmentService: EmailAttachmentService,
    private readonly zipArchiveService: ZipArchiveService,
  ) {}

  async extractToZip(uploadedFiles: ExtractUploadDto): Promise<Buffer> {
    const files = flattenUploadedFiles(uploadedFiles);

    if (files.length === 0) {
      throw new BadRequestException(
        'No files were uploaded. Send .msg/.eml files in multipart fields "files" or "folder".',
      );
    }

    const unsupportedFiles = files
      .filter((file) => !isSupportedEmailFile(file.originalname))
      .map((file) => file.originalname);

    if (unsupportedFiles.length > 0) {
      throw new BadRequestException(
        `Unsupported files detected: ${unsupportedFiles.join(", ")}.`,
      );
    }

    const sourceFiles: EmailSourceFileDto[] = files.map((file) => ({
      originalName: file.originalname,
      buffer: file.buffer,
      mimeType: file.mimetype,
    }));

    const extractedEmails = await this.emailAttachmentService.extractMany(sourceFiles);

    if (extractedEmails.length === 0) {
      throw new BadRequestException("No attachments were found in the provided email files.");
    }

    const archiveEntries: ArchiveEntryDto[] = extractedEmails.flatMap((email) =>
      email.attachments.map((attachment) => ({
        archivePath: toZipEntryPath(email.outputFolderName, attachment.fileName),
        content: attachment.content,
      })),
    );

    return this.zipArchiveService.createZip(archiveEntries);
  }
}
