const PDFJS_VERSION = "4.10.38";
const PDFJS_MODULE = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`;
let pdfjsPromise;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import(/* @vite-ignore */ PDFJS_MODULE).then(module => {
      module.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
      return module;
    }).catch(error => {
      pdfjsPromise = null;
      throw error;
    });
  }
  return pdfjsPromise;
}

export function cleanPageText(items) {
  const fragments = (items || [])
    .map(item => ({
      value: String(item.str || ""),
      y: Array.isArray(item.transform) && Number.isFinite(item.transform[5]) ? item.transform[5] : null,
      hasEOL: Boolean(item.hasEOL)
    }))
    .filter(item => item.value);

  let output = "";
  let previousY = null;
  for (const item of fragments) {
    const hasPosition = item.y !== null;
    const startsNewLine = output && hasPosition && previousY !== null && Math.abs(item.y - previousY) > 2.5;
    if (startsNewLine) output = output.trimEnd() + "\n";
    else if (output && !output.endsWith("\n") && !/\s$/.test(output)) output += " ";
    output += item.value;
    if (item.hasEOL) output = output.trimEnd() + "\n";
    previousY = hasPosition ? item.y : null;
  }

  return output
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function looksLikeHeading(line) {
  const value = line.trim();
  if (value.length < 3 || value.length > 100 || /^\d+$/.test(value)) return false;
  if (/^(page|stran)\s+\d+$/i.test(value)) return false;
  if (/^(chapter|poglavje|cap[ií]tulo|part|del|book|knjiga)\s+([\divxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(value)) return true;
  const letters = value.replace(/[^\p{L}]/gu, "");
  if (letters.length < 4) return false;
  const upper = letters.replace(/[^\p{Lu}]/gu, "").length;
  return upper / letters.length > 0.82 && value.split(/\s+/).length <= 12;
}

export function splitPdfIntoChapters(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n")
    .map(line => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);
  const sections = [];
  let current = { title: "Imported manuscript", lines: [] };

  for (const line of lines) {
    if (looksLikeHeading(line) && current.lines.join(" ").trim().length > 20) {
      sections.push(current);
      current = { title: line.replace(/^[\d.\s-]+/, "").slice(0, 140), lines: [] };
    } else if (looksLikeHeading(line) && current.lines.length === 0 && current.title === "Imported manuscript") {
      current.title = line.replace(/^[\d.\s-]+/, "").slice(0, 140);
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.length || !sections.length) sections.push(current);

  return sections
    .map((section, index) => ({
      id: `pdf-chapter-${index + 1}`,
      title: section.title || `Section ${index + 1}`,
      purpose: index === 0 ? "Imported from the original PDF. Review the structure and edit as needed." : "",
      draft: section.lines.join("\n").trim()
    }))
    .filter(chapter => chapter.draft);
}

export async function extractPdfBook(file) {
  if (!file || (!/\.pdf$/i.test(file.name || "") && file.type !== "application/pdf")) {
    return { ok: false, reason: "not-pdf" };
  }
  try {
    const pdfjs = await loadPdfJs();
    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjs.getDocument({ data, useSystemFonts: true });
    const document = await loadingTask.promise;
    try {
      const pages = [];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent();
        pages.push(cleanPageText(content.items));
        page.cleanup();
      }
      const text = pages.filter(Boolean).join("\n\n");
      if (text.replace(/\s/g, "").length < 40) {
        return { ok: false, reason: "no-text", pages: document.numPages };
      }
      const metadata = await document.getMetadata().catch(() => null);
      return {
        ok: true,
        title: String(metadata?.info?.Title || "").trim(),
        author: String(metadata?.info?.Author || "").trim(),
        pageCount: document.numPages,
        text,
        chapters: splitPdfIntoChapters(text)
      };
    } finally {
      await loadingTask.destroy();
    }
  } catch (error) {
    return {
      ok: false,
      reason: "extract-failed",
      message: error?.message || "The PDF could not be read."
    };
  }
}
