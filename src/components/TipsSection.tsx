import { useState } from "react";
import { tipsConfig } from "../config/tips";
import { copyText } from "../lib/clipboard";
import { Icon } from "./Icon";

export function TipsSection({ compact = false }: { compact?: boolean }) {
  const [qrMissing, setQrMissing] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  return (
    <section
      className={`tips-section ${compact ? "tips-section--compact" : ""}`}
      aria-label="Чаевые бариста"
    >
      <div className="tips-copy">
        <div className="tips-eyebrow">
          <Icon name="heart" size={15} />
          <span>ТЕПЛО В ОТВЕТ</span>
        </div>
        <h2>
          {tipsConfig.title}
          <br />
          {tipsConfig.recipients}
        </h2>
        <p>{tipsConfig.subtitle}</p>
      </div>
      <div className="tips-payment">
        <div className="tips-qr">
          {qrMissing ? (
            <div
              className="qr-placeholder"
              role="img"
              aria-label="QR-код пока недоступен. Используйте перевод по номеру телефона."
            >
              <Icon name="qr" size={30} />
              <span>QR скоро</span>
            </div>
          ) : (
            <img
              src={tipsConfig.qrPath}
              width="104"
              height="102"
              alt="Оригинальный банковский QR-код для чаевых"
              loading="lazy"
              onError={() => setQrMissing(true)}
            />
          )}
        </div>
        <div className="tips-details">
          <span className="bank-label">
            {tipsConfig.bank}
            <span>·</span>Перевод по {tipsConfig.method}
          </span>
          <span className="phone-number">{tipsConfig.displayPhone}</span>
          <button
            className="copy-button"
            onClick={async () =>
              setCopyState(
                (await copyText(tipsConfig.phone)) ? "copied" : "failed",
              )
            }
          >
            <Icon name={copyState === "copied" ? "check" : "copy"} size={15} />
            {copyState === "copied" ? "Номер скопирован" : "Скопировать номер"}
          </button>
          <span className="sr-only" role="status">
            {copyState === "copied" ? "Номер телефона скопирован" : ""}
          </span>
          {copyState === "failed" && (
            <span className="copy-error" role="status">
              Не удалось скопировать. Выдели номер вручную.
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
