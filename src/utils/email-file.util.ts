import { extname } from "node:path";

import { SUPPORTED_EMAIL_FILE_EXTENSIONS } from "../consts/extraction.const";

export function getFileExtension(fileName: string): string {
  return extname(fileName).toLowerCase();
}

export function isSupportedEmailFile(fileName: string): boolean {
  return SUPPORTED_EMAIL_FILE_EXTENSIONS.has(getFileExtension(fileName));
}

export function getExtensionFromContentType(contentType: string): string {
  switch (contentType.toLowerCase()) {
    case "application/pdf":
      return ".pdf";
    case "application/zip":
    case "application/x-zip-compressed":
      return ".zip";
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/gif":
      return ".gif";
    case "text/html":
      return ".html";
    case "text/plain":
      return ".txt";
    case "message/rfc822":
      return ".eml";
    default:
      return ".bin";
  }
}
