import { extname } from "node:path";

import { Injectable } from "@nestjs/common";
import type { FieldsData } from "@kenjiuno/msgreader";
import type { Attachment } from "mailparser";
import { simpleParser } from "mailparser";

import { toArrayBuffer } from "../../utils/buffer.util";
import { getExtensionFromContentType } from "../../utils/email-file.util";
import {
  allocateUniqueFileName,
  buildFallbackAttachmentName,
} from "../../utils/file-name.util";
import { EmailSourceFileDto } from "./dto/email-source-file.dto";
import { ExtractedAttachmentDto } from "./dto/extracted-attachment.dto";
import { ExtractedEmailDto } from "./dto/extracted-email.dto";

const msgReaderPackage = require("@kenjiuno/msgreader") as typeof import("@kenjiuno/msgreader");
const MsgReader = msgReaderPackage.default;

@Injectable()
export class EmailAttachmentService {
  async extractMany(sourceFiles: EmailSourceFileDto[]): Promise<ExtractedEmailDto[]> {
    const folderNameRegistry = new Set<string>();
    const extractedEmails = await Promise.all(
      sourceFiles.map((sourceFile) => this.extractSingle(sourceFile, folderNameRegistry)),
    );

    return extractedEmails.filter((item) => item.attachments.length > 0);
  }

  private async extractSingle(
    sourceFile: EmailSourceFileDto,
    folderNameRegistry: Set<string>,
  ): Promise<ExtractedEmailDto> {
    const outputFolderName = allocateUniqueFileName(
      sourceFile.originalName,
      folderNameRegistry,
      "message",
    );

    const extension = extname(sourceFile.originalName).toLowerCase();
    const attachments =
      extension === ".eml"
        ? await this.extractFromEml(sourceFile)
        : this.extractFromMsg(sourceFile);

    return {
      sourceFileName: sourceFile.originalName,
      outputFolderName,
      attachments,
    };
  }

  private async extractFromEml(sourceFile: EmailSourceFileDto): Promise<ExtractedAttachmentDto[]> {
    const parsedMail = await simpleParser(sourceFile.buffer);
    const attachmentNameRegistry = new Set<string>();

    return parsedMail.attachments.map((attachment, index) =>
      this.mapEmlAttachment(attachment, index + 1, attachmentNameRegistry),
    );
  }

  private extractFromMsg(sourceFile: EmailSourceFileDto): ExtractedAttachmentDto[] {
    const msgReader = new MsgReader(toArrayBuffer(sourceFile.buffer));
    const fileData = msgReader.getFileData();

    if (fileData.error) {
      throw new Error(fileData.error);
    }

    const attachmentNameRegistry = new Set<string>();

    return (fileData.attachments ?? []).map((descriptor, index) => {
      const attachment = msgReader.getAttachment(descriptor);

      return this.mapMsgAttachment(
        descriptor,
        attachment.fileName,
        Buffer.from(attachment.content),
        index + 1,
        attachmentNameRegistry,
      );
    });
  }

  private mapEmlAttachment(
    attachment: Attachment,
    index: number,
    attachmentNameRegistry: Set<string>,
  ): ExtractedAttachmentDto {
    const desiredName =
      attachment.filename?.trim() ||
      buildFallbackAttachmentName(index, getExtensionFromContentType(attachment.contentType));
    const fileName = allocateUniqueFileName(desiredName, attachmentNameRegistry, "attachment.bin");

    return {
      fileName,
      content: attachment.content,
      size: attachment.size,
    };
  }

  private mapMsgAttachment(
    descriptor: FieldsData,
    rawFileName: string,
    content: Buffer,
    index: number,
    attachmentNameRegistry: Set<string>,
  ): ExtractedAttachmentDto {
    const desiredName =
      rawFileName ||
      descriptor.fileName ||
      descriptor.fileNameShort ||
      descriptor.name ||
      buildFallbackAttachmentName(index, descriptor.extension ?? ".bin");
    const fileName = allocateUniqueFileName(desiredName, attachmentNameRegistry, "attachment.bin");

    return {
      fileName,
      content,
      size: content.byteLength,
    };
  }
}
