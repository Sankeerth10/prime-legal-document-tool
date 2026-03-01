"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import FileUpload from "@/components/FileUpload";
import ProgressBar from "@/components/ProgressBar";
import ErrorMessage from "@/components/ErrorMessage";
import DownloadButton from "@/components/DownloadButton";
import { validatePDF, formatFileSize, downloadBlob } from "@/lib/pdf-utils";

// --- Draggable File Item Component ---
function SortableFileItem({
    file,
    index,
    onRemove,
}: {
    file: File;
    index: number;
    onRemove: (index: number) => void;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: file.name + index, // unique ID
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 2 : 1,
        boxShadow: isDragging ? "var(--shadow-md)" : "none",
    };

    return (
        <div ref={setNodeRef} style={{ ...styles.fileItem, ...style }} {...attributes}>
            <div {...listeners} style={styles.dragHandle} aria-label="Drag to reorder">
                ⋮⋮
            </div>
            <div style={styles.fileInfo}>
                <span style={styles.fileName}>{file.name}</span>
                <span style={styles.fileSize}>{formatFileSize(file.size)}</span>
            </div>
            <button
                style={styles.removeBtn}
                onClick={(e) => {
                    e.stopPropagation(); // prevent drag
                    onRemove(index);
                }}
                aria-label={`Remove ${file.name}`}
            >
                ✕
            </button>
        </div>
    );
}

// --- Main Page Component ---
export default function MergePage() {
    const [files, setFiles] = useState<File[]>([]);
    const [isMerging, setIsMerging] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const [downloadName, setDownloadName] = useState<string | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleFiles = async (newFiles: File[]) => {
        setError(null);
        const validFiles: File[] = [];

        for (const f of newFiles) {
            const validation = await validatePDF(f);
            if (!validation.valid) {
                setError(validation.error!);
                continue;
            }
            validFiles.push(f);
        }

        if (validFiles.length > 0) {
            setFiles((prev) => [...prev, ...validFiles]);
        }
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (active.id !== over?.id) {
            setFiles((items) => {
                const activeIndex = items.findIndex((i, idx) => i.name + idx === active.id);
                const overIndex = items.findIndex((i, idx) => i.name + idx === over?.id);
                return arrayMove(items, activeIndex, overIndex);
            });
        }
    };

    const removeFile = (index: number) => {
        setFiles((prev) => prev.filter((_, i) => i !== index));
        setError(null);
    };

    const handleMerge = async () => {
        if (files.length < 2) {
            setError("Please upload at least 2 PDF files to merge.");
            return;
        }

        try {
            setIsMerging(true);
            setError(null);
            setProgress(10);

            const mergedPdf = await PDFDocument.create();
            const totalFiles = files.length;

            for (let i = 0; i < totalFiles; i++) {
                const file = files[i];
                const arrayBuffer = await file.arrayBuffer();
                const pdf = await PDFDocument.load(arrayBuffer);
                const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                copiedPages.forEach((page) => mergedPdf.addPage(page));

                setProgress(10 + Math.round(((i + 1) / totalFiles) * 70)); // 10% to 80%
            }

            setProgress(85);
            const mergedBytes = await mergedPdf.save();
            const blob = new Blob([mergedBytes as any], { type: "application/pdf" });

            const baseName = files[0].name.toLowerCase().endsWith(".pdf")
                ? files[0].name.substring(0, files[0].name.length - 4)
                : files[0].name;
            const outputName = `${baseName}_merged.pdf`;

            console.log(`[Merge] Merging ${files.length} files into ${outputName}`);

            // Set for manual link
            const url = URL.createObjectURL(blob);
            setDownloadUrl(url);
            setDownloadName(outputName);

            downloadBlob(blob, outputName);

            setProgress(100);
            setTimeout(() => {
                setIsMerging(false);
                // We DON'T reset progress to 0 if we want to show the manual link
            }, 1500);
        } catch (err: unknown) {
            console.error(err);
            setError("Failed to merge PDFs. One of the files may be corrupted.");
            setIsMerging(false);
            setProgress(0);
        }
    };

    return (
        <div className="container animate-fade-in" style={styles.container}>
            <header style={styles.header}>
                <h1 style={styles.title}>Merge PDFs</h1>
                <p style={styles.subtitle}>Combine multiple PDF files into one. Drag items to reorder them.</p>
            </header>

            {error && (
                <div style={{ marginBottom: "1.5rem" }}>
                    <ErrorMessage message={error} onDismiss={() => setError(null)} />
                </div>
            )}

            {files.length === 0 ? (
                <FileUpload
                    accept="application/pdf"
                    multiple
                    onFiles={handleFiles}
                    label="Select or drag multiple PDFs here"
                />
            ) : (
                <div className="card" style={{ padding: "0" }}>
                    {/* File Sortable List */}
                    <div style={styles.listWrap}>
                        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                            <SortableContext items={files.map((f, i) => f.name + i)} strategy={verticalListSortingStrategy}>
                                {files.map((file, i) => (
                                    <SortableFileItem key={file.name + i} file={file} index={i} onRemove={removeFile} />
                                ))}
                            </SortableContext>
                        </DndContext>
                    </div>

                    <div style={styles.actionsBox}>
                        <div style={styles.addMore}>
                            <button
                                className="btn btn-outline"
                                onClick={() => {
                                    document.getElementById("add-more-input")?.click();
                                    setDownloadUrl(null);
                                }}
                                disabled={isMerging}
                            >
                                + Add More Files
                            </button>
                            <input
                                id="add-more-input"
                                type="file"
                                accept="application/pdf"
                                multiple
                                style={{ display: "none" }}
                                onChange={(e) => {
                                    if (e.target.files) handleFiles(Array.from(e.target.files));
                                    e.target.value = ""; // reset input
                                }}
                            />
                        </div>

                        <div style={{ flex: 1, minWidth: 200 }}>
                            {isMerging ? (
                                <ProgressBar percent={progress} label="Merging PDFs..." />
                            ) : downloadUrl ? (
                                <div style={styles.manualDownload}>
                                    <span>Download ready! </span>
                                    <a
                                        href={downloadUrl}
                                        download={downloadName || "merged.pdf"}
                                        style={styles.manualLink}
                                    >
                                        Click here if download didn&apos;t start
                                    </a>
                                </div>
                            ) : null}
                        </div>

                        <div style={{ display: "flex", gap: "1rem" }}>
                            <button className="btn btn-outline" onClick={() => { setFiles([]); setDownloadUrl(null); }} disabled={isMerging}>
                                Clear All
                            </button>
                            <DownloadButton
                                onClick={handleMerge}
                                label={downloadUrl ? "Regenerate" : "Merge and Download"}
                                disabled={files.length < 2 || isMerging}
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
    },
    listWrap: {
        padding: "1.5rem",
        maxHeight: 400,
        overflowY: "auto" as const,
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.5rem",
    },
    fileItem: {
        display: "flex",
        alignItems: "center",
        backgroundColor: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius-sm)",
        padding: "0.5rem 0.75rem",
        gap: "0.75rem",
    },
    dragHandle: {
        color: "var(--color-text-light)",
        cursor: "grab",
        userSelect: "none" as const,
        fontSize: "1.2rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 4px",
    },
    fileInfo: {
        flex: 1,
        overflow: "hidden" as const,
        display: "flex",
        flexDirection: "column" as const,
    },
    fileName: {
        fontWeight: 500,
        fontSize: "0.9rem",
        whiteSpace: "nowrap" as const,
        overflow: "hidden" as const,
        textOverflow: "ellipsis",
    },
    fileSize: {
        fontSize: "0.75rem",
        color: "var(--color-text-muted)",
    },
    removeBtn: {
        background: "none",
        border: "none",
        color: "var(--color-text-light)",
        cursor: "pointer",
        fontSize: "1.2rem",
        padding: "0.25rem 0.5rem",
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
    addMore: {
        flexShrink: 0,
    },
    manualDownload: {
        backgroundColor: "var(--color-success-bg)",
        border: "1px solid var(--color-success)",
        borderRadius: "var(--radius-sm)",
        padding: "0.5rem 0.75rem",
        fontSize: "0.85rem",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
        color: "var(--color-text)",
    },
    manualLink: {
        color: "var(--color-primary)",
        fontWeight: 600,
        textDecoration: "underline",
    },
};
