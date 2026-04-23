import { Module } from "@nestjs/common";

import { ZipArchiveService } from "./zip-archive.service";

@Module({
  providers: [ZipArchiveService],
  exports: [ZipArchiveService],
})
export class ZipArchiveModule {}
