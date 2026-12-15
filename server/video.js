import { issueSignedToken, presignUrl } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { env } from "node:process";
import { check } from "./orders.js";
const folder = (env.VERCEL_ENV === "production" ? "live/" : "preview/") + "videos/";
export async function videoUpload(type) {
  check(["video/mp4", "video/webm"].includes(type), "Usa un video MP4 o WebM.");
  const id = randomUUID() + "." + type.split("/")[1];
  const pathname = folder + id;
  const limits = { allowedContentTypes: [type], maximumSizeInBytes: 60 * 1024 * 1024 };
  const signed = await issueSignedToken({
    pathname,
    operations: ["put"],
    ...limits,
    validUntil: Date.now() + 900000,
  });
  const { presignedUrl } = await presignUrl(signed, {
    operation: "put",
    access: "private",
    pathname,
    ...limits,
    allowOverwrite: false,
    addRandomSuffix: false,
  });
  return { presignedUrl, url: "/api/shop?op=video&id=" + id };
}
export async function videoLink(id) {
  check(typeof id === "string" && /^[a-f0-9-]{36}\.(mp4|webm)$/.test(id));
  const pathname = folder + id;
  const signed = await issueSignedToken({
    pathname,
    operations: ["get"],
    validUntil: Date.now() + 3600000,
  });
  const { presignedUrl } = await presignUrl(signed, { operation: "get", access: "private", pathname });
  return presignedUrl;
}
