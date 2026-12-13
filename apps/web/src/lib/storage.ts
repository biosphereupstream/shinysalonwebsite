import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let _s3: S3Client | null = null;

function getS3Client(): S3Client {
  if (!_s3) {
    _s3 = new S3Client({
      region: process.env.AWS_REGION || "ap-southeast-1",
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      credentials:
        process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
          ? {
              accessKeyId: process.env.AWS_ACCESS_KEY_ID,
              secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
            }
          : undefined,
    });
  }
  return _s3;
}

export async function uploadToNeonBucket(
  bucket: "site-assets" | "booking-attachments",
  key: string,
  file: File
): Promise<{ key: string; url: string }> {
  const s3 = getS3Client();
  const bytes = new Uint8Array(await file.arrayBuffer());

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: file.type || "application/octet-stream",
      CacheControl: bucket === "site-assets" ? "public, max-age=31536000, immutable" : undefined,
    })
  );

  if (bucket === "site-assets") {
    const endpoint = (process.env.AWS_ENDPOINT_URL_S3 || "").replace(/\/$/, "");
    const publicUrl = `${endpoint}/${bucket}/${key}`;
    return { key, url: publicUrl };
  }

  const signedUrl = await getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn: 3600 }
  );
  return { key, url: signedUrl };
}

export async function deleteFromNeonBucket(
  bucket: "site-assets" | "booking-attachments",
  key: string
): Promise<void> {
  if (!key) return;
  const s3 = getS3Client();
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
