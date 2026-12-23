import { useState } from "react";
import { tipsConfig } from "../config/tips";
import { Icon } from "./Icon";
import { CopyButton } from "./CopyButton";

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
                aria-label="QR-код пока недоступен. Используйте перевод по номеру телефона или счёта."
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
            <span className="payment-method-label">По номеру счёта</span>
            <span className="account-number">{tipsConfig.account}</span>
            <CopyButton value={tipsConfig.account} label="Скопировать счёт" />
          </div>
        </div>
      </div>
      <div className="tips-transfer-note">
        <p>{tipsConfig.transferNote}</p>
        <CopyButton value={tipsConfig.comment} label="Скопировать «Чаевые»" />
      </div>
    </section>
  );
}
