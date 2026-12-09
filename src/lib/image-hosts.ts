/**
 * Approved external HTTPS hostnames for Next.js <Image> and menu item validation.
 *
 * Local relative paths (e.g. "/images/dish-placeholder.svg") are always allowed.
 * Cloudinary secure_url images are delivered from this exact hostname. Keep this
 * allowlist narrow so next.config.ts and Zod validation stay in sync.
 */
export const APPROVED_IMAGE_HOSTS: readonly string[] = [
  "res.cloudinary.com",
];

export function isAllowedImageUrl(value: string): boolean {
  if (value === "") {
    return true;
  }

  // Allow local relative paths, but block protocol-relative URLs ("//...")
  if (value.startsWith("/") && !value.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      APPROVED_IMAGE_HOSTS.includes(parsed.hostname)
    );
  } catch {
    return false;
  }
}
