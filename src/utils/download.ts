import { message } from "antd";

/**
 * Resolves a sensible download filename with extension preserved.
 */
export function buildPrefixedFilename(
  prefix: string,
  originalName?: string | null,
): string {
  const cleanName = originalName?.trim();
  if (!cleanName) return prefix;
  return `${prefix}-${cleanName}`;
}

function deriveFilename(url: string, fallbackName?: string): string {
  const urlPath = url.split("?")[0];
  const urlExtMatch = urlPath.match(/\.(png|jpe?g|webp|gif)$/i);
  const defaultExt = urlExtMatch ? urlExtMatch[0] : ".png";

  if (fallbackName && fallbackName.trim()) {
    const cleanFallback = fallbackName.trim();
    if (/\.(png|jpe?g|webp|gif)$/i.test(cleanFallback)) {
      return cleanFallback;
    }
    return `${cleanFallback}${defaultExt}`;
  }

  try {
    const pathname = new URL(url, window.location.origin).pathname;
    const base = pathname.split("/").pop();
    if (base && /\.[a-z0-9]{2,5}$/i.test(base)) {
      return base;
    }
  } catch {
    // Ignore URL parse error
  }

  return `urbanlens-photo${defaultExt}`;
}

/**
 * Downloads an image URL to the user's device, handling cross-origin URLs via blob fetch.
 */
export async function downloadImage(
  url: string,
  filename?: string,
): Promise<void> {
  if (!url) {
    message.warning("URL foto tidak tersedia");
    return;
  }

  const finalName = deriveFilename(url, filename);

  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  } catch {
    // Fallback for servers without CORS headers on static files
    const link = document.createElement("a");
    link.href = url;
    link.download = finalName;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
