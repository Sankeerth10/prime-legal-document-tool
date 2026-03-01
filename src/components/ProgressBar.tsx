interface ProgressBarProps {
    /** 0–100 for determinate, or undefined for indeterminate */
    percent?: number;
    label?: string;
}

export default function ProgressBar({ percent, label }: ProgressBarProps) {
    const isDeterminate = percent !== undefined;

    return (
        <div style={styles.wrapper}>
            {label && <p style={styles.label}>{label}</p>}
            <div style={styles.track}>
                <div
                    style={{
                        ...styles.fill,
                        width: isDeterminate ? `${Math.min(100, Math.max(0, percent))}%` : "100%",
                        animation: isDeterminate ? "none" : "indeterminate 1.5s ease-in-out infinite",
                    }}
                />
            </div>
            {isDeterminate && (
                <p style={styles.percent}>{Math.round(percent)}%</p>
            )}

            <style>{`
        @keyframes indeterminate {
          0% { transform: translateX(-100%); width: 40%; }
          50% { transform: translateX(60%); width: 60%; }
          100% { transform: translateX(200%); width: 40%; }
        }
      `}</style>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    wrapper: {
        width: "100%",
    },
    label: {
        margin: "0 0 0.375rem",
        fontSize: "0.85rem",
        color: "var(--color-text-muted)",
        fontWeight: 500,
    },
    track: {
        width: "100%",
        height: 6,
        borderRadius: 3,
        backgroundColor: "var(--color-surface-alt)",
        overflow: "hidden",
    },
    fill: {
        height: "100%",
        borderRadius: 3,
        backgroundColor: "var(--color-accent)",
        transition: "width 300ms ease",
    },
    percent: {
        margin: "0.25rem 0 0",
        fontSize: "0.75rem",
        color: "var(--color-text-muted)",
        textAlign: "right" as const,
    },
};
