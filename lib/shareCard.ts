/**
 * Draws the season-savings card as a 1080×1350 PNG (WhatsApp/Instagram
 * portrait size) using the app's own fonts, so it looks like the app.
 */
export interface ShareCardContent {
  dir: "rtl" | "ltr";
  brand: string;
  title: string;
  hero: string;
  heroSub: string;
  stats: { label: string; value: string }[];
  footer: string;
  accent: string;
}

function cssFont(variable: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderShareCard(c: ShareCardContent): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const urdu = cssFont("--font-urdu", "serif");
  const sans = cssFont("--font-sans", "sans-serif");
  const textFont = c.dir === "rtl" ? urdu : sans;

  if (document.fonts) {
    await Promise.all([
      document.fonts.load(`700 64px ${urdu}`, "بچت روپے"),
      document.fonts.load(`700 64px ${sans}`, "Rs 0123456789"),
    ]).catch(() => undefined);
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  // Warm field background
  ctx.fillStyle = "#FBF7EE";
  ctx.fillRect(0, 0, W, H);

  // Canal water at the bottom
  const grad = ctx.createLinearGradient(0, H - 300, 0, H);
  grad.addColorStop(0, "rgba(11,110,153,0.22)");
  grad.addColorStop(1, "rgba(11,110,153,0.45)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, H - 230);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H - 230 + Math.sin(x / 90) * 18);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Card
  ctx.save();
  ctx.shadowColor = "rgba(112,96,68,0.18)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, 70, 90, W - 140, 1010, 56);
  ctx.fill();
  ctx.restore();

  ctx.direction = c.dir;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = W / 2;

  ctx.fillStyle = "#0B6E99";
  ctx.font = `700 40px ${textFont}`;
  ctx.fillText(c.brand, cx, 175);

  ctx.fillStyle = "#4A524D";
  ctx.font = `400 44px ${textFont}`;
  ctx.fillText(c.title, cx, 285);

  ctx.fillStyle = c.accent;
  ctx.font = `700 132px ${c.dir === "rtl" ? urdu : sans}`;
  ctx.fillText(c.hero, cx, 460, W - 220);

  ctx.fillStyle = "#1F2421";
  ctx.font = `700 48px ${textFont}`;
  ctx.fillText(c.heroSub, cx, 620, W - 220);

  // Stats
  const top = 730;
  const rowH = 105;
  c.stats.forEach((s, i) => {
    const y = top + i * rowH;
    ctx.fillStyle = "#F4EFE2";
    roundRect(ctx, 130, y, W - 260, 84, 26);
    ctx.fill();
    ctx.fillStyle = "#4A524D";
    ctx.font = `400 36px ${textFont}`;
    ctx.textAlign = c.dir === "rtl" ? "right" : "left";
    ctx.fillText(s.label, c.dir === "rtl" ? W - 170 : 170, y + 44);
    ctx.fillStyle = "#1F2421";
    ctx.font = `700 38px ${textFont}`;
    ctx.textAlign = c.dir === "rtl" ? "left" : "right";
    ctx.fillText(s.value, c.dir === "rtl" ? 170 : W - 170, y + 44);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 40px ${textFont}`;
  ctx.fillText(c.footer, cx, H - 110, W - 160);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}
