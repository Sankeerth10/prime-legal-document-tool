"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import FileUpload, { FileListDisplay } from "@/components/FileUpload";
import ProgressBar from "@/components/ProgressBar";
import ErrorMessage from "@/components/ErrorMessage";
import DownloadButton from "@/components/DownloadButton";
import { validatePDF, downloadBlob } from "@/lib/pdf-utils";
import { parsePageRange } from "@/lib/page-range-parser";

type SplitMode = "extract" | "range";

export default function SplitPage() {
    const [file, setFile] = useState<File | null>(null);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [originalPdfBytes, setOriginalPdfBytes] = useState<ArrayBuffer | null>(null);

    const [mode, setMode] = useState<SplitMode>("range");
    const [rangeInput, setRangeInput] = useState("");

    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFile = async (files: File[]) => {
        if (files.length === 0) return;
        const selected = files[0];

        setError(null);
        setFile(null);
        setTotalPages(0);
        setOriginalPdfBytes(null);

        const validation = await validatePDF(selected);
        if (!validation.valid) {
            setError(validation.error!);
            return;
        }

        try {
            setIsProcessing(true);
            const buffer = await selected.arrayBuffer();
            const pdf = await PDFDocument.load(buffer, { ignoreEncryption: false });
            setTotalPages(pdf.getPageCount());
            setOriginalPdfBytes(buffer);
            setFile(selected);
        } catch (err) {
            console.error(err);
            setError("Failed to read PDF. It might be corrupted or encrypted.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSplit = async () => {
        if (!file || !originalPdfBytes) return;

        setError(null);
        setIsProcessing(true);

        try {
            let pagesToExtract: number[] = [];

            try {
                if (mode === "range") {
                    pagesToExtract = parsePageRange(rangeInput, totalPages);
                    if (pagesToExtract.length === 0) throw new Error("Please enter a valid page range.");
                } else {
                    // 'extract' mode extracts all pages by default if we implement one-file per page,
                    // but basic requirement: user enters range, we return 1 PDF with those pages.
                    // Wait, the PRD says: "Extract specific pages / Split by page range".
                    // "Extract specific pages" just means "1, 3, 5" vs "1-3". Our parser handles both!
                    pagesToExtract = parsePageRange(rangeInput, totalPages);
                    if (pagesToExtract.length === 0) throw new Error("Please enter a valid page range.");
                }
            } catch (err: unknown) {
                const msg = err instanceof Error ? err.message : String(err);
                setError(msg);
                setIsProcessing(false);
                return;
            }

            const sourcePdf = await PDFDocument.load(originalPdfBytes);
            const newPdf = await PDFDocument.create();

            const copiedPages = await newPdf.copyPages(sourcePdf, pagesToExtract);
            copiedPages.forEach((page) => newPdf.addPage(page));

            const watermarkedBytes = await newPdf.save();
            const blob = new Blob([watermarkedBytes as any], { type: "application/pdf" });

            downloadBlob(blob, `${file.name.replace(".pdf", "")}_extracted.pdf`);

        } catch (err) {
            console.error(err);
            setError("Failed to split PDF. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="container animate-fade-in" style={styles.container}>
            <header style={styles.header}>
                <h1 style={styles.title}>Split PDF</h1>
                <p style={styles.subtitle}>Extract specific pages or a page range from your PDF.</p>
            </header>

            {error && (
                <div style={{ marginBottom: "1.5rem" }}>
                    <ErrorMessage message={error} onDismiss={() => setError(null)} />
                </div>
            )}

            {!file ? (
                <FileUpload
                    accept="application/pdf"
                    onFiles={handleFile}
                    label="Select or drag a PDF here"
                />
            ) : (
                <div className="card" style={{ padding: 0 }}>
                    <div style={styles.padWrap}>
                        <FileListDisplay files={[file]} onRemove={() => setFile(null)} />

                        <div style={styles.infoBox}>
                            <strong>Document details:</strong> {totalPages} pages detected.
                        </div>

                        <div style={styles.controlGroup}>
                            <label style={styles.label}>
                                Pages to extract (e.g. 1-3, 5, 8-10):
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. 1-3, 5"
                                value={rangeInput}
                                onChange={(e) => setRangeInput(e.target.value)}
                                style={styles.input}
                                disabled={isProcessing}
                            />
                            <p style={styles.helperText}>
                                The new PDF will contain only the pages you specify above.
                            </p>
                        </div>
                    </div>

                    <div style={styles.actionsBox}>
                        <div style={{ flex: 1 }}>
                            {isProcessing ? <ProgressBar /> : null}
                        </div>

                        <div style={{ display: "flex", gap: "1rem" }}>
                            <button
                                className="btn btn-outline"
                                onClick={() => setFile(null)}
                                disabled={isProcessing}
                            >
                                Cancel
                            </button>
                            <DownloadButton
                                onClick={handleSplit}
                                label="Split & Download"
                                disabled={isProcessing || !rangeInput.trim()}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    container: {
        maxWidth: 700,
        padding: "3rem 1.5rem",
    },
    header: {
        textAlign: "center" as const,
        marginBottom: "2.5rem",
    },
    title: {
        fontSize: "2rem",
        margin: "0 0 0.5rem",
    },
    subtitle: {
        color: "var(--color-text-muted)",
        margin: 0,
    },
    padWrap: {
        padding: "1.5rem",
    },
    infoBox: {
        backgroundColor: "var(--color-success-bg)",
        border: "1px solid var(--color-success)",
        color: "var(--color-text)",
        padding: "0.875rem 1rem",
        borderRadius: "var(--radius-md)",
        marginTop: "1.5rem",
        fontSize: "0.938rem",
    },
    controlGroup: {
        marginTop: "1.5rem",
    },
    label: {
        display: "block",
        fontWeight: 600,
        marginBottom: "0.5rem",
        fontSize: "0.938rem",
    },
    input: {
        width: "100%",
        padding: "0.75rem 1rem",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        fontSize: "1rem",
        outline: "none",
        transition: "border-color 150ms ease",
        fontFamily: "inherit",
    },
    helperText: {
        margin: "0.375rem 0 0",
        fontSize: "0.85rem",
        color: "var(--color-text-muted)",
    },
    actionsBox: {
        padding: "1.5rem",
        backgroundColor: "var(--color-surface-alt)",
        borderTop: "1px solid var(--color-border)",
        borderBottomLeftRadius: "var(--radius-lg)",
        borderBottomRightRadius: "var(--radius-lg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1.5rem",
    },
};
