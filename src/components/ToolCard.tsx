import Link from "next/link";

interface ToolCardProps {
    href: string;
    title: string;
    description: string;
    icon: React.ReactNode;
}

export default function ToolCard({ href, title, description, icon }: ToolCardProps) {
    return (
        <Link href={href} style={styles.link}>
            <div className="card" style={styles.card}>
                <div style={styles.iconWrap}>{icon}</div>
                <h3 style={styles.title}>{title}</h3>
                <p style={styles.description}>{description}</p>
                <span style={styles.cta}>
                    Open Tool →
                </span>
            </div>
        </Link>
    );
}

const styles: Record<string, React.CSSProperties> = {
    link: {
        textDecoration: "none",
        color: "inherit",
        display: "block",
    },
    card: {
        display: "flex",
        flexDirection: "column" as const,
        alignItems: "flex-start",
        gap: "0.75rem",
        height: "100%",
        cursor: "pointer",
    },
    iconWrap: {
        width: 48,
        height: 48,
        borderRadius: "var(--radius-md)",
        backgroundColor: "var(--color-surface-alt)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "var(--color-primary)",
    },
    title: {
        margin: 0,
        fontSize: "1.1rem",
    },
    description: {
        margin: 0,
        fontSize: "0.875rem",
        color: "var(--color-text-muted)",
        lineHeight: 1.5,
        flex: 1,
    },
    cta: {
        fontSize: "0.85rem",
        fontWeight: 600,
        color: "var(--color-accent)",
    },
};
