const PDFJS_VERSION = "6.5.438";
const MAX_EXTRACTED_CHARACTERS = 1400000;
let pdfJsPromise;

async function loadPdfJs() {
  if (!pdfJsPromise) {
    const baseUrl = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}`;
    pdfJsPromise = import(/* @vite-ignore */ `${baseUrl}/pdf.min.mjs`)
      .then(pdfjs => {
        pdfjs.GlobalWorkerOptions.workerSrc = `${baseUrl}/pdf.worker.min.mjs`;
        return pdfjs;
      })
      .catch(error => {
        pdfJsPromise = null;
        throw new Error("The PDF reading engine could not be loaded. Check your internet connection and try again.");
      });
  }
  return pdfJsPromise;
}

function cleanPageText(value) {
  return String(value || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractPageText(items) {
  let output = "";
  let previousY = null;
  for (const item of items || []) {
    if (typeof item.str !== "string" || !item.str) continue;
    const y = Array.isArray(item.transform) ? item.transform[5] : null;
    if (output && y !== null && previousY !== null && Math.abs(y - previousY) > 2.5) {
      output += "\n";
    } else if (output && !output.endsWith("\n") && !output.endsWith(" ")) {
      output += " ";
    }
    output += item.str;
    if (item.hasEOL && !output.endsWith("\n")) output += "\n";
    if (y !== null) previousY = y;
  }
  return cleanPageText(output);
}

function createChapter(title, draft, index) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `pdf-chapter-${Date.now()}-${index}`,
    title,
    purpose: "",
    draft
  };
}

function splitIntoChapters(text) {
  const lines = text.split("\n");
  const headingPattern = /^(?:(?:chapter|part|section)\s+(?:\d+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten)\b.*|\d{1,2}[.)]\s+[A-Z][^\n]{2,90})$/i;
  const headings = [];
  lines.forEach((line, index) => {
    const candidate = line.trim();
    if (candidate.length >= 4 && candidate.length <= 100 && headingPattern.test(candidate)) {
      headings.push({ index, title: candidate });
    }
  });

  if (headings.length < 2) {
    return [createChapter("Imported manuscript", text, 0)];
  }

  const chapters = [];
  const introduction = lines.slice(0, headings[0].index).join("\n").trim();
  if (introduction.length > 80) chapters.push(createChapter("Introduction", introduction, chapters.length));

  headings.forEach((heading, index) => {
    const end = headings[index + 1]?.index ?? lines.length;
    const draft = lines.slice(heading.index + 1, end).join("\n").trim();
    if (draft) chapters.push(createChapter(heading.title, draft, chapters.length));
  });

  return chapters.length ? chapters : [createChapter("Imported manuscript", text, 0)];
}

export async function importPdfAsChapters(file) {
  if (!file || !(file.type === "application/pdf" || file.name?.toLowerCase().endsWith(".pdf"))) {
    throw new Error("Choose a PDF file to import.");
  }
  if (file.size > 100 * 1024 * 1024) {
    throw new Error("This PDF is larger than 100 MB. Split it into smaller parts before importing.");
  }

  const pdfjs = await loadPdfJs();
  let pdf;
  try {
    pdf = await pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      isEvalSupported: false
    }).promise;

    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(extractPageText(content.items));
    }

    const text = pages.filter(Boolean).join("\n\n");
    if (!text.trim()) {
      throw new Error("No selectable text was found. This appears to be a scanned or image-only PDF. OCR support is not included yet; use a text-searchable PDF or prepare an OCR version first.");
    }
    if (text.length > MAX_EXTRACTED_CHARACTERS) {
      throw new Error("This PDF contains too much text for one browser-based manuscript import. Split it into smaller volumes and import them separately.");
    }

    const title = String(file.name || "Imported book").replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim() || "Imported book";
    return {
      title,
      chapters: splitIntoChapters(text),
      pageCount: pdf.numPages,
      extractedCharacters: text.length
    };
  } catch (error) {
    if (error?.message) throw error;
    throw new Error("The PDF could not be read. Check that the file is valid and not password-protected.");
  } finally {
    if (pdf) await pdf.destroy();
  }
}
