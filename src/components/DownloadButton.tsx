interface DownloadButtonProps {
    onClick: () => void;
    label?: string;
    disabled?: boolean;
}

export default function DownloadButton({
    onClick,
    label = "Download",
    disabled = false,
}: DownloadButtonProps) {
    return (
        <button
            className="btn btn-accent"
            onClick={onClick}
            disabled={disabled}
            style={{ gap: "0.5rem" }}
        >
            <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {label}
        </button>
    );
}
