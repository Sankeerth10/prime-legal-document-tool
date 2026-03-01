/**
 * Parses a page range string like "1-3, 5, 7-9" into an ascending array of unique, 0-indexed page numbers.
 */
export function parsePageRange(input: string, totalPages: number): number[] {
    const pages = new Set<number>();
    const parts = input.split(",").map((s) => s.trim()).filter(Boolean);

    for (const part of parts) {
        if (part.includes("-")) {
            const [startStr, endStr] = part.split("-");
            const start = parseInt(startStr, 10);
            const end = parseInt(endStr, 10);

            if (isNaN(start) || isNaN(end) || start < 1 || end < start || start > totalPages || end > totalPages) {
                throw new Error(`Invalid range: "${part}". Must be between 1 and ${totalPages}.`);
            }

            for (let i = start; i <= end; i++) {
                pages.add(i - 1); // 0-indexed for pdf-lib
            }
        } else {
            const pageNum = parseInt(part, 10);
            if (isNaN(pageNum) || pageNum < 1 || pageNum > totalPages) {
                throw new Error(`Invalid page number: "${part}". Must be between 1 and ${totalPages}.`);
            }
            pages.add(pageNum - 1); // 0-indexed for pdf-lib
        }
    }

    return Array.from(pages).sort((a, b) => a - b);
}
