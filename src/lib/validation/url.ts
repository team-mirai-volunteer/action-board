/**
 * URL validation utilities to prevent open redirect vulnerabilities
 */

/**
 * Validates if a URL is safe for redirection (relative paths only)
 * @param url - The URL to validate
 * @returns The validated URL if safe, null otherwise
 */
export function validateReturnUrl(
  url: string | undefined | null,
): string | null {
  if (!url) {
    return null;
  }

  // Remove any leading/trailing whitespace
  const trimmedUrl = url.trim();

  // Prevent DoS attacks by limiting URL length
  // Maximum URL length set to 2048 characters (common browser limit)
  if (trimmedUrl.length > 2048) {
    return null;
  }

  // Check for common bypass attempts
  if (
    trimmedUrl.includes("//") ||
    trimmedUrl.includes("\\") ||
    trimmedUrl.includes("%00") ||
    // biome-ignore lint/suspicious/noControlCharactersInRegex: 制御文字の検出が目的
    /[\u0000-\u001F\u007F]/.test(trimmedUrl) ||
    trimmedUrl.startsWith("javascript:") ||
    trimmedUrl.startsWith("data:") ||
    trimmedUrl.startsWith("vbscript:") ||
    trimmedUrl.startsWith("file:")
  ) {
    return null;
  }

  // Only allow relative URLs that start with /
  if (trimmedUrl.startsWith("/")) {
    // Ensure it's a valid path that stays on the same origin
    try {
      const base = "http://example.com";
      if (new URL(trimmedUrl, base).origin !== base) {
        return null;
      }
      return trimmedUrl;
    } catch {
      return null;
    }
  }

  // Reject everything else (including absolute URLs)
  return null;
}
