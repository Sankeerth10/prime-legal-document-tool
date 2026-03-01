# Prime Legal Document Tools

Secure, 100% client-side document processing tools tailored for legal professionals. Built for **Prime Legal Advocates & Consultant**.

## 🌟 Key Features

- **PDF to Word**: Convert text-based PDFs to editable `.docx` files.
- **Merge PDFs**: Combine multiple documents with drag-and-drop reordering.
- **Split PDF**: Extract specific pages or ranges from any PDF.
- **OCR (Text Extraction)**: Identify text in images (JPG/PNG) and scanned PDFs.
- **Add Watermark**: Apply custom text stamps to documents securely.

## 🔒 Privacy & Security

- **Zero Server Uploads**: All processing happens entirely in your browser using JavaScript and Web Workers.
- **No Data Retention**: Files are never stored, logged, or sent to any server.
- **Memory Safety**: Temporary data is automatically cleared from memory after processing.

## 🚀 Getting Started

### Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000)

### Production Build

To generate a static export for Netlify or other static hosts:

```bash
npm run build
```

The output will be in the `out/` directory.

## 🛠️ Technology Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS v4
- **PDF Engine**: `pdf-lib` & `pdfjs-dist`
- **OCR Engine**: `tesseract.js`
- **DOCX Engine**: `docx`

---
© 2026 Prime Legal Advocates & Consultant. All rights reserved.
