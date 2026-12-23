import { useEffect, useState } from "react";
import { copyText } from "../lib/clipboard";
import { Icon } from "./Icon";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [feedback, setFeedback] = useState<{ success: boolean } | null>(null);

  useEffect(() => {
    if (!feedback?.success) return;
    const timer = window.setTimeout(() => setFeedback(null), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  return (
    <div className="copy-control">
      <button
        type="button"
        className="copy-button"
        aria-label={label}
        onClick={async () => setFeedback({ success: await copyText(value) })}
      >
        <Icon name={feedback?.success ? "check" : "copy"} size={15} />
        <span role="status">{feedback?.success ? "Скопировано" : label}</span>
      </button>
      {feedback?.success === false && (
        <p className="copy-error" role="status">
          Не удалось скопировать. Выдели текст вручную.
        </p>
      )}
    </div>
  );
}
