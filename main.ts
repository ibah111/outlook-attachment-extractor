import { access, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, extname, join, parse, relative, resolve } from "node:path";
import process from "node:process";

import type { FieldsData } from "@kenjiuno/msgreader";
import type { Attachment } from "mailparser";

const require = createRequire(import.meta.url);
const { simpleParser } = require("mailparser") as typeof import("mailparser");
const { default: MsgReader } = require("@kenjiuno/msgreader") as typeof import("@kenjiuno/msgreader");

const DEFAULT_OUTPUT_DIR = "extracted";
const SUPPORTED_EXTENSIONS = new Set([".eml", ".msg"]);
const RESERVED_WINDOWS_NAMES = new Set([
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

type CliOptions = {
  outDir: string;
  inputs: string[];
};

type SavedAttachment = {
  fileName: string;
  savedPath: string;
  size: number;
};

type ExtractionResult = {
  sourcePath: string;
  outputDir: string | null;
  attachments: SavedAttachment[];
};

function parseArgs(argv: string[]): CliOptions {
  const inputs: string[] = [];
  let outDir = DEFAULT_OUTPUT_DIR;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "-h" || arg === "--help") {
      printHelp();
      process.exit(0);
    }

    if (arg === "-o" || arg === "--out-dir") {
      const value = argv[index + 1];

      if (!value) {
        throw new Error(`Missing value for ${arg}.`);
      }

      outDir = value;
      index += 1;
      continue;
    }

    inputs.push(arg);
  }

  return { outDir, inputs };
}

function printHelp(): void {
  console.log(`Usage: npm run extract -- [options] <email-file ...>

Options:
  -o, --out-dir <dir>  Directory for extracted attachments. Default: ${DEFAULT_OUTPUT_DIR}
  -h, --help           Show this help message

Supported input formats:
  .eml
  .msg

Examples:
  npm run extract -- Test.eml
  npm run extract -- Test.eml Test.msg
  npm run extract -- --out-dir output Test.msg

If no input files are passed, the script scans the current directory for .eml and .msg files.`);
}

async function findInputFiles(): Promise<string[]> {
  const entries = await readdir(process.cwd(), { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && SUPPORTED_EXTENSIONS.has(extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));
}

async function extractFromFile(inputPath: string, outRoot: string): Promise<ExtractionResult> {
  const absoluteInputPath = resolve(inputPath);
  const inputStats = await stat(absoluteInputPath);

  if (!inputStats.isFile()) {
    throw new Error("Input path is not a file.");
  }

  const extension = extname(absoluteInputPath).toLowerCase();

  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    throw new Error(`Unsupported file extension: ${extension || "<none>"}.`);
  }

  if (extension === ".eml") {
    return extractFromEml(absoluteInputPath, outRoot);
  }

  return extractFromMsg(absoluteInputPath, outRoot);
}

async function extractFromEml(inputPath: string, outRoot: string): Promise<ExtractionResult> {
  const raw = await readFile(inputPath);
  const parsed = await simpleParser(raw);

  if (parsed.attachments.length === 0) {
    return {
      sourcePath: inputPath,
      outputDir: null,
      attachments: [],
    };
  }

  const outputDir = await createOutputDir(inputPath, outRoot);
  const attachments: SavedAttachment[] = [];

  for (const [index, attachment] of parsed.attachments.entries()) {
    const preferredName = getEmlAttachmentName(attachment, index + 1);
    const savedPath = await writeAttachment(outputDir, preferredName, attachment.content);

    attachments.push({
      fileName: basename(savedPath),
      savedPath,
      size: attachment.size,
    });
  }

  return {
    sourcePath: inputPath,
    outputDir,
    attachments,
  };
}

async function extractFromMsg(inputPath: string, outRoot: string): Promise<ExtractionResult> {
  const raw = await readFile(inputPath);
  const msgReader = new MsgReader(toArrayBuffer(raw));
  const fileData = msgReader.getFileData();

  if (fileData.error) {
    throw new Error(fileData.error);
  }

  const descriptors = fileData.attachments ?? [];

  if (descriptors.length === 0) {
    return {
      sourcePath: inputPath,
      outputDir: null,
      attachments: [],
    };
  }

  const outputDir = await createOutputDir(inputPath, outRoot);
  const attachments: SavedAttachment[] = [];

  for (const [index, descriptor] of descriptors.entries()) {
    const attachment = msgReader.getAttachment(descriptor);
    const preferredName = getMsgAttachmentName(descriptor, attachment.fileName, index + 1);
    const savedPath = await writeAttachment(outputDir, preferredName, attachment.content);

    attachments.push({
      fileName: basename(savedPath),
      savedPath,
      size: attachment.content.byteLength,
    });
  }

  return {
    sourcePath: inputPath,
    outputDir,
    attachments,
  };
}

async function createOutputDir(inputPath: string, outRoot: string): Promise<string> {
  const sourceName = sanitizeFileName(basename(inputPath)) || "message";
  const outputDir = resolve(outRoot, sourceName);

  await mkdir(outputDir, { recursive: true });

  return outputDir;
}

function getEmlAttachmentName(attachment: Attachment, index: number): string {
  const filename = attachment.filename?.trim();

  if (filename) {
    return filename;
  }

  return buildFallbackAttachmentName(index, getExtensionFromContentType(attachment.contentType));
}

function getMsgAttachmentName(descriptor: FieldsData, rawFileName: string, index: number): string {
  return (
    rawFileName ||
    descriptor.fileName ||
    descriptor.fileNameShort ||
    descriptor.name ||
    buildFallbackAttachmentName(index, descriptor.extension ?? ".bin")
  );
}

function buildFallbackAttachmentName(index: number, extension = ".bin"): string {
  const safeExtension = extension.startsWith(".") ? extension : `.${extension}`;
  const numericIndex = String(index).padStart(3, "0");

  return `attachment-${numericIndex}${safeExtension}`;
}

function getExtensionFromContentType(contentType: string): string {
  const normalized = contentType.toLowerCase();

  switch (normalized) {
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

function sanitizeFileName(value: string): string {
  const sanitized = value
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
    .replace(/[. ]+$/g, "")
    .trim();

  if (!sanitized) {
    return "";
  }

  if (RESERVED_WINDOWS_NAMES.has(sanitized.toUpperCase())) {
    return `${sanitized}_`;
  }

  return sanitized;
}

async function writeAttachment(outputDir: string, fileName: string, content: Uint8Array): Promise<string> {
  const sanitizedName = sanitizeFileName(fileName) || "attachment.bin";
  const targetPath = await getUniquePath(outputDir, sanitizedName);

  await writeFile(targetPath, content);

  return targetPath;
}

async function getUniquePath(outputDir: string, fileName: string): Promise<string> {
  const parsed = parse(fileName);
  let counter = 0;

  while (true) {
    const candidateName = counter === 0 ? fileName : `${parsed.name} (${counter})${parsed.ext}`;
    const candidatePath = join(outputDir, candidateName);

    if (!(await pathExists(candidatePath))) {
      return candidatePath;
    }

    counter += 1;
  }
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  return Uint8Array.from(buffer).buffer;
}

function formatPath(targetPath: string): string {
  return relative(process.cwd(), targetPath) || ".";
}

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const inputs = options.inputs.length > 0 ? options.inputs : await findInputFiles();

  if (inputs.length === 0) {
    throw new Error("No .eml or .msg files found. Pass one or more file paths explicitly.");
  }

  const results: ExtractionResult[] = [];
  let failures = 0;

  for (const input of inputs) {
    try {
      const result = await extractFromFile(input, options.outDir);
      results.push(result);

      if (result.attachments.length === 0) {
        console.log(`[${basename(result.sourcePath)}] no attachments found`);
        continue;
      }

      console.log(
        `[${basename(result.sourcePath)}] extracted ${result.attachments.length} attachment(s) to ${formatPath(result.outputDir ?? options.outDir)}`,
      );

      for (const attachment of result.attachments) {
        console.log(`  - ${attachment.fileName} (${attachment.size} bytes)`);
      }
    } catch (error) {
      failures += 1;
      console.error(`[${basename(input)}] failed: ${formatError(error)}`);
    }
  }

  if (results.length > 1 || failures > 0) {
    const extractedCount = results.reduce((sum, result) => sum + result.attachments.length, 0);
    console.log(
      `Processed ${results.length + failures} file(s): ${results.length} succeeded, ${failures} failed, ${extractedCount} attachment(s) written.`,
    );
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

void main().catch((error) => {
  console.error(formatError(error));
  process.exitCode = 1;
});
