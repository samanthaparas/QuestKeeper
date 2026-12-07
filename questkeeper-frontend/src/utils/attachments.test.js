import { describe, it, expect } from "vitest";
import { isPdfPath, pdfName } from "./attachments";

describe("attachments", () => {
  it("knows a PDF from a picture", () => {
    expect(isPdfPath("abc/def.PDF")).toBe(true);
    expect(isPdfPath("abc/def.png")).toBe(false);
    expect(isPdfPath(null)).toBe(false);
  });

  it("shows a PDF's own name without the storage id", () => {
    expect(pdfName("c1/0f8fad5b-d9cb-469f-a165-70867728950e-session-notes.pdf")).toBe("session-notes.pdf");
    expect(pdfName("c1/0f8fad5b-d9cb-469f-a165-70867728950e.pdf")).toBe("document.pdf");
  });
});
