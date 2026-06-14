export const MEDIA_MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;
export const MEDIA_UPLOAD_SIGN_LIMIT_PER_MINUTE = 30;
export const MEDIA_UPLOAD_SIGN_WINDOW_MS = 60_000;

export const MEDIA_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif"
] as const;

export const MEDIA_ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "avif"] as const;
export const MEDIA_SAFE_TRANSFORMATION = "c_limit,w_2400,h_2400,q_auto:good,f_auto";

export const UPLOAD_SIGNATURE_TTL_SECONDS = 90;
