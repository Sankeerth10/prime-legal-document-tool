import { PDFDocument } from "pdf-lib";
import { saveAs } from "file-saver";

export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
export const MAX_OCR_SIZE = 10 * 1024 * 1024; // 10 MB
export const ACCEPTED_PDF_TYPES = ["application/pdf"];
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png"];

export interface ValidationResult {
    valid: boolean;
    error?: string;
}

/**
 * Validate a file for size, type, and encryption status.
 */
export async function validatePDF(file: File): Promise<ValidationResult> {
    if (!ACCEPTED_PDF_TYPES.includes(file.type) && !file.name.toLowerCase().endsWith(".pdf")) {
        return { valid: false, error: `"${file.name}" is not a PDF file.` };
    }

    if (file.size > MAX_FILE_SIZE) {
        return {
            valid: false,
            error: `"${file.name}" exceeds the 20 MB size limit (${formatFileSize(file.size)}).`,
        };
    }

    // Check for encryption
    try {
        const buffer = await file.arrayBuffer();
        await PDFDocument.load(buffer, { ignoreEncryption: false });
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes("encrypt")) {
            return { valid: false, error: `"${file.name}" is password-protected and cannot be processed.` };
        }
        return { valid: false, error: `"${file.name}" appears to be corrupted or unreadable.` };
    }

    return { valid: true };
}

export function validateImageFile(file: File): ValidationResult {
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        return { valid: false, error: `"${file.name}" is not a supported image format. Use JPG or PNG.` };
    }
    if (file.size > MAX_OCR_SIZE) {
        return {
            valid: false,
            error: `"${file.name}" exceeds the 10 MB size limit for OCR (${formatFileSize(file.size)}).`,
        };
    }
    return { valid: true };
}

/**
 * Format bytes into human-readable size.
 */
export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Revoke an object URL and clear memory.
 */
export function cleanupBlob(url: string | null) {
    if (url) {
        URL.revokeObjectURL(url);
    }
}

// --- DOWNLOAD VERSION: V5 ---
/**
 * Trigger a file download using a robust manual anchor-tag mechanism with V5 refinements.
 * Version 5 specifically:
 * 1. Disables cleanup revocation entirely to prevent browsers from losing the filename.
 * 2. Uses an explicit MouseEvent click (more robust than element.click()).
 */
export function downloadBlob(blob: Blob, filename: string) {
    if (typeof window === "undefined") return;

    const VERSION = "V5-RELIABLE-LINK";
    console.log(`[Download ${VERSION}] Starting for: ${filename} (${formatFileSize(blob.size)})`);

    try {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = filename;
        link.style.display = "none";
        link.setAttribute("target", "_blank"); // Sometimes helps Safari

        document.body.appendChild(link);

        console.log(`[Download ${VERSION}] Triggering MouseEvent for: ${filename}`);

        // Use a real MouseEvent to simulate a user click
        const clickEvent = new MouseEvent("click", {
            view: window,
            bubbles: true,
            cancelable: true
        });

        link.dispatchEvent(clickEvent);

        // NOTE: We are NOT revoking the URL or removing the link immediately.
        // In a static local environment, this is safer for troubleshooting.
        console.log(`[Download ${VERSION}] Triggered. No cleanup performed (Manual removal only).`);

    } catch (err) {
        console.error(`[Download ${VERSION}] Critical error:`, err);
    }
}
