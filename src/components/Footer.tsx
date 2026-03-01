export default function Footer() {
    const year = new Date().getFullYear();

    return (
        <footer style={styles.footer}>
            <div style={styles.inner}>
                <p style={styles.text}>
                    © {year} Prime Legal Advocates &amp; Consultant. All rights reserved.
                </p>
                <p style={styles.sub}>
                    Secure document processing — all files processed locally in your browser.
                </p>
            </div>
        </footer>
    );
}

const styles: Record<string, React.CSSProperties> = {
    footer: {
        backgroundColor: "var(--color-primary-dark)",
        color: "rgba(255,255,255,0.7)",
        marginTop: "auto",
    },
    inner: {
        maxWidth: 1100,
        margin: "0 auto",
        padding: "1.5rem",
        textAlign: "center" as const,
    },
    text: {
        margin: 0,
        fontSize: "0.875rem",
        fontWeight: 500,
    },
    sub: {
        margin: "0.375rem 0 0",
        fontSize: "0.75rem",
        opacity: 0.7,
    },
};
