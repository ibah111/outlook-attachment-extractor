export const SUPPORTED_EMAIL_FILE_EXTENSIONS = new Set([".eml", ".msg"]);

export const RESERVED_WINDOWS_FILE_NAMES = new Set([
  "CON",
  "PRN",
  "AUX",
  "NUL",
  "COM1",
  "COM2",
  "COM3",
  "COM4",
  "COM5",
  "COM6",
  "COM7",
  "COM8",
  "COM9",
  "LPT1",
  "LPT2",
  "LPT3",
  "LPT4",
  "LPT5",
  "LPT6",
  "LPT7",
  "LPT8",
  "LPT9",
]);

export const MULTIPART_FILES_FIELD_NAME = "files";
export const MULTIPART_FOLDER_FIELD_NAME = "folder";
export const MAX_UPLOAD_FILE_COUNT = 500;
export const MAX_UPLOAD_FILE_SIZE_BYTES = 100 * 1024 * 1024;
