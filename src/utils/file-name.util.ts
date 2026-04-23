import { parse } from "node:path";

import { RESERVED_WINDOWS_FILE_NAMES } from "../consts/extraction.const";

export function sanitizeFileName(fileName: string): string {
  const sanitized = fileName
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();

  if (!sanitized) {
    return "";
  }

  if (RESERVED_WINDOWS_FILE_NAMES.has(sanitized.toUpperCase())) {
    return `${sanitized}_`;
  }

  return sanitized;
}

export function buildFallbackAttachmentName(index: number, extension = ".bin"): string {
  const normalizedExtension = extension.startsWith(".") ? extension : `.${extension}`;

  return `attachment-${String(index).padStart(3, "0")}${normalizedExtension}`;
}

export function allocateUniqueFileName(fileName: string, registry: Set<string>, fallback = "unnamed"): string {
  const baseName = sanitizeFileName(fileName) || fallback;
  const parsed = parse(baseName);
  let counter = 0;

  while (true) {
    const candidate = counter === 0 ? baseName : `${parsed.name} (${counter})${parsed.ext}`;
    const key = candidate.toLowerCase();

    if (!registry.has(key)) {
      registry.add(key);
      return candidate;
    }

    counter += 1;
  }
}

export function toZipEntryPath(...parts: string[]): string {
  return parts.map((part) => part.replace(/\\/g, "/")).join("/");
}
