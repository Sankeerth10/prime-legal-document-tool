"use client";

import { useState, useRef, useEffect } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { Document, Packer, Paragraph, TextRun } from "docx";

import FileUpload, { FileListDisplay } from "@/components/FileUpload";
import ProgressBar from "@/components/ProgressBar";
import ErrorMessage from "@/components/ErrorMessage";
import { validateImageFile, validatePDF, downloadBlob } from "@/lib/pdf-utils";
import { ocrWorker } from "@/lib/ocr-worker";

const LANGUAGES = [
    { code: "eng", name: "English" },
    { code: "spa", name: "Spanish" },
    { code: "fra", name: "French" },
    { code: "deu", name: "German" },
];

// Tell pdf.js where to find its worker
pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";

export default function OcrPage() {
    const [file, setFile] = useState<File | null>(null);
    const [language, setLanguage] = useState("eng");

    const [isProcessing, setIsProcessing] = useState(false);
    const [progressLabel, setProgressLabel] = useState("");
    const [progressPercent, setProgressPercent] = useState<number | undefined>(undefined);

    const [extractedText, setExtractedText] = useState("");
    const [error, setError] = useState<string | null>(null);

    const cancelRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        return () => {
            // Cleanup on unmount
            if (cancelRef.current) cancelRef.current();
        };
    }, []);

    const handleFile = async (files: File[]) => {
        if (files.length === 0) return;
        const selected = files[0];

        setError(null);
        setFile(null);
        setExtractedText("");

        if (selected.type.includes("pdf")) {
            const validation = await validatePDF(selected);
            if (!validation.valid) {
                setError(validation.error!);
                return;
            }
        } else {
            const validation = validateImageFile(selected);
            if (!validation.valid) {
                setError(validation.error!);
                return;
            }
        }

        setFile(selected);
    };

    const handleOcr = async () => {
        if (!file) return;

        setError(null);
        setIsProcessing(true);
        setExtractedText("");
        setProgressLabel("Preparing...");
        setProgressPercent(undefined);

        let objectUrlToCleanup: string | null = null;
        let text = "";

        try {
            // 1. If PDF, render the first page to an image. (Basic scope for now)
            // Multiple pages OCR is highly intensive, PRD: "OCR Image and Scanned PDF" -> usually single docs.
            // We will render the first page to a high-res JPG for OCR.
            let imageUrl = "";

            if (file.type.includes("pdf")) {
                setProgressLabel("Rendering PDF page to image...");
                const buffer = await file.arrayBuffer();
                const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
                const pdfDoc = await loadingTask.promise;
                const page = await pdfDoc.getPage(1);

                // Render at 2x scale for better OCR accuracy
                const viewport = page.getViewport({ scale: 2.0 });
                const canvas = document.createElement("canvas");
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                const context = canvas.getContext("2d")!;

                await page.render({ canvasContext: context, viewport }).promise;
                imageUrl = canvas.toDataURL("image/jpeg", 1.0);
            } else {
                imageUrl = URL.createObjectURL(file);
                objectUrlToCleanup = imageUrl;
            }

            // 2. Run OCR via Web Worker
            setProgressLabel("Loading optical character recognition engine...");

            const { promise, cancel } = ocrWorker({
                imageUrl,
                language,
                onProgress: (p) => {
                    if (p.status === "recognizing text") {
                        setProgressLabel("Extracting text...");
                        setProgressPercent(p.progress * 100);
                    } else {
                        setProgressLabel(p.status + "...");
                    }
                },
            });

            cancelRef.current = cancel;
            text = await promise;

            setExtractedText(text);
            if (!text.trim()) {
                setError("No text could be identified in the document.");
            }

        } catch (err: unknown) {
            if (err instanceof Error && err.message === "Cancelled") {
                setError("Text extraction was cancelled.");
            } else {
                console.error(err);
                setError("Failed to extract text. The image quality might be too low.");
            }
        } finally {
            setIsProcessing(false);
            setProgressLabel("");
            setProgressPercent(undefined);
            cancelRef.current = null;
            if (objectUrlToCleanup) URL.revokeObjectURL(objectUrlToCleanup);
        }
    };

    const handleCancel = () => {
        if (cancelRef.current) {
            cancelRef.current();
        }
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(extractedText);
            alert("Text copied to clipboard!");
        } catch (err) {
            console.error(err);
            alert("Failed to copy text. Please try selecting and copying manually.");
        }
    };

    const handleDownloadDocx = async () => {
        if (!extractedText || !file) return;

        const doc = new Document({
            sections: [{
                properties: {},
                children: extractedText.split('\n').map(line =>
                    new Paragraph({ children: [new TextRun({ text: line, size: 24 })] })
                ),
            }],
        });

        const blob = await Packer.toBlob(doc);

        const baseName = file.name.includes(".")
            ? file.name.substring(0, file.name.lastIndexOf("."))
            : file.name;
        const filename = `${baseName}_extracted.docx`;

        downloadBlob(blob, filename);
    };

    return (
        <div className="container animate-fade-in" style={styles.container}>
            <header style={styles.header}>
                <h1 style={styles.title}>OCR — Extract Text</h1>
                <p style={styles.subtitle}>
                    Extract text from images (JPG, PNG) or scanned PDFs using Optical Character Recognition.
                </p>
            </header>

            {error && (
                <div style={{ marginBottom: "1.5rem" }}>
                    <ErrorMessage message={error} onDismiss={() => setError(null)} />
                </div>
            )}

            {!file ? (
                <FileUpload
                    accept="image/jpeg, image/png, application/pdf"
                    onFiles={handleFile}
                    label="Select or drag an image or scanned PDF here"
                    maxSizeMB={10}
                />
            ) : (
                <div className="card" style={{ padding: 0 }}>
                    <div style={styles.padWrap}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
                            <FileListDisplay files={[file]} onRemove={() => { setFile(null); setExtractedText(""); }} />

                            {!isProcessing && !extractedText && (
                                <div style={styles.langSelect}>
                                    <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>Language:</label>
                                    <select
                                        value={language}
                                        onChange={(e) => setLanguage(e.target.value)}
                                        style={styles.select}
                                    >
                                        {LANGUAGES.map(l => (
                                            <option key={l.code} value={l.code}>{l.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </div>

                        {extractedText && (
                            <div style={styles.resultBox} className="animate-fade-in">
                                <textarea
                                    style={styles.textarea}
                                    value={extractedText}
                                    onChange={(e) => setExtractedText(e.target.value)}
                                    placeholder="Extracted text will appear here..."
                                />
                            </div>
                        )}
                    </div>

                    <div style={styles.actionsBox}>
                        <div style={{ flex: 1, minWidth: 200 }}>
                            {isProcessing && <ProgressBar percent={progressPercent} label={progressLabel} />}
                        </div>

                        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                            {isProcessing ? (
                                <button className="btn btn-danger" onClick={handleCancel}>
                                    Cancel
                                </button>
                            ) : extractedText ? (
                                <>
                                    <button className="btn btn-outline" onClick={handleCopy}>
                                        Copy Text
                                    </button>
                                    <button className="btn btn-primary" onClick={handleDownloadDocx}>
                                        Download as DOCX
                                    </button>
                                </>
                            ) : (
                                <button className="btn btn-primary" onClick={handleOcr}>
                                    Extract Text
                                </button>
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
        maxWidth: 800,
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
    langSelect: {
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        backgroundColor: "var(--color-surface-alt)",
        padding: "0.5rem 1rem",
        borderRadius: "var(--radius-md)",
    },
    select: {
        border: "none",
        background: "transparent",
        fontSize: "0.9rem",
        outline: "none",
        cursor: "pointer",
    },
    resultBox: {
        marginTop: "1.5rem",
    },
    textarea: {
        width: "100%",
        minHeight: 300,
        padding: "1rem",
        borderRadius: "var(--radius-md)",
        border: "1px solid var(--color-border)",
        fontSize: "0.95rem",
        fontFamily: "var(--font-geist-sans)",
        lineHeight: 1.6,
        resize: "vertical" as const,
        backgroundColor: "var(--color-surface)",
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
