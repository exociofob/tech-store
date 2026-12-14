"use client";

/**
 * Ошибка в самом корневом layout (шапка, провайдеры). Заменяет весь документ,
 * поэтому здесь свои <html> и <body> и стили без зависимостей от остального сайта.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="uk">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#09090b",
          color: "#fafafa",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <div style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Щось пішло не так</h1>
          <p style={{ color: "#a1a1aa", margin: "0 0 24px" }}>Сайт тимчасово не відповідає. Спробуйте оновити сторінку.</p>
          <button
            type="button"
            onClick={reset}
            style={{
              padding: "12px 24px",
              borderRadius: 12,
              border: 0,
              background: "linear-gradient(90deg, #2563eb, #9333ea)",
              color: "#fff",
              fontWeight: 600,
              fontSize: 16,
              cursor: "pointer",
            }}
          >
            Спробувати ще раз
          </button>
        </div>
      </body>
    </html>
  );
}
