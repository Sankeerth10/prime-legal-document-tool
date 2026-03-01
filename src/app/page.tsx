import ToolCard from "@/components/ToolCard";

/* ── SVG Icon helpers ────────────────────────────────── */
const MergeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="7" height="18" rx="1" />
    <rect x="15" y="3" width="7" height="18" rx="1" />
    <path d="M9 12h6" />
    <path d="M12 9l3 3-3 3" />
  </svg>
);

const SplitIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="20" height="18" rx="1" />
    <line x1="12" y1="3" x2="12" y2="21" />
    <path d="M8 12H5" /><path d="M19 12h-3" />
  </svg>
);

const WatermarkIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L2 7l10 5 10-5-10-5z" />
    <path d="M2 17l10 5 10-5" />
    <path d="M2 12l10 5 10-5" />
  </svg>
);


const ConvertIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const OcrIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <path d="M21 15l-5-5L5 21" />
  </svg>
);

const tools = [
  {
    href: "/tools/pdf-to-word",
    title: "PDF to Word",
    description: "Convert text-based PDFs to editable Word documents (.docx) while preserving structure.",
    icon: <ConvertIcon />,
  },
  {
    href: "/tools/merge",
    title: "Merge PDFs",
    description: "Combine multiple PDF files into a single document. Drag to reorder pages before merging.",
    icon: <MergeIcon />,
  },
  {
    href: "/tools/split",
    title: "Split PDF",
    description: "Extract specific pages or split a PDF into multiple files by page range.",
    icon: <SplitIcon />,
  },
  {
    href: "/tools/ocr",
    title: "OCR — Extract Text",
    description: "Extract text from images and scanned PDFs using optical character recognition.",
    icon: <OcrIcon />,
  },
  {
    href: "/tools/watermark",
    title: "Add Watermark",
    description: "Add custom text watermarks to every page with configurable opacity, size, and position.",
    icon: <WatermarkIcon />,
  },
];

export default function HomePage() {
  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section style={styles.hero}>
        <div className="container">
          <h1 style={styles.heroTitle}>
            Document Tools for Legal Professionals
          </h1>
          <p style={styles.heroSub}>
            Secure, fast, and private. All document processing happens entirely in your browser — no files are ever uploaded to a server.
          </p>
        </div>
      </section>

      {/* Tools Grid */}
      <section className="container" style={styles.toolsSection}>
        <h2 style={styles.sectionTitle}>Available Tools</h2>
        <div style={styles.grid}>
          {tools.map((tool) => (
            <ToolCard key={tool.href} {...tool} />
          ))}
        </div>
      </section>

    </div>
  );
}


const styles: Record<string, React.CSSProperties> = {
  hero: {
    backgroundColor: "var(--color-primary)",
    color: "#fff",
    padding: "3.5rem 0 3rem",
    textAlign: "center" as const,
  },
  heroTitle: {
    color: "#fff",
    fontSize: "2.25rem",
    fontWeight: 800,
    margin: "0 0 1rem",
    lineHeight: 1.2,
  },
  heroSub: {
    maxWidth: 600,
    margin: "0 auto",
    fontSize: "1.05rem",
    opacity: 0.85,
    lineHeight: 1.6,
  },
  toolsSection: {
    padding: "3rem 1.5rem",
  },
  sectionTitle: {
    textAlign: "center" as const,
    marginBottom: "2rem",
    fontSize: "1.5rem",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: "1.25rem",
  },
};
