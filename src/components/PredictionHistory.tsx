import { Modal } from "./Modal";
import { Icon } from "./Icon";
import { formatDay } from "../lib/time";
import { TipsSection } from "./TipsSection";
import type { SavedPrediction } from "../types";
export function PredictionHistory({
  open,
  onClose,
  history,
}: {
  open: boolean;
  onClose: () => void;
  history: SavedPrediction[];
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Мои предсказания"
      className="history-modal"
    >
      <p className="modal-description">
        Маленькая коллекция хорошего, которое впереди.
      </p>
      {history.length ? (
        <ol className="history-list">
          {history.map((item) => (
            <li key={item.day}>
              <div className="history-date">
                <Icon name="snow" size={16} />
                <time dateTime={item.day}>{formatDay(item.day)}</time>
              </div>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty-history">
          <Icon name="snow" size={34} />
          <p>Здесь пока тихо, как перед снегопадом.</p>
          <span>Открой шар — и сохрани своё первое предсказание.</span>
          <button className="button button--primary" onClick={onClose}>
            К снежному шару
          </button>
        </div>
      )}
      <p className="history-local-note">
        Коллекция хранится в этом браузере. Очистка данных сайта удалит
        предсказания.
      </p>
      <TipsSection compact />
    </Modal>
  );
}
