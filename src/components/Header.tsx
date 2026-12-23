import { Icon } from "./Icon";
export function Header({
  onHelp,
  onHistory,
  hasHistory,
}: {
  onHelp: () => void;
  onHistory: () => void;
  hasHistory: boolean;
}) {
  return (
    <header className="header">
      <a
        className="brand"
        href="#"
        aria-label="COFFEMEN — главная"
        onClick={(event) => {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        <img
          src={`${import.meta.env.BASE_URL}images/coffemen-logo.webp`}
          width="194"
          height="182"
          alt="COFFEMEN — сеть кофеен"
        />
      </a>
      <span className="header-note">
        СОГРЕВАЕМ МОМЕНТЫ <span>СОЗДАЁМ ВОЛШЕБСТВО</span>
      </span>
      <nav className="header-actions" aria-label="Навигация">
        {hasHistory && (
          <button
            className="icon-button header-history"
            onClick={onHistory}
            aria-label="Мои предсказания"
          >
            <Icon name="history" />
          </button>
        )}
        <button
          className="icon-button"
          onClick={onHelp}
          aria-label="Как работает снежный шар"
        >
          <Icon name="help" size={26} />
        </button>
      </nav>
    </header>
  );
}
