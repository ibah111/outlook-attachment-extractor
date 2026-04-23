export type UploadedFileFields = {
  files?: Express.Multer.File[];
  folder?: Express.Multer.File[];
};

export function flattenUploadedFiles(uploadedFiles: UploadedFileFields): Express.Multer.File[] {
  return [...(uploadedFiles.files ?? []), ...(uploadedFiles.folder ?? [])];
}
