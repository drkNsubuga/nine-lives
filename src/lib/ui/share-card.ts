export interface CardInfo {
  won: boolean;
  lives: number;
  level: string;
  url: string;
}

/** Shareable PNG result card drawn on a canvas. Lives and a link only: no personal data. */
export async function makeCard(info: CardInfo): Promise<Blob | null> {
  const c = document.createElement('canvas');
  c.width = c.height = 1080;
  const x = c.getContext('2d');
  if (!x) return null;
  const g = x.createLinearGradient(0, 0, 0, 1080);
  g.addColorStop(0, info.won ? '#ffd9a0' : '#0b0d14');
  g.addColorStop(1, info.won ? '#5a7bd8' : '#161a28');
  x.fillStyle = g;
  x.fillRect(0, 0, 1080, 1080);
  x.textAlign = 'center';
  x.fillStyle = info.won ? '#2a1a0a' : '#ece6d8';
  x.font = '600 84px Georgia, serif';
  x.fillText('Nine Lives: Night Boda', 540, 200);
  x.font = 'italic 44px Georgia, serif';
  x.fillStyle = info.won ? '#4a2a10' : '#7fe0d0';
  x.fillText(info.won ? 'Delivered' : 'The road is quiet now', 540, 280);
  for (let i = 0; i < 9; i++) {
    const cx = 120 + i * 105;
    const lit = i < info.lives;
    x.globalAlpha = lit ? 1 : 0.25;
    x.fillStyle = lit ? '#ffb547' : '#555';
    if (lit) { x.shadowColor = '#ffb547'; x.shadowBlur = 30; }
    x.beginPath();
    x.ellipse(cx, 560, 34, 52, 0, 0, Math.PI * 2);
    x.fill();
    x.shadowBlur = 0;
  }
  x.globalAlpha = 1;
  x.fillStyle = info.won ? '#2a1a0a' : '#ece6d8';
  x.font = '600 64px Georgia, serif';
  x.fillText(`${info.lives} of 9 lanterns left`, 540, 760);
  x.font = '36px Georgia, serif';
  x.fillText(`${info.level}`, 540, 830);
  x.font = 'italic 38px Georgia, serif';
  x.fillText("Real riders don't get nine lives.", 540, 930);
  x.font = '30px system-ui, sans-serif';
  x.fillText(info.url, 540, 1010);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
}

export async function shareCard(info: CardInfo): Promise<void> {
  const blob = await makeCard(info);
  if (!blob) return;
  const file = new File([blob], 'nine-lives.png', { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Nine Lives: Night Boda', text: `${info.lives} of 9 lanterns left.`, url: info.url });
      return;
    } catch {
      /* user cancelled; fall through to download */
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = 'nine-lives.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
