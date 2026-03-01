"use client";

import { useState } from "react";
import { PDFDocument, rgb, degrees, StandardFonts } from "pdf-lib";
import FileUpload, { FileListDisplay } from "@/components/FileUpload";
import ProgressBar from "@/components/ProgressBar";
import ErrorMessage from "@/components/ErrorMessage";
import DownloadButton from "@/components/DownloadButton";
import { validatePDF, downloadBlob } from "@/lib/pdf-utils";

type Position = "center" | "diagonal" | "footer";

export default function WatermarkPage() {
    const [file, setFile] = useState<File | null>(null);
    const [originalPdfBytes, setOriginalPdfBytes] = useState<ArrayBuffer | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [text, setText] = useState("CONFIDENTIAL");
    const [opacity, setOpacity] = useState(0.3);
    const [fontSize, setFontSize] = useState(48);
    const [position, setPosition] = useState<Position>("diagonal");

    const handleFile = async (files: File[]) => {
        if (files.length === 0) return;
        const selected = files[0];

        setError(null);
        setFile(null);
        setOriginalPdfBytes(null);

        const validation = await validatePDF(selected);
        if (!validation.valid) {
            setError(validation.error!);
            return;
        }

        try {
            setIsProcessing(true);
            const buffer = await selected.arrayBuffer();
            // Test parse to catch corruption early
            await PDFDocument.load(buffer, { ignoreEncryption: false });
            setOriginalPdfBytes(buffer);
            setFile(selected);
        } catch (err) {
            console.error(err);
            setError("Failed to read PDF. It might be corrupted or encrypted.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleApplyWatermark = async () => {
        if (!file || !originalPdfBytes || !text.trim()) return;

        setError(null);
        setIsProcessing(true);

        try {
            const pdfDoc = await PDFDocument.load(originalPdfBytes);
            const pages = pdfDoc.getPages();
            const helveticaFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

            for (const page of pages) {
                const { width, height } = page.getSize();
                const textWidth = helveticaFont.widthOfTextAtSize(text, fontSize);
                const textHeight = helveticaFont.heightAtSize(fontSize);

                let x = 0;
                let y = 0;
                let rotationAngle = 0;

                if (position === "center") {
                    x = (width - textWidth) / 2;
                    y = (height - textHeight) / 2;
                } else if (position === "footer") {
                    x = (width - textWidth) / 2;
                    y = 30; // 30 units from bottom
                } else if (position === "diagonal") {
                    // Calculate angle from bottom-left to top-right approx
                    rotationAngle = Math.atan2(height, width) * (180 / Math.PI);
                    // Center the rotation
                    x = (width - textWidth * Math.cos((rotationAngle * Math.PI) / 180)) / 2;
                    y = (height - textWidth * Math.sin((rotationAngle * Math.PI) / 180)) / 2;
                }

                page.drawText(text, {
                    x,
                    y,
                    size: fontSize,
                    font: helveticaFont,
                    color: rgb(0.5, 0.5, 0.5), // Gray
                    opacity: opacity,
                    rotate: degrees(rotationAngle),
                });
            }

            const watermarkedBytes = await pdfDoc.save();
            const blob = new Blob([watermarkedBytes as any], { type: "application/pdf" });

            downloadBlob(blob, `${file.name.replace(".pdf", "")}_watermarked.pdf`);
        } catch (err) {
            console.error(err);
            setError("Failed to apply watermark. The PDF might contain secure elements.");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="container animate-fade-in" style={styles.container}>
            <header style={styles.header}>
                <h1 style={styles.title}>Add Watermark</h1>
                <p style={styles.subtitle}>Stamp text across your PDF pages with custom position and opacity.</p>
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

                        <div style={styles.controlsGrid}>
                            {/* Text Input */}
                            <div style={styles.controlGroup}>
                                <label style={styles.label}>Watermark Text</label>
                                <input
                                    type="text"
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    style={styles.input}
                                    disabled={isProcessing}
                                />
                            </div>

                            {/* Position */}
                            <div style={styles.controlGroup}>
                                <label style={styles.label}>Position</label>
                                <select
                                    value={position}
                                    onChange={(e) => setPosition(e.target.value as Position)}
                                    style={styles.select}
                                    disabled={isProcessing}
                                >
                                    <option value="diagonal">Diagonal (Across center)</option>
                                    <option value="center">Center</option>
                                    <option value="footer">Footer (Bottom)</option>
                                </select>
                            </div>

                            {/* Opacity */}
                            <div style={styles.controlGroup}>
                                <label style={styles.label}>Opacity: {Math.round(opacity * 100)}%</label>
                                <input
                                    type="range"
                                    min="0.1"
                                    max="1"
                                    step="0.05"
                                    value={opacity}
                                    onChange={(e) => setOpacity(parseFloat(e.target.value))}
                                    style={styles.range}
                                    disabled={isProcessing}
                                />
                            </div>

                            {/* Font Size */}
                            <div style={styles.controlGroup}>
                                <label style={styles.label}>Font Size: {fontSize}px</label>
                                <input
                                    type="range"
                                    min="12"
                                    max="120"
                                    step="4"
                                    value={fontSize}
                                    onChange={(e) => setFontSize(parseInt(e.target.value))}
                                    style={styles.range}
                                    disabled={isProcessing}
                                />
                            </div>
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
                                onClick={handleApplyWatermark}
                                label="Apply & Download"
                                disabled={isProcessing || !text.trim()}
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
    },
    padWrap: {
        padding: "1.5rem",
    },
    controlsGrid: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "1.5rem",
        marginTop: "1.5rem",
    },
    controlGroup: {
        display: "flex",
        flexDirection: "column" as const,
    },
    label: {
        fontWeight: 600,
        marginBottom: "0.5rem",
        fontSize: "0.938rem",
    },
    input: {
        padding: "0.75rem 1rem",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        fontSize: "1rem",
        outline: "none",
        transition: "border-color 150ms ease",
        fontFamily: "inherit",
    },
    select: {
        padding: "0.75rem 1rem",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-md)",
        fontSize: "1rem",
        outline: "none",
        backgroundColor: "var(--color-surface)",
        cursor: "pointer",
    },
    range: {
        width: "100%",
        marginTop: "0.5rem",
        cursor: "pointer",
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
