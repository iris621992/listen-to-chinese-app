"use client";

import { useState } from "react";

export default function SmokeInteraction() {
  const [clicks, setClicks] = useState(0);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
      <button
        type="button"
        data-testid="character-smoke-button"
        onClick={() => setClicks((current) => current + 1)}
        style={{
          border: 0,
          borderRadius: 9,
          background: "var(--interactive-primary)",
          color: "var(--interactive-on-primary)",
          padding: "10px 18px",
          fontWeight: 700,
        }}
      >
        Kiểm tra tương tác
      </button>
      <output data-testid="character-smoke-result" aria-live="polite" style={{ color: "var(--text-secondary)", fontSize: 15 }}>
        {clicks > 0 ? `JavaScript hoạt động · đã nhấn ${clicks} lần` : "Chưa kiểm tra JavaScript"}
      </output>
    </div>
  );
}
