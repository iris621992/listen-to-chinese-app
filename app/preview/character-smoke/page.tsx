import Link from "next/link";
import surfaceStyles from "@/app/knowledge/vocabulary/[publicId]/VocabularyDetailSurface.module.css";
import SmokeInteraction from "./SmokeInteraction";

// Isolated Learner Preview access/hydration smoke-test; NOT a Character Detail page.
// RootLayout renders the production YunChinese Header and official brand assets.
export default function CharacterPreviewSmokePage() {
  return (
    <div className={surfaceStyles.surface}>
      <main
        data-testid="character-smoke-page"
        style={{ width: "min(100% - 32px, 1120px)", margin: "0 auto", padding: "30px 0 72px" }}
      >
        <nav aria-label="Đường dẫn" style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 20 }}>
          <Link href="/knowledge" style={{ color: "var(--interactive-secondary)" }}>Kiến thức</Link>
          {" / "}Hán tự{" / "}Kiểm tra Preview
        </nav>
        <section
          data-testid="character-smoke-shell"
          style={{
            background: "var(--surface-card)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 14,
            padding: "clamp(20px, 4vw, 34px)",
            boxShadow: "0 12px 32px rgba(45,48,42,.045)",
          }}
        >
          <p style={{ color: "var(--interactive-secondary)", fontSize: 13, fontWeight: 700, margin: "0 0 6px" }}>
            YUNCHINESE · CHARACTER PREVIEW SMOKE TEST
          </p>
          <h1 style={{ margin: "0 0 6px", fontSize: "clamp(26px, 4vw, 36px)" }}>Kiểm tra hiển thị Hán tự</h1>
          <p style={{ color: "var(--text-secondary)", margin: "0 0 18px" }}>
            Chỉ kiểm tra truy cập trang, Header YunChinese và hoạt động JavaScript.
            Đây không phải bài Hán tự đã biên soạn hoặc giao diện Character Detail chính thức.
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              flexWrap: "wrap",
              borderTop: "1px solid var(--border-subtle)",
              borderBottom: "1px solid var(--border-subtle)",
              padding: "18px 0",
              marginBottom: 20,
            }}
          >
            <span className="chinese-text" aria-label="Chữ thử hiển thị 清" style={{ fontSize: 68, color: "var(--brand-growth)" }}>清</span>
            <span style={{ color: "var(--text-secondary)", fontSize: 15 }}>Ký hiệu kiểm thử hiển thị chữ Hán — không chứa dữ liệu Knowledge.</span>
          </div>
          <SmokeInteraction />
        </section>
      </main>
    </div>
  );
}
