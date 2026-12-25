export const tipsConfig = {
  title: "На чаевые бариста",
  recipients: "Диане и Никите ♡",
  subtitle: "Оставить благодарность нашей команде",
  bank: "Т-Банк",
  method: "СБП",
  phone: "+79064995714",
  displayPhone: "+7 (906) 499-57-14",
  bankUrl: "https://2tip.ru/pay?uid=4699d552-8b20-455d-86ea-3d3a73f957cd",
  comment: "Чаевые",
  transferNote:
    "При переводе, пожалуйста, укажите в комментарии к платежу „Чаевые“. Спасибо, что дарите нам немного тепла! ♡",
  qrPath: `${import.meta.env.BASE_URL}images/tips-qr.png?v=2tip-20261225`,
} as const;
