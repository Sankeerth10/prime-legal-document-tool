interface ErrorMessageProps {
    message: string;
    onRetry?: () => void;
    onDismiss?: () => void;
}

export default function ErrorMessage({ message, onRetry, onDismiss }: ErrorMessageProps) {
    return (
        <div style={styles.container} role="alert">
            <div style={styles.header}>
                <span style={styles.icon}>⚠️</span>
                <p style={styles.message}>{message}</p>
                {onDismiss && (
                    <button style={styles.dismissBtn} onClick={onDismiss} aria-label="Dismiss error">
                        ✕
                    </button>
                )}
            </div>
            {onRetry && (
                <button className="btn btn-outline" style={{ marginTop: "0.75rem", fontSize: "0.85rem" }} onClick={onRetry}>
                    Try Again
                </button>
            )}
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    container: {
        backgroundColor: "var(--color-error-bg)",
        border: "1px solid var(--color-error)",
        borderRadius: "var(--radius-md)",
        padding: "1rem 1.25rem",
    },
    header: {
        display: "flex",
        alignItems: "flex-start",
        gap: "0.5rem",
    },
    icon: {
        fontSize: "1.1rem",
        flexShrink: 0,
        lineHeight: 1.4,
    },
    message: {
        margin: 0,
        flex: 1,
        fontSize: "0.9rem",
        color: "var(--color-error)",
        lineHeight: 1.4,
    },
    dismissBtn: {
        background: "none",
        border: "none",
        cursor: "pointer",
        color: "var(--color-error)",
        fontSize: "1rem",
        padding: "0 4px",
        flexShrink: 0,
    },
};
