import { useEffect, useState } from "react";
import { formatCountdown, secondsUntilMidnight } from "../lib/time";
export function CountdownTimer() {
  const [seconds, setSeconds] = useState(secondsUntilMidnight);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(secondsUntilMidnight()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="countdown">
      <span>Новое предсказание через</span>
      <span
        className="countdown-digits"
        role="timer"
        aria-label={`До следующего открытия: ${formatCountdown(seconds)}`}
      >
        {formatCountdown(seconds)}
      </span>
      <span className="countdown-note">
        Шар обновляется в полночь по Москве
      </span>
    </div>
  );
}
