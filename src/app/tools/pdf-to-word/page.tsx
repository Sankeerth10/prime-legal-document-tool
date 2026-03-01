"use client";

import { useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import FileUpload, { FileListDisplay } from "@/components/FileUpload";
import ProgressBar from "@/components/ProgressBar";
import ErrorMessage from "@/components/ErrorMessage";
import DownloadButton from "@/components/DownloadButton";
import { validatePDF } from "@/lib/pdf-utils";
import { convertPdfToDocx, PageTextData } from "@/lib/docx-builder";
import Link from "next/link";
import { PDFDocument } from "pdf-lib";

// Tell pdf.js where to find its worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";

export default function PdfToWordPage() {
    const [file, setFile] = useState<File | null>(null);
    const [originalBytes, setOriginalBytes] = useState<ArrayBuffer | null>(null);

    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [progressLabel, setProgressLabel] = useState("Extracting text...");
    const [error, setError] = useState<string | null>(null);
    const [noTextFound, setNoTextFound] = useState(false);
    const [isDone, setIsDone] = useState(false);

    const handleFile = async (files: File[]) => {
        if (files.length === 0) return;
        const selected = files[0];

        setError(null);
        setFile(null);
        setOriginalBytes(null);
        setNoTextFound(false);
        setIsDone(false);

        const validation = await validatePDF(selected);
        if (!validation.valid) {
            setError(validation.error!);
            return;
        }

        try {
            const buffer = await selected.arrayBuffer();

            // 1. Initial check with pdf-lib to catch encryption/corruption early
            try {
                await PDFDocument.load(buffer, { ignoreEncryption: false });
            } catch (err: any) {
                if (err.message?.toLowerCase().includes("encrypt")) {
                    setError("This PDF is password-protected and cannot be converted.");
                    return;
                }
                throw err;
            }

            // 2. Verify with PDF.js
            // We slice(0) to create a copy because getDocument detaches the buffer
            const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
            await loadingTask.promise;

            setOriginalBytes(buffer);
            setFile(selected);
        } catch (err) {
            console.error("PDF Read Error:", err);
            setError("Failed to read PDF. It might be corrupted or in an unsupported format.");
        }
    };

    const handleConvert = async () => {
        if (!file || !originalBytes) return;

        setError(null);
        setIsProcessing(true);
        setProgress(0);
        setProgressLabel("Reading PDF...");
        setNoTextFound(false);
        setIsDone(false);

        try {
            // Use a copy of the buffer to avoid detaching the one in state
            const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(originalBytes.slice(0)) });
            const pdfJsDoc = await loadingTask.promise;
            const numPages = pdfJsDoc.numPages;

            const pagesData: PageTextData[] = [];
            let totalExtractedLength = 0;

            setProgressLabel("Extracting text from pages...");

            for (let i = 1; i <= numPages; i++) {
                const page = await pdfJsDoc.getPage(i);
                const textContent = await page.getTextContent();

                const textParams = textContent.items.map((item: any) => ({
                    str: item.str,
                    dir: item.dir,
                    width: item.width,
                    height: item.height,
                    transform: item.transform,
                    fontName: item.fontName,
                    hasEOL: item.hasEOL,
                }));

                totalExtractedLength += textParams.reduce((acc, curr) => acc + curr.str.trim().length, 0);

                pagesData.push({
                    pageNumber: i,
                    textParams,
                });

                setProgress(Math.round((i / numPages) * 50)); // Text extraction is first 50%
            }

            if (totalExtractedLength < 50) { // If very little text is found
                setNoTextFound(true);
                setIsProcessing(false);
                return;
            }

            setProgressLabel("Generating Word document...");

            const outputFilename = file.name.toLowerCase().endsWith(".pdf")
                ? file.name.substring(0, file.name.length - 4) + ".docx"
                : file.name + ".docx";

            await convertPdfToDocx(pagesData, outputFilename, (p) => {
                setProgress(50 + (p / 2)); // Document generation is next 50%
            });

            setProgress(100);
            setProgressLabel("Conversion complete!");
            setIsDone(true);

            setTimeout(() => {
                setIsProcessing(false);
            }, 1000);

        } catch (err) {
            console.error(err);
            setError("Conversion failed. The document might contain complex layouts or secure elements.");
            setIsProcessing(false);
        }
    };

    return (
        <div className="container animate-fade-in" style={styles.container}>
            <header style={styles.header}>
                <h1 style={styles.title}>PDF to Word</h1>
                <p style={styles.subtitle}>
                    Extract text from PDFs into an editable Word document (.docx).<br />
                    <em>Note: This tool extracts text structure but does not preserve complex styling or images.</em>
                </p>
            </header>

            {error && (
                <div style={{ marginBottom: "1.5rem" }}>
                    <ErrorMessage message={error} onDismiss={() => setError(null)} />
                </div>
            )}

            {noTextFound && (
                <div style={{ marginBottom: "1.5rem" }}>
                    <div style={styles.warningBox}>
                        <h3 style={{ margin: "0 0 0.5rem" }}>No extractable text found</h3>
                        <p style={{ margin: 0, fontSize: "0.95rem" }}>
                            This PDF appears to be a scanned document or an image. To convert it to text, please use our OCR tool instead.
                        </p>
                        <Link href="/tools/ocr" className="btn btn-primary" style={{ marginTop: "1rem", display: "inline-flex" }}>
                            Go to OCR Tool
                        </Link>
                    </div>
                </div>
            )}

            {!file ? (
                <FileUpload
                    accept="application/pdf"
                    onFiles={handleFile}
                    label="Select or drag a text-based PDF here"
                />
            ) : (
                <div className="card" style={{ padding: 0 }}>
                    <div style={styles.padWrap}>
                        <FileListDisplay files={[file]} onRemove={() => setFile(null)} />

                        {isDone && (
                            <div style={styles.successBox}>
                                ✅ Success! Your document was converted and downloaded.
                            </div>
                        )}
                    </div>

                    <div style={styles.actionsBox}>
                        <div style={{ flex: 1, minWidth: 200 }}>
                            {isProcessing && <ProgressBar percent={progress} label={progressLabel} />}
                        </div>

                        <div style={{ display: "flex", gap: "1rem" }}>
                            <button
                                className="btn btn-outline"
                                onClick={() => { setFile(null); setIsDone(false); setNoTextFound(false); }}
                                disabled={isProcessing}
                            >
                                {isDone ? "Convert Another" : "Cancel"}
                            </button>

                            {!isDone && (
                                <DownloadButton
                                    onClick={handleConvert}
                                    label="Convert to Word"
                                    disabled={isProcessing}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    container: {
        maxWidth: 750,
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
        lineHeight: 1.5,
    },
    padWrap: {
        padding: "1.5rem",
    },
    warningBox: {
        backgroundColor: "var(--color-warning-bg)",
        border: "1px solid var(--color-warning)",
        padding: "1.5rem",
        borderRadius: "var(--radius-md)",
        textAlign: "center" as const,
    },
    successBox: {
        backgroundColor: "var(--color-success-bg)",
        border: "1px solid var(--color-success)",
        color: "var(--color-text)",
        padding: "1rem",
        borderRadius: "var(--radius-md)",
        marginTop: "1.5rem",
        fontWeight: 500,
        textAlign: "center" as const,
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
        flexWrap: "wrap" as const,
    },
};
