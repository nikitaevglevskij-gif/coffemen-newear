# Графические ресурсы

- `public/images/coffemen-logo.webp`: оригинальный логотип из предоставленного макета, область x=177, y=112, 194×182 пикселя. Тёмный фон сделан прозрачным; знак не перерисован. Это растровый исходник: для крупного вывода в будущем можно заменить оригинальным SVG/PNG от бренда.
- `public/images/snow-globe.webp`: отдельный шар, создан встроенным imagegen по визуальному референсу. 1024×1024, WebP с прозрачностью, около 253 КБ.
- `public/images/snow-globe-640.webp`: мобильный вариант 640×640, около 110 КБ.
- `public/images/tips-qr.png`: новый оригинальный PNG `Снимок экрана 2026—12—23 в 13.48.43.png`, 1147×1155 px, 32 967 байт. Скопирован побайтово без преобразования; заменяет ранее использовавшийся QR из `IMG_8097.jpg`. Пропорции и белые поля сохранены; CSS добавляет внешнее белое поле. Исходник, файл сайта и фактический вывод в Chromium/WebKit успешно декодированы локальным `CoreImage.CIDetector` macOS: содержимое одинаковое (152 байта). QR не генерировался, ссылка не открывалась, платёж не выполнялся.
- `public/images/grain.svg`: небольшой локальный фильтр фактуры; `favicon.svg`: простая векторная пиктограмма шара.
- Шрифты Cormorant Garamond и Manrope из пакетов Fontsource, размещены локально с лицензиями SIL Open Font License. Загружаются только нужные наборы символов.

Кнопки, все тексты и бумажная карточка реализованы на HTML/CSS. Движение снега и свет не запечены в изображение. Полный макет не используется как фон.

## Финальный промпт изображения шара

Использован встроенный imagegen, без CLI/API-ключей. Результат сохранён в ресурсах проекта, указанных выше.

> Use case: product-mockup. Asset type: isolated hero photograph for COFFEMEN New Year website. Input image is a style and exact object reference only, NOT an output layout. Create ONE photorealistic glass snow globe matching the LEFT snow globe in reference: round clear glass, warm amber reflections and delicate tiny golden snowfall, miniature cozy wooden coffee chalet with readable sign "COFFEMEN", lit golden windows, snowy pitched roof, snow-covered fir on left, antique glowing street lamp right, realistic deep fluffy snow inside. Dark polished wooden round pedestal with small brushed brass plaque reading "COFFEMEN". Whole object large, centered, straight-on, fits within square image with 4% margins. Beautiful expensive macro product photography, rich realistic detail, natural glass refraction, very dark coffee-brown tones and warm amber light. Transparent background, isolated object only including complete wooden pedestal. NO phone frame, NO website, NO headings, NO buttons, NO parchment, NO QR, NO hands, no surrounding objects or ground plane. Preserve the atmosphere and proportions of the reference.
