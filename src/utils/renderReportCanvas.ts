import { HealthReport, REPORT_TYPES, formatDateBR } from '../types/report';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar foto: ${src}`));
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

const CSS_LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/WhatsApp_Image_2026-04-13_at_17.02.26_173b9435.jpeg`;

export async function renderReportToBlob(report: HealthReport): Promise<Blob> {
  const W = 1080;
  const PAD = 56;
  const INNER_W = W - PAD * 2;
  const LOGO_BOX_W = 240;
  const LOGO_BOX_H = 88;
  const HEADER_TEXT_W = INNER_W - LOGO_BOX_W - 32;

  // Create offscreen measurement canvas
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;

  mCtx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  const workSiteLines = wrapText(mCtx, report.workSite || '—', HEADER_TEXT_W - 80);

  mCtx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  const headlineLines = wrapText(mCtx, report.headlineTitle || report.activity, INNER_W - 48);

  mCtx.font = '400 24px "Public Sans", sans-serif';
  const descLines = wrapText(mCtx, report.description || '', INNER_W - 48);

  mCtx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  const closingLines = report.closingPhrase
    ? wrapText(mCtx, report.closingPhrase, INNER_W - 48)
    : [];

  // Load logo safely
  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await loadImage(CSS_LOGO_SRC);
  } catch {
    logoImg = null;
  }

  // Load photos safely
  const loadedPhotos: { img: HTMLImageElement; caption: string }[] = [];
  for (const photo of report.photos) {
    try {
      const img = await loadImage(photo.dataUrl);
      loadedPhotos.push({ img, caption: photo.caption });
    } catch {
      // Skip broken image gracefully
    }
  }

  // Compute dynamic height
  const topBannerH = 210 + Math.max(0, workSiteLines.length - 1) * 30;
  const programHeaderH = 128;
  const typeGridH = 176;
  const metaGridH = 132;
  const textCardH =
    56 +
    headlineLines.length * 36 +
    20 +
    descLines.length * 34 +
    (closingLines.length > 0 ? 22 + closingLines.length * 32 : 0) +
    36;

  // Photo grid layout height
  let photoSectionH = 0;
  if (loadedPhotos.length === 1) {
    photoSectionH = 540 + (loadedPhotos[0].caption ? 42 : 0) + 32;
  } else if (loadedPhotos.length === 2) {
    const hasCaptions = loadedPhotos.some((p) => p.caption.trim());
    photoSectionH = 380 + (hasCaptions ? 46 : 0) + 32;
  } else if (loadedPhotos.length >= 3) {
    const rows = Math.ceil(loadedPhotos.length / 2);
    photoSectionH = rows * 350 + (rows - 1) * 20 + 32;
  }

  const signatureH = 124;
  const mottoFooterH = 74;

  const totalH =
    topBannerH +
    programHeaderH +
    typeGridH +
    metaGridH +
    textCardH +
    photoSectionH +
    signatureH +
    mottoFooterH +
    48;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d')!;

  // White background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, totalH);

  // 1. Top Institutional Header (Navy)
  ctx.fillStyle = '#0F2942';
  ctx.fillRect(0, 0, W, topBannerH);

  // Subtle top cobalt accent line
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(0, 0, W, 10);

  // CSS Construtora logo badge on top right
  const badgeX = W - PAD - LOGO_BOX_W;
  const badgeY = 38;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, badgeX, badgeY, LOGO_BOX_W, LOGO_BOX_H, 16);
  ctx.fill();

  if (logoImg) {
    const padInner = 14;
    const availW = LOGO_BOX_W - padInner * 2;
    const availH = LOGO_BOX_H - padInner * 2;
    const ratio = Math.min(availW / logoImg.width, availH / logoImg.height);
    const drawW = logoImg.width * ratio;
    const drawH = logoImg.height * ratio;
    const drawX = badgeX + (LOGO_BOX_W - drawW) / 2;
    const drawY = badgeY + (LOGO_BOX_H - drawH) / 2;
    ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
  } else {
    ctx.fillStyle = '#0F2942';
    ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CSS', badgeX + 84, badgeY + 56);
  }

  // Project + EPS + Worksite
  let y = 48;
  ctx.fillStyle = '#93C5FD';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(`PROJETO: ${report.project || '—'}`, PAD, y);

  y += 40;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`EPS: ${report.eps || '—'}`, PAD, y);

  y += 40;
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OBRA:', PAD, y);
  ctx.fillStyle = '#F8FAFC';
  workSiteLines.forEach((line, idx) => {
    ctx.fillText(line, PAD + 78, y + idx * 30);
  });

  // 2. Program Banner ("SAÚDE EM AÇÃO")
  y = topBannerH;
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, y, W, programHeaderH);

  ctx.fillStyle = '#0F2942';
  ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(report.programTitle || 'SAÚDE EM AÇÃO', PAD, y + 58);

  ctx.fillStyle = '#1D63B8';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    report.reportSubtitle || 'REPORTE DE AÇÕES & TREINAMENTO – 2026',
    PAD,
    y + 98
  );

  // Divider
  y += programHeaderH;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, y, W, 2);

  // 3. Report Type Grid
  y += 22;
  ctx.fillStyle = '#475569';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TIPO DE AÇÃO:', PAD, y + 18);

  const gridTop = y + 34;
  const colW = INNER_W / 2;
  REPORT_TYPES.forEach((typeItem, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ix = PAD + col * colW;
    const iy = gridTop + row * 40;
    const isChecked = report.selectedType === typeItem;

    // Checkbox box
    drawRoundedRect(ctx, ix, iy, 26, 26, 6);
    if (isChecked) {
      ctx.fillStyle = '#1D63B8';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('X', ix + 6.5, iy + 20);
    } else {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = isChecked ? '#0F2942' : '#475569';
    ctx.font = isChecked
      ? '700 19px "Plus Jakarta Sans", sans-serif'
      : '500 19px "Public Sans", sans-serif';
    ctx.fillText(typeItem, ix + 38, iy + 20);
  });

  // 4. Local / Atividade / Data Box
  y = topBannerH + programHeaderH + typeGridH;
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, PAD, y, INNER_W, 114, 14);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LOCAL:', PAD + 22, y + 34);
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 21px "Public Sans", sans-serif';
  ctx.fillText(report.local || '—', PAD + 102, y + 34, INNER_W - 130);

  // Horizontal divider inside box
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(PAD + 20, y + 54, INNER_W - 40, 1);

  ctx.fillStyle = '#64748B';
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ATIVIDADE:', PAD + 22, y + 90);
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 21px "Public Sans", sans-serif';
  ctx.fillText(report.activity || '—', PAD + 138, y + 90, INNER_W - 380);

  ctx.fillStyle = '#64748B';
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DATA:', W - PAD - 210, y + 90);
  ctx.fillStyle = '#1D63B8';
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.fillText(formatDateBR(report.date), W - PAD - 144, y + 90);

  // 5. Headline & Description Card
  y += metaGridH;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, PAD, y, INNER_W, textCardH - 18, 16);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  let ty = y + 48;
  ctx.fillStyle = '#0F2942';
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  headlineLines.forEach((line) => {
    ctx.fillText(line, PAD + 24, ty);
    ty += 36;
  });

  ty += 14;
  ctx.fillStyle = '#334155';
  ctx.font = '400 23px "Public Sans", sans-serif';
  descLines.forEach((line) => {
    if (line) ctx.fillText(line, PAD + 24, ty);
    ty += 34;
  });

  if (closingLines.length > 0) {
    ty += 16;
    ctx.fillStyle = '#1D63B8';
    ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
    closingLines.forEach((line) => {
      ctx.fillText(line, PAD + 24, ty);
      ty += 32;
    });
  }

  // 6. Field Photos
  y += textCardH;
  if (loadedPhotos.length === 1) {
    const p = loadedPhotos[0];
    drawCoverImage(ctx, p.img, PAD, y, INNER_W, 520, 16);
    if (p.caption.trim()) {
      ctx.fillStyle = '#475569';
      ctx.font = '500 18px "Public Sans", sans-serif';
      ctx.fillText(p.caption, PAD + 6, y + 550, INNER_W - 12);
    }
  } else if (loadedPhotos.length === 2) {
    const gap = 20;
    const itemW = (INNER_W - gap) / 2;
    loadedPhotos.forEach((p, idx) => {
      const px = PAD + idx * (itemW + gap);
      drawCoverImage(ctx, p.img, px, y, itemW, 360, 16);
      if (p.caption.trim()) {
        ctx.fillStyle = '#475569';
        ctx.font = '500 17px "Public Sans", sans-serif';
        ctx.fillText(p.caption, px + 4, y + 390, itemW - 8);
      }
    });
  } else if (loadedPhotos.length >= 3) {
    const gap = 20;
    const itemW = (INNER_W - gap) / 2;
    loadedPhotos.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const isLastOdd =
        idx === loadedPhotos.length - 1 && loadedPhotos.length % 2 === 1;
      const px = PAD + col * (itemW + gap);
      const py = y + row * (330 + 20);
      const drawW = isLastOdd ? INNER_W : itemW;
      drawCoverImage(ctx, p.img, px, py, drawW, 300, 16);
      if (p.caption.trim()) {
        ctx.fillStyle = '#475569';
        ctx.font = '500 16px "Public Sans", sans-serif';
        ctx.fillText(p.caption, px + 4, py + 324, drawW - 8);
      }
    });
  }

  // 7. Team Signature & Responsible
  y += photoSectionH + 8;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(PAD, y, INNER_W, 2);

  ctx.fillStyle = '#0F2942';
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    report.teamSignature ||
      'CSS Construtora S/A – Equipe de Saúde e Segurança do Trabalho.',
    PAD,
    y + 42
  );

  ctx.fillStyle = '#475569';
  ctx.font = '600 20px "Public Sans", sans-serif';
  ctx.fillText(
    `RESPONSÁVEL PELA AÇÃO: ${report.responsible || '—'}`,
    PAD,
    y + 82
  );

  // 8. Motto Footer
  const footerY = totalH - mottoFooterH;
  ctx.fillStyle = '#0F2942';
  ctx.fillRect(0, footerY, W, mottoFooterH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  const mottoText = report.zeroAccidentMotto || 'NOSSA META DIÁRIA É ZERO ACIDENTES';
  const mottoW = ctx.measureText(mottoText).width;
  ctx.fillText(mottoText, (W - mottoW) / 2, footerY + 46);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Não foi possível gerar a imagem do relatório.'));
      },
      'image/png',
      1.0
    );
  });
}

export function formatReportAsWhatsAppText(report: HealthReport): string {
  const typeLines = REPORT_TYPES.map((t) =>
    t === report.selectedType ? `( X ) ${t}` : `(   ) ${t}`
  ).join('\n');

  const lines = [
    `*PROJETO:* ${report.project}`,
    `*EPS:* ${report.eps}`,
    `*OBRA:* ${report.workSite}`,
    '',
    `🚑 *${report.programTitle}*`,
    `*${report.reportSubtitle}*`,
    '',
    `*TIPO:*`,
    typeLines,
    '',
    `*LOCAL:* ${report.local}`,
    `*ATIVIDADE:* ${report.activity}`,
    `*DATA:* ${formatDateBR(report.date)}`,
    '',
    `🚑 *${report.headlineTitle}*`,
    '',
    report.description,
    report.closingPhrase ? `\n${report.closingPhrase}` : '',
    `${report.teamSignature} 💙`,
    '',
    `*RESPONSÁVEL PELA AÇÃO:* ${report.responsible}`,
    '',
    `*${report.zeroAccidentMotto}*`,
  ];

  return lines.filter((l) => l !== undefined).join('\n');
}
