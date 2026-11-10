import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const accountId = process.env.R2_ACCOUNT_ID;
const endpoint = process.env.R2_ENDPOINT || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : undefined);
const bucket = process.env.R2_BUCKET_NAME;

if (!process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY || !bucket || !endpoint) {
  console.warn("Konfigurasi Cloudflare R2 belum lengkap.");
}

export const r2 = new S3Client({
  region: "auto",
  endpoint,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || "missing",
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "missing",
  },
});

export function r2Bucket() {
  if (!bucket) throw new Error("R2_BUCKET_NAME belum dikonfigurasi.");
  return bucket;
}

export function r2ObjectKey(datasetId: string, photoId: string, filename: string) {
  const safe = filename.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "foto";
  return `datasets/${datasetId}/gallery/${photoId}-${safe}`;
}

export async function putR2Object(key: string, body: Uint8Array, contentType: string) {
  await r2.send(new PutObjectCommand({ Bucket: r2Bucket(), Key: key, Body: body, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }));
}

export async function getR2Object(key: string) {
  return r2.send(new GetObjectCommand({ Bucket: r2Bucket(), Key: key }));
}

export async function deleteR2Object(key: string) {
  await r2.send(new DeleteObjectCommand({ Bucket: r2Bucket(), Key: key }));
}
