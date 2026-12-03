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
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

const CSS_LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/WhatsApp_Image_2026-04-13_at_17.02.26_173b9435.jpeg`;

export async function renderReportToBlob(report: HealthReport): Promise<Blob> {
  const W = 1080;
  const PAD = 48;
  const INNER_W = W - PAD * 2;
  const LOGO_BOX_W = 240;
  const LOGO_BOX_H = 92;
  const HEADER_TEXT_W = INNER_W - LOGO_BOX_W - 28;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;

  mCtx.font = '600 25px "Plus Jakarta Sans", sans-serif';
  const workSiteLines = wrapText(mCtx, report.workSite || '—', HEADER_TEXT_W - 84);

  mCtx.font = '600 24px "Public Sans", sans-serif';
  const localLines = wrapText(mCtx, report.local || '—', INNER_W - 44);
  const activityLines = wrapText(mCtx, report.activity || '—', INNER_W - 280);

  mCtx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  const headlineLines = wrapText(
    mCtx,
    report.headlineTitle || report.activity || 'Resumo da Ação',
    INNER_W - 48
  );

  mCtx.font = '400 26px "Public Sans", sans-serif';
  const descLines = report.description.trim()
    ? wrapText(mCtx, report.description, INNER_W - 48)
    : [];

  mCtx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  const closingLines = report.closingPhrase.trim()
    ? wrapText(mCtx, report.closingPhrase, INNER_W - 48)
    : [];

  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await loadImage(CSS_LOGO_SRC);
  } catch {
    logoImg = null;
  }

  const loadedPhotos: { img: HTMLImageElement; caption: string }[] = [];
  for (const photo of report.photos) {
    try {
      const img = await loadImage(photo.dataUrl);
      loadedPhotos.push({ img, caption: photo.caption });
    } catch {
      // Skip broken image gracefully
    }
  }

  // Dynamic section heights with generous readable spacing
  const topBannerH = Math.max(216, 178 + Math.max(0, workSiteLines.length - 1) * 34);
  const programHeaderH = 140;
  const typeGridH = 228;

  const localBoxH = 44 + Math.max(1, localLines.length) * 32 + 16;
  const actBoxH = 44 + Math.max(1, activityLines.length) * 32 + 18;
  const metaBoxH = localBoxH + actBoxH;

  const textCardInnerH =
    36 +
    headlineLines.length * 42 +
    (descLines.length > 0 ? 18 + descLines.length * 36 : 0) +
    (closingLines.length > 0 ? 18 + closingLines.length * 36 : 0) +
    32;

  // Photo grid layout height
  let photoSectionH = 0;
  if (loadedPhotos.length > 0) {
    photoSectionH += 44; // Section heading
  }
  if (loadedPhotos.length === 1) {
    const capH = loadedPhotos[0].caption.trim() ? 46 : 0;
    photoSectionH += 560 + capH + 16;
  } else if (loadedPhotos.length === 2) {
    const hasCaptions = loadedPhotos.some((p) => p.caption.trim());
    photoSectionH += 390 + (hasCaptions ? 46 : 0) + 16;
  } else if (loadedPhotos.length >= 3) {
    const rows = Math.ceil(loadedPhotos.length / 2);
    const anyCaptions = loadedPhotos.some((p) => p.caption.trim());
    const rowH = anyCaptions ? 380 : 340;
    photoSectionH += rows * rowH + (rows - 1) * 20 + 16;
  }

  const signatureH = 132;
  const mottoFooterH = 82;

  const totalH =
    topBannerH +
    programHeaderH +
    28 +
    typeGridH +
    20 +
    metaBoxH +
    24 +
    textCardInnerH +
    28 +
    photoSectionH +
    16 +
    signatureH +
    mottoFooterH;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d')!;

  // White background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, totalH);

  // 1. Top Institutional Header
  ctx.fillStyle = '#0F2942';
  ctx.fillRect(0, 0, W, topBannerH);

  ctx.fillStyle = '#1D63B8';
  ctx.fillRect(0, 0, W, 10);

  // CSS Construtora logo badge
  const badgeX = W - PAD - LOGO_BOX_W;
  const badgeY = Math.round((topBannerH - LOGO_BOX_H) / 2) + 4;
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
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CSS', badgeX + 82, badgeY + 58);
  }

  let y = 52;
  ctx.fillStyle = '#93C5FD';
  ctx.font = '700 23px "JetBrains Mono", monospace';
  ctx.fillText(`PROJETO: ${report.project || '—'}`, PAD, y);

  y += 44;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`EPS: ${report.eps || '—'}`, PAD, y, HEADER_TEXT_W);

  y += 42;
  ctx.fillStyle = '#93C5FD';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OBRA:', PAD, y);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
  workSiteLines.forEach((line, idx) => {
    ctx.fillText(line, PAD + 84, y + idx * 34);
  });

  // 2. Program Banner
  y = topBannerH;
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, y, W, programHeaderH);

  ctx.fillStyle = '#0F2942';
  ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(report.programTitle || 'SAÚDE EM AÇÃO', PAD, y + 62);

  ctx.fillStyle = '#1D63B8';
  ctx.font = '700 25px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    report.reportSubtitle || 'REPORTE DE AÇÕES & TREINAMENTO – 2026*',
    PAD,
    y + 106
  );

  y += programHeaderH;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, y, W, 2);

  // 3. Report Type Grid
  y += 28;
  ctx.fillStyle = '#475569';
  ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TIPO DE AÇÃO', PAD, y + 20);

  const gridTop = y + 36;
  const gapCol = 16;
  const colW = (INNER_W - gapCol) / 2;
  const itemRowH = 54;
  REPORT_TYPES.forEach((typeItem, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ix = PAD + col * (colW + gapCol);
    const iy = gridTop + row * (itemRowH + 10);
    const isChecked = report.selectedType === typeItem;

    drawRoundedRect(ctx, ix, iy, colW, itemRowH, 12);
    ctx.fillStyle = isChecked ? '#EFF6FF' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = isChecked ? '#1D63B8' : '#CBD5E1';
    ctx.lineWidth = isChecked ? 2.5 : 1.5;
    ctx.stroke();

    const cbX = ix + 14;
    const cbY = iy + 13;
    drawRoundedRect(ctx, cbX, cbY, 28, 28, 7);
    if (isChecked) {
      ctx.fillStyle = '#1D63B8';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('X', cbX + 7.5, cbY + 21);
    } else {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = isChecked ? '#0F2942' : '#475569';
    ctx.font = isChecked
      ? '700 21px "Plus Jakarta Sans", sans-serif'
      : '500 20px "Public Sans", sans-serif';
    ctx.fillText(typeItem, cbX + 40, iy + 34, colW - 64);
  });

  // 4. Local / Atividade / Data Box
  y += typeGridH + 20;
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, PAD, y, INNER_W, metaBoxH, 16);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LOCAL', PAD + 22, y + 32);
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 24px "Public Sans", sans-serif';
  localLines.forEach((line, idx) => {
    ctx.fillText(line, PAD + 22, y + 66 + idx * 32);
  });

  const midLineY = y + localBoxH;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(PAD, midLineY, INNER_W, 2);

  ctx.fillStyle = '#64748B';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ATIVIDADE', PAD + 22, midLineY + 32);
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 24px "Public Sans", sans-serif';
  activityLines.forEach((line, idx) => {
    ctx.fillText(line, PAD + 22, midLineY + 66 + idx * 32);
  });

  // Vertical divider before Date
  const dateColX = W - PAD - 230;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(dateColX, midLineY, 2, actBoxH);

  ctx.fillStyle = '#64748B';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DATA', dateColX + 22, midLineY + 32);
  ctx.fillStyle = '#1D63B8';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(formatDateBR(report.date) || '—', dateColX + 22, midLineY + 68);

  // 5. Headline & Description Card
  y += metaBoxH + 24;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, PAD, y, INNER_W, textCardInnerH, 16);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  let ty = y + 50;
  ctx.fillStyle = '#0F2942';
  ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  headlineLines.forEach((line) => {
    ctx.fillText(line, PAD + 24, ty);
    ty += 42;
  });

  if (descLines.length > 0) {
    ty += 14;
    ctx.fillStyle = '#1E293B';
    ctx.font = '400 26px "Public Sans", sans-serif';
    descLines.forEach((line) => {
      ctx.fillText(line, PAD + 24, ty);
      ty += 36;
    });
  }

  if (closingLines.length > 0) {
    ty += 16;
    ctx.fillStyle = '#1D63B8';
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    closingLines.forEach((line) => {
      ctx.fillText(line, PAD + 24, ty);
      ty += 36;
    });
  }

  // 6. Field Photos
  y += textCardInnerH + 28;
  if (loadedPhotos.length > 0) {
    ctx.fillStyle = '#475569';
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('REGISTROS FOTOGRÁFICOS', PAD, y + 20);

    const countLabel = `${loadedPhotos.length} ${
      loadedPhotos.length === 1 ? 'FOTO' : 'FOTOS'
    }`;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    const countW = ctx.measureText(countLabel).width;
    ctx.fillText(countLabel, W - PAD - countW, y + 20);

    const photosTop = y + 44;
    if (loadedPhotos.length === 1) {
      const p = loadedPhotos[0];
      drawCoverImage(ctx, p.img, PAD, photosTop, INNER_W, 540, 16);
      if (p.caption.trim()) {
        ctx.fillStyle = '#334155';
        ctx.font = '500 22px "Public Sans", sans-serif';
        ctx.fillText(p.caption, PAD + 6, photosTop + 576, INNER_W - 12);
      }
    } else if (loadedPhotos.length === 2) {
      const gap = 20;
      const itemW = (INNER_W - gap) / 2;
      loadedPhotos.forEach((p, idx) => {
        const px = PAD + idx * (itemW + gap);
        drawCoverImage(ctx, p.img, px, photosTop, itemW, 370, 16);
        if (p.caption.trim()) {
          ctx.fillStyle = '#334155';
          ctx.font = '500 20px "Public Sans", sans-serif';
          ctx.fillText(p.caption, px + 4, photosTop + 404, itemW - 8);
        }
      });
    } else {
      const gap = 20;
      const itemW = (INNER_W - gap) / 2;
      const anyCaptions = loadedPhotos.some((p) => p.caption.trim());
      const rowH = anyCaptions ? 380 : 340;
      const imgH = 320;
      loadedPhotos.forEach((p, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const isLastOdd =
          idx === loadedPhotos.length - 1 && loadedPhotos.length % 2 === 1;
        const px = PAD + col * (itemW + gap);
        const py = photosTop + row * rowH;
        const drawW = isLastOdd ? INNER_W : itemW;
        drawCoverImage(ctx, p.img, px, py, drawW, imgH, 16);
        if (p.caption.trim()) {
          ctx.fillStyle = '#334155';
          ctx.font = '500 19px "Public Sans", sans-serif';
          ctx.fillText(p.caption, px + 4, py + imgH + 30, drawW - 8);
        }
      });
    }
  }

  // 7. Team Signature & Responsible
  y += photoSectionH + 16;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(PAD, y, INNER_W, 2);

  ctx.fillStyle = '#0F2942';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    report.teamSignature ||
      'CSS Construtora S/A – Equipe de Saúde e Segurança do Trabalho.',
    PAD,
    y + 46,
    INNER_W
  );

  ctx.fillStyle = '#475569';
  ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `RESPONSÁVEL PELA AÇÃO: ${report.responsible || '—'}`,
    PAD,
    y + 88,
    INNER_W
  );

  // 8. Motto Footer
  const footerY = totalH - mottoFooterH;
  ctx.fillStyle = '#0F2942';
  ctx.fillRect(0, footerY, W, mottoFooterH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  const mottoText = report.zeroAccidentMotto || 'NOSSA META DIÁRIA É ZERO ACIDENTES';
  const mottoW = ctx.measureText(mottoText).width;
  ctx.fillText(mottoText, (W - mottoW) / 2, footerY + 50);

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
