// What can be attached to a message or handout, and how a stored PDF is
// recognised and named. No database code here, so any component can use it.

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
// What a file picker offers.
export const ATTACHMENT_ACCEPT = [...IMAGE_TYPES, "application/pdf"].join(",");

export const isPdfPath = (path) => String(path ?? "").toLowerCase().endsWith(".pdf");

// The name to show for a stored PDF: "<id>-session-notes.pdf" -> "session-notes.pdf".
export function pdfName(path) {
  const last = String(path ?? "").split("/").pop();
  const name = last.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-?/i, "");
  return name.replace(/^\.pdf$/i, "") || "document.pdf";
}
