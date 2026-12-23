import { useEffect, useRef, useState } from "react";
import { Header } from "./components/Header";
import { SnowGlobe } from "./components/SnowGlobe";
import { SnowEffect } from "./components/SnowEffect";
import { CountdownTimer } from "./components/CountdownTimer";
import { PredictionHistory } from "./components/PredictionHistory";
import { TipsSection } from "./components/TipsSection";
import { TipsScrollButton } from "./components/TipsScrollButton";
import { Footer } from "./components/Footer";
import { Icon } from "./components/Icon";
import { Modal } from "./components/Modal";
import { usePredictions } from "./hooks/usePredictions";
import { copyText } from "./lib/clipboard";

export default function App() {
  const { history, today, opening, open, storageWarning } = usePredictions();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [shareFallback, setShareFallback] = useState(false);
  const [notice, setNotice] = useState("");
  const cardRef = useRef<HTMLElement>(null);
  const wasOpening = useRef(false);

  useEffect(() => {
    if (wasOpening.current && !opening && today && cardRef.current) {
      const card = cardRef.current;
      card.focus({ preventScroll: true });
      const bounds = card.getBoundingClientRect();
      if (bounds.top < 24 || bounds.bottom > window.innerHeight - 24) {
        card.scrollIntoView({
          block: "center",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
        });
      }
    }
    wasOpening.current = opening;
  }, [opening, today]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const shareText = today
    ? `Моё предсказание на 2027 год от COFFEMEN ❄\n\n${today.text}\n\nОткрой свой снежный шар: ${window.location.href.split("#")[0]}`
    : "";
  async function share() {
    if (!today) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Моё предсказание · COFFEMEN",
          text: shareText,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    if (await copyText(shareText))
      setNotice("Предсказание скопировано — поделись теплом");
    else setShareFallback(true);
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Перейти к снежному шару
      </a>
      <div className="ambient">
        <SnowEffect ambient />
        <div className="bokeh bokeh--one" />
        <div className="bokeh bokeh--two" />
        <div className="bokeh bokeh--three" />
      </div>
      <div className="site-shell">
        <Header
          onHelp={() => setHelpOpen(true)}
          onHistory={() => setHistoryOpen(true)}
          hasHistory={history.length > 0}
        />
        <main id="main">
          <section
            className={`hero ${today ? "hero--revealed" : ""}`}
            aria-label="Новогодний снежный шар"
          >
            <div className="hero-intro">
              <div className="season-label">
                <span />
                НЕМНОГО ВОЛШЕБСТВА В 2027
                <span />
              </div>
              <h1>
                {today ? (
                  <>
                    Твоё маленькое
                    <br />
                    <em>новогоднее чудо</em>
                  </>
                ) : (
                  <>
                    Новогодний
                    <br />
                    <em>снежный шар</em>
                  </>
                )}
              </h1>
              <p className="hero-description">
                {today ? (
                  <>
                    Пусть эти слова станут началом
                    <br className="desktop-break" /> чего-то хорошего.
                  </>
                ) : (
                  <>
                    Загляни в шар и узнай, что ждёт тебя
                    <br className="desktop-break" /> в новом году
                  </>
                )}
              </p>
              <div className="intro-ornament" aria-hidden="true">
                <span />
                <Icon name="sparkle" size={19} />
                <span />
              </div>
            </div>
            <SnowGlobe opening={opening} prediction={today} cardRef={cardRef} />
            <div className="hero-controls">
              {today ? (
                <>
                  <button
                    className="button button--primary"
                    onClick={() => void share()}
                  >
                    <Icon name="share" />
                    Поделиться
                  </button>
                  <button
                    className="button button--secondary"
                    onClick={() => setHistoryOpen(true)}
                  >
                    <Icon name="history" />
                    Мои предсказания
                  </button>
                  <CountdownTimer />
                  {!opening && <TipsScrollButton key={today.day} />}
                </>
              ) : (
                <>
                  <button
                    className={`button button--primary open-button ${opening ? "is-busy" : ""}`}
                    onClick={() => void open()}
                    disabled={opening}
                  >
                    <span>
                      {opening ? "Волшебство близко…" : "Открыть шар"}
                    </span>
                    <Icon name="snow" size={24} />
                  </button>
                  <p className="open-note" role="status">
                    {opening
                      ? "Снежинки собирают твою историю"
                      : "У каждого чуда есть своё время. Твоё — сейчас."}
                  </p>
                  {history.length > 0 && (
                    <button
                      className="text-button"
                      onClick={() => setHistoryOpen(true)}
                    >
                      <Icon name="history" size={18} />
                      Мои предсказания
                    </button>
                  )}
                </>
              )}
              {storageWarning && (
                <p className="storage-warning" role="status">
                  Браузер не разрешил сохранить предсказание. Поделись им, чтобы
                  не потерять.
                </p>
              )}
            </div>
          </section>
          <div className="tips-wrap" id="tips">
            <TipsSection />
          </div>
        </main>
        <Footer />
      </div>
      <PredictionHistory
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
      />
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="У каждого чуда есть начало"
      >
        <div className="help-content">
          <Icon name="snow" size={36} />
          <p>
            Нажми «Открыть шар» — снег закружится, и внутри появится доброе
            предсказание на 2027 год.
          </p>
          <p>
            Возвращайся за новой историей после полуночи по Москве. Все
            полученные предсказания останутся в разделе «Мои предсказания» в
            этом браузере.
          </p>
          <p>Чаевые — только по желанию. Волшебство доступно каждому.</p>
          <button
            className="button button--primary"
            onClick={() => setHelpOpen(false)}
          >
            Пусть случится чудо
          </button>
        </div>
        <TipsSection compact />
      </Modal>
      <Modal
        open={shareFallback}
        onClose={() => setShareFallback(false)}
        title="Поделись предсказанием"
      >
        <p className="modal-description">
          Выдели и скопируй текст, чтобы отправить близким.
        </p>
        <textarea
          className="share-text"
          readOnly
          value={shareText}
          aria-label="Текст предсказания для копирования"
          onFocus={(event) => event.target.select()}
        />
        <TipsSection compact />
      </Modal>
      <div className={`toast ${notice ? "toast--visible" : ""}`} role="status">
        {notice && (
          <>
            <Icon name="check" size={18} />
            {notice}
          </>
        )}
      </div>
    </>
  );
}
