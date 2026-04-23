import { Module } from "@nestjs/common";

import { EmailAttachmentService } from "./email-attachment.service";

@Module({
  providers: [EmailAttachmentService],
  exports: [EmailAttachmentService],
})
export class EmailAttachmentModule {}
