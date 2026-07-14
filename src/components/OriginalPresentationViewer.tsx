import { useState } from "react";
import { documentApi } from "../api/client";

function isPubliclyReachable(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "::1") return false;
    // RFC1918 private ranges and link-local — Office's viewer can't reach these either.
    if (/^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^169\.254\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function driveEmbedUrl(driveViewLink: string): string | null {
  const match = driveViewLink.match(/\/d\/([^/]+)/);
  if (!match) return null;
  // Always use Drive's generic file previewer, not the Slides presentation-mode embed
  // (docs.google.com/presentation/d/{id}/embed). The Slides embed only works for files
  // Drive has actually converted to a native Slides doc (mimeType
  // application/vnd.google-apps.presentation) — uploaded .pptx files often stay as raw
  // Office binaries that Slides can *open* but not embed that way, and it fails with an
  // in-frame "Google Docs encountered an error" page that our onError handler can't catch
  // (the iframe itself loads fine at the HTTP level; only the content inside errors out).
  // The generic previewer reliably handles both native and raw files.
  return `https://drive.google.com/file/d/${match[1]}/preview`;
}

export default function OriginalPresentationViewer({
  fileName,
  driveViewLink,
}: {
  fileName: string;
  driveViewLink: string | null;
}) {
  const [embedFailed, setEmbedFailed] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const fileUrl = documentApi.contentUrl(fileName);

  // Google Drive's preview embed works from anywhere (including localhost), since the
  // iframe's src is always a public drive.google.com URL — no reachability check needed.
  const driveEmbed = driveViewLink ? driveEmbedUrl(driveViewLink) : null;
  const officeEmbeddable = !driveEmbed && isPubliclyReachable(fileUrl);
  const embedSrc = driveEmbed
    ?? (officeEmbeddable ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}` : null);
  const canEmbed = !!embedSrc && !embedFailed;

  return (
    <div className="original-deck-theater">
      <div className="original-deck-theater-header">
        <span className="original-deck-filename">{fileName}</span>
        <a
          className="original-deck-open-link"
          href={driveViewLink ?? fileUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in new tab ↗
        </a>
      </div>

      {canEmbed ? (
        <div className="original-deck-stage">
          {!iframeLoaded && (
            <div className="original-deck-frame-loading">
              <div className="original-deck-spinner" />
              <p>Loading slides…</p>
            </div>
          )}
          <iframe
            title={`Original presentation: ${fileName}`}
            src={embedSrc}
            className="original-deck-frame"
            style={{ opacity: iframeLoaded ? 1 : 0 }}
            onLoad={() => setIframeLoaded(true)}
            onError={() => setEmbedFailed(true)}
            allow="autoplay"
          />
        </div>
      ) : (
        <p className="original-deck-fallback">
          In-page preview isn't available right now — use "Open in new tab" above to view the file with all images,
          video, and layout intact.
        </p>
      )}
    </div>
  );
}
