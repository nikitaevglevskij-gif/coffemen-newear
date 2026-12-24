import { useState } from "react";
import { tipsConfig } from "../config/tips";
import { Icon } from "./Icon";
import { CopyButton } from "./CopyButton";
import { trackTipsBankClick } from "../lib/analytics";

export function TipsSection({ compact = false }: { compact?: boolean }) {
  const [qrMissing, setQrMissing] = useState(false);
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
        <div className="tips-qr-method">
          <span className="payment-method-label">По QR-коду</span>
          <div className="tips-qr">
            {qrMissing ? (
              <div
                className="qr-placeholder"
                role="img"
                aria-label="QR-код пока недоступен. Используйте номер телефона или кнопку перевода через Т-Банк."
              >
                <Icon name="qr" size={30} />
                <span>QR скоро</span>
              </div>
            ) : (
              <img
                src={tipsConfig.qrPath}
                width="1147"
                height="1155"
                alt="Оригинальный банковский QR-код для чаевых"
                loading="lazy"
                onError={() => setQrMissing(true)}
              />
            )}
          </div>
        </div>
        <div className="tips-details">
          <div className="tips-detail">
            <span className="payment-method-label">По номеру телефона</span>
            <span className="bank-label">
              {tipsConfig.bank}
              <span>·</span>
              {tipsConfig.method}
            </span>
            <span className="phone-number">{tipsConfig.displayPhone}</span>
            <CopyButton value={tipsConfig.phone} label="Скопировать номер" />
          </div>
          <div className="tips-detail">
            <a
              className="button button--primary tips-bank-button"
              href={tipsConfig.bankUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={trackTipsBankClick}
            >
              <span>
                Перевести через <span className="tips-bank-name">Т-Банк ♡</span>
              </span>
            </a>
          </div>
        </div>
      </div>
      <div className="tips-transfer-note">
        <p>{tipsConfig.transferNote}</p>
        <CopyButton value={tipsConfig.comment} label="Скопировать «Чаевые»" />
      </div>
      <svg
        className="tips-border-glow"
        aria-hidden="true"
        focusable="false"
        width="100%"
        height="100%"
      >
        <rect
          className="tips-border-glow-soft"
          x="1"
          y="1"
          rx="15"
          pathLength="100"
        />
        <rect
          className="tips-border-glow-core"
          x="1"
          y="1"
          rx="15"
          pathLength="100"
        />
      </svg>
    </section>
  );
}
