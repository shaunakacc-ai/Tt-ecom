import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type StorageAdapter = {
  /** Save a file's bytes under `key` and return the key it was stored under. */
  put: (key: string, body: Buffer, contentType?: string) => Promise<void>;
  /** Return a web ReadableStream of the file's bytes. */
  getStream: (key: string) => Promise<ReadableStream>;
  /** Return a URL the browser can fetch the file from directly (used for cover images). */
  getPublicUrl: (key: string) => Promise<string>;
};

function localStorage(): StorageAdapter {
  const root = path.resolve(
    /* turbopackIgnore: true */ process.env.LOCAL_STORAGE_DIR ?? "./storage",
  );

  function resolveKey(key: string) {
    const full = path.resolve(root, key);
    if (!full.startsWith(root)) {
      throw new Error("Invalid storage key");
    }
    return full;
  }

  return {
    async put(key, body) {
      const full = resolveKey(key);
      await fsp.mkdir(path.dirname(full), { recursive: true });
      await fsp.writeFile(full, body);
    },
    async getStream(key) {
      const full = resolveKey(key);
      return Readable.toWeb(
        fs.createReadStream(full),
      ) as ReadableStream;
    },
    async getPublicUrl(key) {
      return `/api/files/${key}`;
    },
  };
}

function s3Storage(): StorageAdapter {
  const bucket = process.env.S3_BUCKET;
  if (!bucket) {
    throw new Error("S3_BUCKET must be set when STORAGE_DRIVER=s3");
  }

  const client = new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials:
      process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
        ? {
            accessKeyId: process.env.S3_ACCESS_KEY_ID,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
          }
        : undefined,
  });

  return {
    async put(key, body, contentType) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
        }),
      );
    },
    async getStream(key) {
      const res = await client.send(
        new GetObjectCommand({ Bucket: bucket, Key: key }),
      );
      if (!res.Body) throw new Error("File not found");
      return res.Body.transformToWebStream();
    },
    async getPublicUrl(key) {
      return getSignedUrl(
        client,
        new GetObjectCommand({ Bucket: bucket, Key: key }),
        { expiresIn: 3600 },
      );
    },
  };
}

let cached: StorageAdapter | null = null;

export function getStorage(): StorageAdapter {
  if (cached) return cached;
  cached =
    process.env.STORAGE_DRIVER === "s3" ? s3Storage() : localStorage();
  return cached;
}
