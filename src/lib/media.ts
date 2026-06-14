const ALLOWED_REMOTE_IMAGE_HOSTS = new Set([
  "res.cloudinary.com",
  "img.clerk.com",
  "images.clerk.dev",
  "www.gravatar.com",
  "localhost",
  "127.0.0.1"
]);

export function getRenderableImageSrc(src: string | null | undefined) {
  if (!src) return null;
  if (src.startsWith("/")) return src;

  try {
    const url = new URL(src);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (!ALLOWED_REMOTE_IMAGE_HOSTS.has(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function toAbsoluteImageUrl(src: string | null | undefined, baseUrl: string) {
  const renderable = getRenderableImageSrc(src);
  if (!renderable) return undefined;
  if (renderable.startsWith("/")) {
    return new URL(renderable, baseUrl).toString();
  }
  return renderable;
}
