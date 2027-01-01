import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Share2, Sparkles, X } from 'lucide-react';
import type { ProfileData } from '../types/portfolio';

type ExportPresetId = 'ig-post' | 'ig-story' | 'og-banner';

interface ExportPreset {
  id: ExportPresetId;
  label: string;
  sizeLabel: string;
  width: number;
  height: number;
  filename: string;
}

const EXPORT_PRESETS: ExportPreset[] = [
  {
    id: 'ig-post',
    label: 'Instagram Post',
    sizeLabel: '1080 × 1350',
    width: 1080,
    height: 1350,
    filename: 'krishna-ladva-instagram-post.png',
  },
  {
    id: 'ig-story',
    label: 'Instagram Story',
    sizeLabel: '1080 × 1920',
    width: 1080,
    height: 1920,
    filename: 'krishna-ladva-instagram-story.png',
  },
  {
    id: 'og-banner',
    label: 'OG / LinkedIn Banner',
    sizeLabel: '1200 × 630',
    width: 1200,
    height: 630,
    filename: 'krishna-ladva-og-card.png',
  },
];

const ACCENT_THEMES = [
  { id: 'butter', label: 'Butter', color: '#FFF19E', secondary: '#C9ECD8', tertiary: '#DED5FF' },
  { id: 'pink', label: 'Blush', color: '#F6B7CB', secondary: '#FFF19E', tertiary: '#DED5FF' },
  { id: 'mint', label: 'Mint', color: '#C9ECD8', secondary: '#FFF19E', tertiary: '#F6B7CB' },
  { id: 'lilac', label: 'Lilac', color: '#DED5FF', secondary: '#F6B7CB', tertiary: '#C9ECD8' },
] as const;

interface ShareExportModalProps {
  open: boolean;
  onClose: () => void;
  profile: ProfileData;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawNeoChip(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  fontSize: number,
  padX: number,
  padY: number,
) {
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const textW = ctx.measureText(text).width;
  const w = textW + padX * 2;
  const h = fontSize + padY * 2;
  const r = h * 0.45;

  // Hard offset shadow
  ctx.fillStyle = '#29212B';
  drawRoundedRect(ctx, x + 5, y + 5, w, h, r);
  ctx.fill();

  // Fill + border
  ctx.fillStyle = bgColor;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#29212B';
  ctx.stroke();

  ctx.fillStyle = '#29212B';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + h / 2 + 1);
  return { width: w, height: h };
}

function drawPortraitCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) * 0.25;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawScrapbookCard(
  ctx: CanvasRenderingContext2D,
  preset: ExportPreset,
  profile: ProfileData,
  accent: (typeof ACCENT_THEMES)[number],
  caption: string,
  portraitImg: HTMLImageElement | null,
) {
  const { width: W, height: H, id } = preset;

  // 1. Cream paper background
  ctx.fillStyle = '#FFFAF0';
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle dot grid
  ctx.fillStyle = 'rgba(126, 40, 83, 0.14)';
  const gap = id === 'og-banner' ? 28 : 34;
  for (let x = gap / 2; x < W; x += gap) {
    for (let y = gap / 2; y < H; y += gap) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Outer ink frame
  const borderPad = id === 'og-banner' ? 18 : 26;
  ctx.lineWidth = id === 'og-banner' ? 6 : 8;
  ctx.strokeStyle = '#29212B';
  drawRoundedRect(ctx, borderPad, borderPad, W - borderPad * 2, H - borderPad * 2, 24);
  ctx.stroke();

  const nameParts = profile.name.trim().split(/\s+/);
  const firstName = (nameParts[0] || 'Krishna').toUpperCase();
  const lastName = nameParts.slice(1).join(' ') || 'Ladva';
  const cleanCaption = caption.trim() || 'Ctrl + Curiosity';

  if (id === 'og-banner') {
    // Landscape 1200x630
    const leftX = 68;

    // Role kicker
    drawNeoChip(ctx, "BCA '26 · AHMEDABAD, IN", leftX, 58, accent.secondary, 16, 18, 8);

    // Big serif title
    ctx.fillStyle = '#29212B';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '800 84px "Fraunces", Georgia, serif';
    ctx.fillText(firstName, leftX, 186);

    ctx.fillStyle = '#7E2853';
    ctx.font = 'italic 700 80px "Fraunces", Georgia, serif';
    ctx.fillText(lastName, leftX, 260);

    // Marker highlight role bar
    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
    const roleText = profile.roleTitle || 'Aspiring AI Automation Specialist';
    const roleW = Math.min(620, ctx.measureText(roleText).width + 28);
    ctx.fillStyle = accent.color;
    drawRoundedRect(ctx, leftX - 8, 286, roleW, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#29212B';
    ctx.textBaseline = 'middle';
    ctx.fillText(roleText, leftX + 6, 309);

    ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#524656';
    ctx.fillText('Trigger → AI Agent → Action → Result', leftX, 366);

    // Feature chips
    let cx = leftX;
    const c1 = drawNeoChip(ctx, 'KL Automate · 12 AI Tools', cx, 408, '#C9ECD8', 18, 18, 10);
    cx += c1.width + 16;
    drawNeoChip(ctx, 'Gemini API · TS · Python', cx, 408, accent.tertiary, 18, 18, 10);

    drawNeoChip(ctx, 'Live Portfolio & Workflow Builder', leftX, 474, '#F6B7CB', 18, 18, 10);

    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillStyle = '#524656';
    ctx.fillText('krishnaladva25@gmail.com', leftX, 558);

    // Tilted polaroid right
    ctx.save();
    ctx.translate(945, 318);
    ctx.rotate(0.055);
    const pw = 340;
    const ph = 420;

    ctx.fillStyle = '#29212B';
    drawRoundedRect(ctx, -pw / 2 + 10, -ph / 2 + 10, pw, ph, 10);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, -pw / 2, -ph / 2, pw, ph, 10);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#29212B';
    ctx.stroke();

    const ix = -pw / 2 + 20;
    const iy = -ph / 2 + 20;
    const iw = pw - 40;
    const ih = ph - 92;
    ctx.fillStyle = '#F7DEC8';
    ctx.fillRect(ix, iy, iw, ih);
    if (portraitImg) {
      drawPortraitCover(ctx, portraitImg, ix, iy, iw, ih);
    } else {
      ctx.fillStyle = '#7E2853';
      ctx.font = '700 88px "Fraunces", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KL', ix + iw / 2, iy + ih / 2);
      ctx.textAlign = 'left';
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#29212B';
    ctx.strokeRect(ix, iy, iw, ih);

    // Washi tape
    ctx.save();
    ctx.rotate(-0.08);
    ctx.fillStyle = 'rgba(245, 222, 179, 0.92)';
    ctx.fillRect(-58, -ph / 2 - 18, 116, 30);
    ctx.strokeStyle = 'rgba(41, 33, 43, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-58, -ph / 2 - 18, 116, 30);
    ctx.restore();

    ctx.fillStyle = '#29212B';
    ctx.font = '600 28px "Caveat", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanCaption, 0, ph / 2 - 34);
    ctx.textAlign = 'left';
    ctx.restore();
    return;
  }

  // Portrait layouts: ig-post (1080x1350) and ig-story (1080x1920)
  const isStory = id === 'ig-story';
  const topY = isStory ? 110 : 76;

  // Top strip chips
  const k1 = drawNeoChip(ctx, 'NEW PORTFOLIO DROP', 76, topY, accent.color, isStory ? 24 : 22, 22, 11);
  drawNeoChip(ctx, "BCA '26", 76 + k1.width + 18, topY, '#FFFFFF', isStory ? 24 : 22, 20, 11);

  // Title
  const titleY = isStory ? 275 : 225;
  ctx.fillStyle = '#29212B';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `800 ${isStory ? 124 : 112}px "Fraunces", Georgia, serif`;
  ctx.fillText(firstName, 76, titleY);

  ctx.fillStyle = '#7E2853';
  ctx.font = `italic 700 ${isStory ? 118 : 104}px "Fraunces", Georgia, serif`;
  ctx.fillText(lastName, 76, titleY + (isStory ? 105 : 92));

  // Highlighted role line
  const roleY = titleY + (isStory ? 142 : 122);
  ctx.font = `700 ${isStory ? 34 : 30}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const roleText = profile.roleTitle || 'Aspiring AI Automation Specialist';
  const roleW = Math.min(928, ctx.measureText(roleText).width + 34);
  ctx.fillStyle = accent.color;
  drawRoundedRect(ctx, 68, roleY, roleW, isStory ? 56 : 50, 12);
  ctx.fill();
  ctx.fillStyle = '#29212B';
  ctx.textBaseline = 'middle';
  ctx.fillText(roleText, 85, roleY + (isStory ? 29 : 26));

  // Centered tilted Polaroid
  const polaroidCenterY = isStory ? 895 : 700;
  const pw = isStory ? 600 : 490;
  const ph = isStory ? 710 : 570;

  ctx.save();
  ctx.translate(W / 2, polaroidCenterY);
  ctx.rotate(-0.025);

  ctx.fillStyle = '#29212B';
  drawRoundedRect(ctx, -pw / 2 + 12, -ph / 2 + 12, pw, ph, 14);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -pw / 2, -ph / 2, pw, ph, 14);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#29212B';
  ctx.stroke();

  const ix = -pw / 2 + 26;
  const iy = -ph / 2 + 26;
  const iw = pw - 52;
  const ih = ph - 122;
  ctx.fillStyle = '#F7DEC8';
  ctx.fillRect(ix, iy, iw, ih);
  if (portraitImg) {
    drawPortraitCover(ctx, portraitImg, ix, iy, iw, ih);
  } else {
    ctx.fillStyle = '#7E2853';
    ctx.font = '700 120px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KL', ix + iw / 2, iy + ih / 2);
    ctx.textAlign = 'left';
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#29212B';
  ctx.strokeRect(ix, iy, iw, ih);

  // Washi tape
  ctx.save();
  ctx.rotate(0.05);
  ctx.fillStyle = 'rgba(245, 222, 179, 0.94)';
  ctx.fillRect(-84, -ph / 2 - 22, 168, 40);
  ctx.strokeStyle = 'rgba(41, 33, 43, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-84, -ph / 2 - 22, 168, 40);
  ctx.restore();

  // Caption
  ctx.fillStyle = '#29212B';
  ctx.font = `600 ${isStory ? 44 : 38}px "Caveat", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanCaption, 0, ph / 2 - 46);
  ctx.textAlign = 'left';
  ctx.restore();

  // Feature box below Polaroid
  const boxY = isStory ? 1330 : 1035;
  const boxW = W - 152;
  const boxH = isStory ? 340 : 210;

  ctx.fillStyle = '#29212B';
  drawRoundedRect(ctx, 84, boxY + 8, boxW, boxH, 20);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 76, boxY, boxW, boxH, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#29212B';
  ctx.stroke();

  const innerX = 110;
  ctx.fillStyle = '#7E2853';
  ctx.font = `700 ${isStory ? 22 : 19}px "JetBrains Mono", monospace`;
  ctx.textBaseline = 'top';
  ctx.fillText('FEATURED IN THIS BUILD', innerX, boxY + (isStory ? 36 : 26));

  ctx.fillStyle = '#29212B';
  ctx.font = `700 ${isStory ? 42 : 34}px "Fraunces", Georgia, serif`;
  ctx.fillText('KL Automate · 12 Live AI Tools', innerX, boxY + (isStory ? 76 : 58));

  ctx.fillStyle = '#524656';
  ctx.font = `600 ${isStory ? 26 : 22}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('Trigger  →  AI Agent  →  Action  →  Result', innerX, boxY + (isStory ? 138 : 106));

  // Chips row
  const chipY = boxY + (isStory ? 210 : 144);
  const c1 = drawNeoChip(ctx, 'Gemini API', innerX, chipY, accent.secondary, isStory ? 22 : 19, 20, 9);
  const c2 = drawNeoChip(ctx, 'Workflow Canvas', innerX + c1.width + 14, chipY, accent.tertiary, isStory ? 22 : 19, 20, 9);
  if (isStory) {
    drawNeoChip(ctx, 'Python · TS', innerX + c1.width + c2.width + 28, chipY, '#F6B7CB', 22, 20, 9);
  } else {
    drawNeoChip(ctx, 'Python · TS', innerX + c1.width + c2.width + 14, chipY, '#F6B7CB', 19, 18, 9);
  }

  if (isStory) {
    drawNeoChip(ctx, 'Swipe up or visit link in bio  ↗', 76, 1740, accent.color, 26, 28, 14);
  } else {
    ctx.fillStyle = '#524656';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ahmedabad, IN · @ladva_2509', 76, 1286);
  }
}

export default function ShareExportModal({ open, onClose, profile }: ShareExportModalProps) {
  const [presetId, setPresetId] = useState<ExportPresetId>('ig-post');
  const [accentId, setAccentId] = useState<(typeof ACCENT_THEMES)[number]['id']>('butter');
  const [caption, setCaption] = useState('Ctrl + Curiosity');
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [portraitImg, setPortraitImg] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activePreset = EXPORT_PRESETS.find((p) => p.id === presetId) ?? EXPORT_PRESETS[0];
  const activeAccent = ACCENT_THEMES.find((t) => t.id === accentId) ?? ACCENT_THEMES[0];

  useEffect(() => {
    if (!open) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setPortraitImg(img);
    img.onerror = () => setPortraitImg(null);
    img.src = '/bookstore-portrait.jpg';
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = activePreset.width;
    canvas.height = activePreset.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const render = () => {
      if (cancelled) return;
      drawScrapbookCard(ctx, activePreset, profile, activeAccent, caption, portraitImg);
    };

    render();
    // Re-render once web fonts settle so Fraunces/Caveat look razor sharp
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      void document.fonts.ready.then(render);
    }
    return () => {
      cancelled = true;
    };
  }, [open, activePreset, activeAccent, caption, portraitImg, profile]);

  if (!open) return null;

  async function handleDownloadPng() {
    if (!canvasRef.current) return;
    setDownloading(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob(resolve, 'image/png'),
      );
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = activePreset.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setDownloading(false);
    }
  }

  async function handleCopyLink() {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-export-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29212b]/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="paper-dots-bg flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[#29212b] bg-[#fffaf0] shadow-[8px_8px_0_#29212b]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-[#29212b] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg border border-[#29212b] bg-[#fff19e] shadow-[2px_2px_0_#29212b]">
              <Share2 className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
            </span>
            <div>
              <h2 id="share-export-title" className="font-editorial text-xl font-semibold text-[#29212b]">
                Share &amp; Export Cards
              </h2>
              <p className="text-xs text-[#524656]">
                Download ready-to-post Instagram &amp; OpenGraph portfolio cards
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share and export modal"
            className="paper-btn-secondary inline-flex h-9 w-9 items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Live Canvas Preview */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#29212b]/25 bg-[#f4efe4] p-4 lg:col-span-7">
            <canvas
              ref={canvasRef}
              aria-label={`${activePreset.label} preview`}
              className="max-h-[420px] w-auto max-w-full rounded-lg border border-[#29212b] bg-white shadow-[4px_4px_0_#29212b]"
            />
            <p className="mt-3 font-mono text-[11px] font-semibold text-[#524656]">
              {activePreset.label} · {activePreset.sizeLabel} px (PNG)
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#7e2853]">Format</p>
              <div className="mt-2 grid grid-cols-1 gap-2">
                {EXPORT_PRESETS.map((preset) => {
                  const selected = preset.id === presetId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPresetId(preset.id)}
                      className={`flex items-center justify-between rounded-lg border border-[#29212b] px-3 py-2 text-left text-xs font-bold transition-transform hover:-translate-y-0.5 ${
                        selected
                          ? 'bg-[#fff19e] shadow-[3px_3px_0_#29212b]'
                          : 'bg-white shadow-[2px_2px_0_#29212b]'
                      }`}
                    >
                      <span>{preset.label}</span>
                      <span className="font-mono text-[11px] text-[#524656]">{preset.sizeLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#7e2853]">Accent</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ACCENT_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setAccentId(theme.id)}
                    style={{ backgroundColor: theme.color }}
                    className={`rounded-lg border border-[#29212b] px-3 py-1.5 text-xs font-bold text-[#29212b] ${
                      accentId === theme.id
                        ? 'ring-2 ring-[#7e2853] ring-offset-1 shadow-[2px_2px_0_#29212b]'
                        : 'opacity-85 hover:opacity-100'
                    }`}
                  >
                    {theme.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="share-export-caption"
                className="text-xs font-bold uppercase tracking-wider text-[#7e2853]"
              >
                Polaroid Caption
              </label>
              <input
                id="share-export-caption"
                type="text"
                maxLength={28}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Ctrl + Curiosity"
                className="mt-1.5 w-full rounded-lg border border-[#29212b] bg-white px-3 py-2 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
              />
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleDownloadPng()}
                className="paper-btn-primary inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold disabled:opacity-60"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{downloading ? 'Exporting PNG…' : `Download ${activePreset.label}`}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="paper-btn-secondary inline-flex w-full items-center justify-center gap-2 px-4 py-2 text-xs font-bold"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
                    <span>Portfolio Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Portfolio Link</span>
                  </>
                )}
              </button>
            </div>

            {/* Pre-rendered curated downloads */}
            <div className="rounded-xl border border-[#29212b]/25 bg-white p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#524656]">
                <Sparkles className="h-3.5 w-3.5 text-[#7e2853]" aria-hidden="true" />
                Social Media Pack (6 Ready JPGs)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <a
                  href="/instagram-snapshot.jpg"
                  download="krishna-ladva-instagram-post.jpg"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-[#f6b7cb]/45 px-2 py-1.5 text-[11px] font-bold text-[#29212b] hover:bg-[#f6b7cb]"
                >
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">IG Feed (3:4)</span>
                </a>
                <a
                  href="/social-story.jpg"
                  download="krishna-ladva-story-reel.jpg"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-[#fff19e]/75 px-2 py-1.5 text-[11px] font-bold text-[#29212b] hover:bg-[#fff19e]"
                >
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Story / Reel (9:16)</span>
                </a>
                <a
                  href="/social-kl-automate.jpg"
                  download="krishna-ladva-kl-automate-12-tools.jpg"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-[#ded5ff]/75 px-2 py-1.5 text-[11px] font-bold text-[#29212b] hover:bg-[#ded5ff]"
                >
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">12 AI Tools (1:1)</span>
                </a>
                <a
                  href="/social-open-to-roles.jpg"
                  download="krishna-ladva-open-to-roles.jpg"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-[#bbdafa]/65 px-2 py-1.5 text-[11px] font-bold text-[#29212b] hover:bg-[#bbdafa]"
                >
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Open Roles (1:1)</span>
                </a>
                <a
                  href="/social-workflow.jpg"
                  download="krishna-ladva-workflow-builder.jpg"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-[#ffdfcc]/80 px-2 py-1.5 text-[11px] font-bold text-[#29212b] hover:bg-[#ffdfcc]"
                >
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Workflow (16:9)</span>
                </a>
                <a
                  href="/og-share.jpg"
                  download="krishna-ladva-og-banner.jpg"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#29212b] bg-[#c9ecd8]/65 px-2 py-1.5 text-[11px] font-bold text-[#29212b] hover:bg-[#c9ecd8]"
                >
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">OG Banner (16:9)</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
