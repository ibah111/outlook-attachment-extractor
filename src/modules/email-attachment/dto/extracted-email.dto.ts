import { ExtractedAttachmentDto } from "./extracted-attachment.dto";

export class ExtractedEmailDto {
  sourceFileName!: string;
  outputFolderName!: string;
  attachments!: ExtractedAttachmentDto[];
}
