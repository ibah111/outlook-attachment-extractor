import { Injectable } from "@nestjs/common";
import { ZipFile } from "yazl";

import { ArchiveEntryDto } from "./dto/archive-entry.dto";

@Injectable()
export class ZipArchiveService {
  async createZip(entries: ArchiveEntryDto[]): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const zipFile = new ZipFile();
      const chunks: Buffer[] = [];

      zipFile.outputStream.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });

      zipFile.outputStream.once("end", () => {
        resolve(Buffer.concat(chunks));
      });

      zipFile.outputStream.once("error", reject);

      for (const entry of entries) {
        zipFile.addBuffer(entry.content, entry.archivePath);
      }

      zipFile.end();
    });
  }
}
