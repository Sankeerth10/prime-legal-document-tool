"use client";

import Link from "next/link";
import { useState } from "react";

const navLinks: { href: string; label: string }[] = [];

export default function Header() {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <header style={styles.header}>
            <div style={styles.inner}>
                <Link href="/" style={styles.logo}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                    </svg>
                    <span style={styles.logoText}>
                        Prime Legal <span style={styles.logoAccent}>Tools</span>
                    </span>
                </Link>

                {/* Desktop nav */}
                <nav style={styles.desktopNav}>
                    {navLinks.map((link) => (
                        <Link key={link.href} href={link.href} style={styles.navLink}>
                            {link.label}
                        </Link>
                    ))}
                </nav>

                {/* Mobile toggle */}
                <button
                    style={styles.mobileToggle}
                    onClick={() => setMobileOpen(!mobileOpen)}
                    aria-label="Toggle navigation"
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        {mobileOpen ? (
                            <path d="M18 6L6 18M6 6l12 12" />
                        ) : (
                            <>
                                <line x1="3" y1="6" x2="21" y2="6" />
                                <line x1="3" y1="12" x2="21" y2="12" />
                                <line x1="3" y1="18" x2="21" y2="18" />
                            </>
                        )}
                    </svg>
                </button>
            </div>

            {/* Mobile nav */}
            {mobileOpen && (
                <nav style={styles.mobileNav}>
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            style={styles.mobileNavLink}
                            onClick={() => setMobileOpen(false)}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
            )}
        </header>
    );
}

const styles: Record<string, React.CSSProperties> = {
    header: {
        backgroundColor: "var(--color-primary)",
        color: "#fff",
        position: "sticky",
        top: 0,
        zIndex: 100,
        boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
    },
    inner: {
        maxWidth: 1100,
        margin: "0 auto",
        padding: "0 1.5rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 64,
    },
    logo: {
        display: "flex",
        alignItems: "center",
        gap: "0.625rem",
        color: "#fff",
        textDecoration: "none",
        fontWeight: 700,
        fontSize: "1.125rem",
    },
    logoText: { letterSpacing: "-0.02em" },
    logoAccent: { color: "var(--color-accent-light)" },
    desktopNav: {
        display: "flex",
        gap: "2rem",
        alignItems: "center",
    },
    navLink: {
        color: "rgba(255,255,255,0.85)",
        textDecoration: "none",
        fontSize: "0.938rem",
        fontWeight: 500,
        transition: "color 150ms ease",
    },
    mobileToggle: {
        display: "none",
        background: "none",
        border: "none",
        color: "#fff",
        cursor: "pointer",
        padding: 4,
    },
    mobileNav: {
        display: "flex",
        flexDirection: "column" as const,
        padding: "0.5rem 1.5rem 1rem",
        borderTop: "1px solid rgba(255,255,255,0.1)",
    },
    mobileNavLink: {
        color: "rgba(255,255,255,0.9)",
        textDecoration: "none",
        padding: "0.75rem 0",
        fontSize: "1rem",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
    },
};

// Responsive styles via CSS-in-JS media queries aren't possible with inline styles,
// so we use a simple global CSS override. This is injected via globals.css:
// @media (max-width: 640px) — show mobile toggle, hide desktop nav
