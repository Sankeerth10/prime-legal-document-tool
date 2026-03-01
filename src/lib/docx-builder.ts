import { Document, Packer, Paragraph, TextRun } from "docx";
import { downloadBlob } from "./pdf-utils";

export interface PageTextData {
    pageNumber: number;
    textParams: Array<{ str: string; dir: string; width: number; height: number; transform: number[]; fontName: string; hasEOL: boolean }>;
}

export async function convertPdfToDocx(
    pagesData: PageTextData[],
    filename: string = "converted_document.docx",
    onProgress?: (percent: number) => void
): Promise<void> {

    const docParagraphs: Paragraph[] = [];
    const totalPages = pagesData.length;

    for (let i = 0; i < totalPages; i++) {
        const page = pagesData[i];

        // Group text items by roughly their Y coordinate to form paragraphs
        // The transform matrix array [0,1,2,3,4,5], index 5 is the Y coordinate in pdf.js

        // Simplistic grouping algorithm intended for text-only layout extraction
        const thresholdY = 5; // Pixel threshold to consider items on the same line

        const lines: { y: number; text: string }[] = [];

        for (const item of page.textParams) {
            if (!item.str.trim() && !item.hasEOL) continue;

            const y = item.transform[5];
            const existingLine = lines.find((l) => Math.abs(l.y - y) <= thresholdY);

            if (existingLine) {
                // Appending text on the same line
                existingLine.text += (existingLine.text.endsWith(" ") ? "" : " ") + item.str;
            } else {
                // New line
                lines.push({ y, text: item.str });
            }
        }

        // Sort lines by Y descending (PDF coordinates usually have Y=0 at bottom)
        lines.sort((a, b) => b.y - a.y);

        // Add lines to the DOCX paragraph array
        for (const line of lines) {
            if (!line.text.trim()) continue;
            docParagraphs.push(
                new Paragraph({
                    children: [
                        new TextRun({
                            text: line.text.trim(),
                            size: 24, // 12pt
                        }),
                    ],
                })
            );
        }

        // Page break after each page except the last
        if (i < totalPages - 1) {
            docParagraphs.push(
                new Paragraph({
                    pageBreakBefore: true,
                })
            );
        }

        if (onProgress) {
            onProgress(Math.round(((i + 1) / totalPages) * 100));
        }
    }

    // Generate Document
    const doc = new Document({
        sections: [
            {
                properties: {},
                children: docParagraphs,
            },
        ],
    });

    console.log(`Finalizing DOCX generation for: ${filename}`);
    const blob = await Packer.toBlob(doc);
    downloadBlob(blob, filename);
}
