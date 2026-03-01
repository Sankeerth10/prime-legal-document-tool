export interface OcrProgress {
    status: string;
    progress: number;
}

export interface OcrParams {
    imageUrl: string;
    language: string;
    onProgress?: (progress: OcrProgress) => void;
}

/**
 * Run OCR using Tesseract.js inside a cancelable wrapper.
 * Returns an object with the extracted text promise and a cancel function.
 */
export function ocrWorker(params: OcrParams) {
    const { imageUrl, language, onProgress } = params;
    let worker: any = null;
    let isCancelled = false;

    const promise = new Promise<string>(async (resolve, reject) => {
        try {
            // Lazy load Tesseract.js to avoid bloating the main bundle
            const Tesseract = await import("tesseract.js");
            if (isCancelled) throw new Error("Cancelled");

            worker = await Tesseract.createWorker(language, 1, {
                logger: (m) => {
                    if (onProgress) onProgress({ status: m.status, progress: m.progress });
                },
            });

            if (isCancelled) {
                await worker.terminate();
                throw new Error("Cancelled");
            }

            const { data: { text } } = await worker.recognize(imageUrl);

            await worker.terminate();
            resolve(text);

        } catch (err: unknown) {
            if (worker) await worker.terminate().catch(() => { });
            const msg = err instanceof Error ? err.message : String(err);
            reject(new Error(msg));
        }
    });

    return {
        promise,
        cancel: async () => {
            isCancelled = true;
            if (worker) {
                await worker.terminate().catch(() => { });
            }
        }
    };
}
