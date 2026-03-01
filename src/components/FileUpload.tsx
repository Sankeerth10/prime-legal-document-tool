"use client";

import { useCallback, useRef, useState } from "react";
import { formatFileSize } from "@/lib/pdf-utils";

interface FileUploadProps {
    accept: string;
    multiple?: boolean;
    maxSizeMB?: number;
    onFiles: (files: File[]) => void;
    label?: string;
    disabled?: boolean;
}

export default function FileUpload({
    accept,
    multiple = false,
    maxSizeMB = 20,
    onFiles,
    label,
    disabled = false,
}: FileUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);

    const handleFiles = useCallback(
        (fileList: FileList | null) => {
            if (!fileList || fileList.length === 0) return;
            const files = Array.from(fileList);
            const maxBytes = maxSizeMB * 1024 * 1024;
            const valid = files.filter((f) => f.size <= maxBytes);
            if (valid.length > 0) onFiles(valid);
        },
        [maxSizeMB, onFiles]
    );

    const onDragOver = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
        },
        [disabled]
    );

    const onDragLeave = useCallback(() => setDragging(false), []);

    const onDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            setDragging(false);
            if (!disabled) handleFiles(e.dataTransfer.files);
        },
        [disabled, handleFiles]
    );

    return (
        <div
            role="button"
            tabIndex={0}
            style={{
                ...styles.dropzone,
                borderColor: dragging ? "var(--color-accent)" : "var(--color-border)",
                backgroundColor: dragging ? "var(--color-warning-bg)" : "var(--color-surface)",
                opacity: disabled ? 0.5 : 1,
                cursor: disabled ? "not-allowed" : "pointer",
            }}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => !disabled && inputRef.current?.click()}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
            }}
        >
            <input
                ref={inputRef}
                type="file"
                accept={accept}
                multiple={multiple}
                style={{ display: "none" }}
                onChange={(e) => handleFiles(e.target.files)}
            />
            <svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--color-text-muted)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <p style={styles.text}>
                {label || (
                    <>
                        <strong>Click to upload</strong> or drag &amp; drop
                    </>
                )}
            </p>
            <p style={styles.hint}>
                Max {maxSizeMB} MB per file &middot; {accept.replace(/\./g, "").toUpperCase()}
            </p>
        </div>
    );
}

export function FileListDisplay({
    files,
    onRemove,
}: {
    files: File[];
    onRemove?: (index: number) => void;
}) {
    if (files.length === 0) return null;

    return (
        <ul style={styles.fileList}>
            {files.map((file, i) => (
                <li key={`${file.name}-${i}`} style={styles.fileItem}>
                    <span style={styles.fileName}>{file.name}</span>
                    <span style={styles.fileSize}>{formatFileSize(file.size)}</span>
                    {onRemove && (
                        <button
                            style={styles.removeBtn}
                            onClick={() => onRemove(i)}
                            aria-label={`Remove ${file.name}`}
                        >
                            ✕
                        </button>
                    )}
                </li>
            ))}
        </ul>
    );
}

const styles: Record<string, React.CSSProperties> = {
    dropzone: {
        border: "2px dashed var(--color-border)",
        borderRadius: "var(--radius-lg)",
        padding: "2.5rem 1.5rem",
        textAlign: "center" as const,
        transition: "all 200ms ease",
        display: "flex",
        flexDirection: "column" as const,
        alignItems: "center",
        gap: "0.5rem",
    },
    text: {
        margin: 0,
        fontSize: "0.95rem",
        color: "var(--color-text)",
    },
    hint: {
        margin: 0,
        fontSize: "0.8rem",
        color: "var(--color-text-muted)",
    },
    fileList: {
        listStyle: "none",
        padding: 0,
        margin: "1rem 0 0",
        display: "flex",
        flexDirection: "column" as const,
        gap: "0.5rem",
    },
    fileItem: {
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        padding: "0.625rem 0.875rem",
        backgroundColor: "var(--color-surface-alt)",
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--color-border)",
    },
    fileName: {
        flex: 1,
        fontSize: "0.875rem",
        fontWeight: 500,
        overflow: "hidden" as const,
        textOverflow: "ellipsis",
        whiteSpace: "nowrap" as const,
    },
    fileSize: {
        fontSize: "0.75rem",
        color: "var(--color-text-muted)",
        flexShrink: 0,
    },
    removeBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        color: "var(--color-error)",
        fontSize: "0.875rem",
        padding: "2px 6px",
        borderRadius: "var(--radius-sm)",
        flexShrink: 0,
    },
};
