import { useState } from "react";
import { tipsConfig } from "../config/tips";
import { Icon } from "./Icon";
import { CopyButton } from "./CopyButton";
import { trackTipsBankClick } from "../lib/analytics";
import { TipsGlow } from "./TipsGlow";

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
                aria-label="QR-код пока недоступен. Используйте номер телефона или кнопку «Оставить чаевые онлайн»."
              >
                <Icon name="qr" size={30} />
                <span>QR скоро</span>
              </div>
            ) : (
              <img
                src={tipsConfig.qrPath}
                width="532"
                height="530"
                alt="Оригинальный QR-код 2Tip для чаевых"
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
                Оставить чаевые <span className="tips-bank-name">онлайн</span>
              </span>
            </a>
          </div>
        </div>
      </div>
      <div className="tips-transfer-note">
        <p>{tipsConfig.transferNote}</p>
        <CopyButton value={tipsConfig.comment} label="Скопировать «Чаевые»" />
      </div>
      <TipsGlow />
    </section>
  );
}
