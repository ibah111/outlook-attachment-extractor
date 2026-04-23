import { Module } from "@nestjs/common";
import { EmailAttachmentModule } from "../../modules/email-attachment/email-attachment.module";
import { ZipArchiveModule } from "../../modules/zip-archive/zip-archive.module";
import { ExtractController } from "./extract.controller";
import { ExtractService } from "./extract.service";

@Module({
  imports: [EmailAttachmentModule, ZipArchiveModule],
  controllers: [ExtractController],
  providers: [ExtractService],
})
export class ExtractModule {}
