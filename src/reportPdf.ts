import type { AnalysisResult, SourceType } from "./types";

interface ReportData {
  result: AnalysisResult;
  message: string;
  source: SourceType;
  analyzedAt: string;
}

function pdfText(value: string): string {
  return value
    .replace(/[^\x20-\x7E]/g, (character) => character === "\n" ? "\n" : "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(value: string, width = 88): string[] {
  const lines: string[] = [];
  for (const paragraph of value.replace(/\r/g, "").split("\n")) {
    if (!paragraph.trim()) {
      lines.push("");
      continue;
    }
    const words = paragraph.trim().split(/\s+/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (candidate.length <= width) {
        line = candidate;
      } else {
        if (line) lines.push(line);
        if (word.length <= width) {
          line = word;
        } else {
          for (let index = 0; index < word.length; index += width) {
            lines.push(word.slice(index, index + width));
          }
          line = "";
        }
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function makePdf(pages: string[][]): Blob {
  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";

  const pageIds = pages.map((_, index) => 4 + index * 2);
  const contentIds = pages.map((_, index) => 5 + index * 2);
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  pages.forEach((lines, index) => {
    const pageId = pageIds[index];
    const contentId = contentIds[index];
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`;

    const streamLines = [
      "BT",
      "/F1 11 Tf",
      "0.12 0.12 0.12 rg",
    ];
    let y = 792;
    lines.forEach((line, lineIndex) => {
      streamLines.push(`1 0 0 1 50 ${y} Tm (${pdfText(line)}) Tj`);
      y -= lineIndex === 0 ? 25 : 16;
    });
    streamLines.push("ET");
    const stream = streamLines.join("\n");
    objects[contentId] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  const maxObjectId = objects.length - 1;
  for (let id = 1; id <= maxObjectId; id++) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${maxObjectId + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let id = 1; id <= maxObjectId; id++) {
    pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${maxObjectId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

export function downloadAnalysisReport({ result, message, source, analyzedAt }: ReportData): void {
  const confidence = result.confidence !== null
    ? `${result.confidence}%`
    : result.confidenceLevel
      ? result.confidenceLevel.charAt(0).toUpperCase() + result.confidenceLevel.slice(1)
      : "Unavailable";
  const date = analyzedAt ? new Date(analyzedAt).toLocaleString() : new Date().toLocaleString();
  const heading = result.classification === "SAFE"
    ? "No clear warning signs"
    : result.classification === "SUSPICIOUS"
      ? "Potential scam detected"
      : "Unable to confidently assess";

  const lines = [
    "SCAMGUARD - MESSAGE ANALYSIS REPORT",
    "",
    `Classification: ${result.classification}`,
    `Assessment: ${heading}`,
    `Confidence: ${confidence}`,
    `Source: ${source}`,
    `Analyzed: ${date}`,
    "",
    "WHAT THIS MEANS",
    ...wrapText(result.explanation),
    "",
    "RECOMMENDED RESPONSE",
    ...wrapText(result.reply),
    "",
    `DETECTED INDICATORS (${result.indicators.length})`,
    ...(result.indicators.length ? result.indicators.flatMap((indicator) => ["- " + indicator]) : ["No specific indicators were returned."]),
    "",
    "ANALYZED MESSAGE",
    ...wrapText(message, 88),
    "",
    "PRIVACY NOTE",
    "This PDF was generated locally in your browser. It contains the analyzed message.",
    "",
    "IMPORTANT",
    "This report is for awareness only and is not a definitive scam determination.",
    "Verify unexpected requests independently. Never share passwords, verification codes, or payment details.",
  ];

  const pages: string[][] = [];
  for (let index = 0; index < lines.length; index += 46) {
    pages.push(lines.slice(index, index + 46));
  }

  const url = URL.createObjectURL(makePdf(pages));
  const link = document.createElement("a");
  const filename = `scamguard-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
