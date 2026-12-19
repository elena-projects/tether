import { Language } from '../types';

type CardData = {
  language: Language;
  feeling: string;
  exerciseTitle: string;
  text: string;
  takeaway: string;
};

const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number) => {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    const parts = /[\u3400-\u9fff]/.test(paragraph) ? [...paragraph] : paragraph.split(/(\s+)/);
    for (const part of parts) {
      const candidate = line + part;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line.trim());
        line = part.trimStart();
      } else {
        line = candidate;
      }
    }
    if (line.trim() || !paragraph) lines.push(line.trim());
  }
  return lines;
};

const drawLines = (ctx: CanvasRenderingContext2D, lines: string[], x: number, y: number, lineHeight: number, maxLines = 9) => {
  const visible = lines.slice(0, maxLines);
  visible.forEach((line, index) => {
    const suffix = index === maxLines - 1 && lines.length > maxLines ? '…' : '';
    ctx.fillText(`${line}${suffix}`, x, y + index * lineHeight);
  });
  return y + visible.length * lineHeight;
};

export const downloadReflectionCard = async ({ language, feeling, exerciseTitle, text, takeaway }: CardData) => {
  if ('fonts' in document) await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1600;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');

  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#C15B3C';
  ctx.fillRect(0, 0, 18, canvas.height);

  ctx.fillStyle = '#2D2926';
  ctx.font = '700 34px Lato, Arial, sans-serif';
  ctx.letterSpacing = '9px';
  ctx.fillText('TETHER', 92, 110);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = '#7B7069';
  ctx.font = '24px Lato, Arial, sans-serif';
  ctx.fillText(new Date().toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }), 92, 158);

  ctx.fillStyle = '#C15B3C';
  ctx.font = '600 25px Lato, Arial, sans-serif';
  ctx.fillText(language === 'zh' ? '此刻，我听见自己说' : 'IN THIS MOMENT, I HEAR MYSELF SAY', 92, 270);
  ctx.fillStyle = '#2D2926';
  ctx.font = '46px Georgia, "Songti SC", serif';
  let y = drawLines(ctx, wrapText(ctx, `“${feeling}”`, 1016), 92, 350, 70, 3) + 48;

  ctx.strokeStyle = '#DED5CD';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(92, y);
  ctx.lineTo(1108, y);
  ctx.stroke();
  y += 72;

  ctx.fillStyle = '#C15B3C';
  ctx.font = '600 25px Lato, Arial, sans-serif';
  ctx.fillText(exerciseTitle, 92, y);
  y += 64;
  ctx.fillStyle = '#403A36';
  ctx.font = '34px Georgia, "Songti SC", serif';
  y = drawLines(ctx, wrapText(ctx, text, 1016), 92, y, 54, 8) + 50;

  const takeawayY = Math.max(y, 1290);
  ctx.fillStyle = '#F3E9E4';
  ctx.fillRect(72, takeawayY, 1056, 150);
  ctx.fillStyle = '#7D3E2C';
  ctx.font = '29px Georgia, "Songti SC", serif';
  drawLines(ctx, wrapText(ctx, `“${takeaway}”`, 960), 120, takeawayY + 58, 43, 2);

  ctx.fillStyle = '#8B817B';
  ctx.font = '21px Lato, Arial, sans-serif';
  ctx.fillText(language === 'zh' ? '只属于你的这一刻 · tether.elenaprojects.cc' : 'A moment that belongs to you · tether.elenaprojects.cc', 92, 1540);

  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Could not create image')), 'image/png'));
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tether-reflection-${new Date().toISOString().slice(0, 10)}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
