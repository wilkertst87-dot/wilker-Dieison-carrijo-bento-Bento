import { jsPDF } from 'jspdf';
import { HealthReport, REPORT_TYPES, formatDateBR } from '../types/report';

const CSS_LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/WhatsApp_Image_2026-04-13_at_17.02.26_173b9435.jpeg`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Falha ao carregar imagem: ${src}`));
    img.src = src;
  });
}

function imageToCoverJpegDataUrl(
  img: HTMLImageElement,
  targetPixelW: number,
  targetPixelH: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = targetPixelW;
  canvas.height = targetPixelH;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetPixelW, targetPixelH);

  const imgRatio = img.width / img.height;
  const boxRatio = targetPixelW / targetPixelH;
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

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetPixelW, targetPixelH);
  return canvas.toDataURL('image/jpeg', 0.9);
}

function imageToContainDataUrl(img: HTMLImageElement): {
  dataUrl: string;
  width: number;
  height: number;
} {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width || 400;
  canvas.height = img.naturalHeight || img.height || 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.92),
    width: canvas.width,
    height: canvas.height,
  };
}

function sanitizePdfText(value: string): string {
  // Replace non-Latin1 emojis/symbols unsupported by Helvetica with clean spacing
  return value
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
    .replace(/\s+\n/g, '\n')
    .trim();
}

export function getReportPdfFilename(report: HealthReport): string {
  const safeDate = formatDateBR(report.date).replace(/\//g, '-') || 'hoje';
  return `saude-em-acao-${safeDate}.pdf`;
}

export async function renderReportToPdfBlob(report: HealthReport): Promise<{
  blob: Blob;
  filename: string;
}> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const PAGE_W = 210;
  const PAGE_H = 297;
  const MARGIN = 12;
  const INNER_W = PAGE_W - MARGIN * 2; // 186mm
  const BOTTOM_SAFE_Y = PAGE_H - 18;

  // Load CSS Construtora logo and field photos concurrently
  const [logoImg, loadedPhotos] = await Promise.all([
    loadImage(CSS_LOGO_SRC).catch(() => null),
    Promise.all(
      report.photos.map(async (photo) => {
        try {
          const img = await loadImage(photo.dataUrl);
          return { img, caption: sanitizePdfText(photo.caption || '') };
        } catch {
          return null;
        }
      })
    ).then((items) =>
      items.filter((item): item is { img: HTMLImageElement; caption: string } => item !== null)
    ),
  ]);

  const drawContinuationHeader = () => {
    doc.setFillColor(15, 41, 66);
    doc.rect(0, 0, PAGE_W, 13, 'F');
    doc.setFillColor(29, 99, 184);
    doc.rect(0, 0, PAGE_W, 1.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text(
      sanitizePdfText(report.programTitle || 'SAÚDE EM AÇÃO') || 'SAÚDE EM AÇÃO',
      MARGIN,
      8.8
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(191, 219, 254);
    const metaRight = `PROJETO: ${sanitizePdfText(report.project || '—')}  |  DATA: ${formatDateBR(report.date) || '—'}`;
    doc.text(metaRight, PAGE_W - MARGIN, 8.8, { align: 'right' });

    return 19;
  };

  // --- PAGE 1 TOP INSTITUTIONAL BANNER ---
  const logoBoxW = 46;
  const logoBoxH = 18;
  const headerTextW = INNER_W - logoBoxW - 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const workSiteText = sanitizePdfText(report.workSite || '—') || '—';
  const workSiteLines = doc.splitTextToSize(`OBRA: ${workSiteText}`, headerTextW) as string[];
  const bannerH = Math.max(36, 25 + workSiteLines.length * 4.6);

  doc.setFillColor(15, 41, 66);
  doc.rect(0, 0, PAGE_W, bannerH, 'F');

  doc.setFillColor(29, 99, 184);
  doc.rect(0, 0, PAGE_W, 2.5, 'F');

  // Logo white badge
  const logoBadgeX = PAGE_W - MARGIN - logoBoxW;
  const logoBadgeY = (bannerH - logoBoxH) / 2 + 0.8;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(logoBadgeX, logoBadgeY, logoBoxW, logoBoxH, 2.5, 2.5, 'F');

  if (logoImg) {
    const logoInfo = imageToContainDataUrl(logoImg);
    const pad = 2.2;
    const availW = logoBoxW - pad * 2;
    const availH = logoBoxH - pad * 2;
    const ratio = Math.min(availW / logoInfo.width, availH / logoInfo.height);
    const drawW = logoInfo.width * ratio;
    const drawH = logoInfo.height * ratio;
    const drawX = logoBadgeX + (logoBoxW - drawW) / 2;
    const drawY = logoBadgeY + (logoBoxH - drawH) / 2;
    doc.addImage(logoInfo.dataUrl, 'JPEG', drawX, drawY, drawW, drawH, undefined, 'FAST');
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 41, 66);
    doc.text('CSS', logoBadgeX + logoBoxW / 2, logoBadgeY + 11.5, { align: 'center' });
  }

  let y = 9.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(147, 197, 253);
  doc.text(`PROJETO: ${sanitizePdfText(report.project || '—')}`, MARGIN, y);

  y += 6.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  const epsLines = doc.splitTextToSize(
    `EPS: ${sanitizePdfText(report.eps || '—')}`,
    headerTextW
  ) as string[];
  doc.text(epsLines[0] || 'EPS: —', MARGIN, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(241, 245, 249);
  workSiteLines.forEach((line, idx) => {
    doc.text(line, MARGIN, y + idx * 4.5);
  });

  // --- 2. PROGRAM TITLE STRIP ---
  y = bannerH;
  const programH = 22;
  doc.setFillColor(241, 245, 249);
  doc.rect(0, y, PAGE_W, programH, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(0, y + programH, PAGE_W, y + programH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(15, 41, 66);
  doc.text(
    sanitizePdfText(report.programTitle || 'SAÚDE EM AÇÃO') || 'SAÚDE EM AÇÃO',
    MARGIN,
    y + 10.5
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(29, 99, 184);
  doc.text(
    sanitizePdfText(report.reportSubtitle || 'REPORTE DE AÇÕES & TREINAMENTO – 2026*') ||
      'REPORTE DE AÇÕES & TREINAMENTO – 2026*',
    MARGIN,
    y + 17
  );

  // --- 3. TYPE SELECTION GRID ---
  y += programH + 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('TIPO DE AÇÃO', MARGIN, y);

  y += 2.5;
  const typeGap = 3;
  const typeColW = (INNER_W - typeGap) / 2;
  const typeRowH = 9;

  REPORT_TYPES.forEach((typeItem, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ix = MARGIN + col * (typeColW + typeGap);
    const iy = y + row * (typeRowH + 2);
    const isChecked = report.selectedType === typeItem;

    if (isChecked) {
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(29, 99, 184);
      doc.setLineWidth(0.5);
    } else {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
    }
    doc.roundedRect(ix, iy, typeColW, typeRowH, 2, 2, 'FD');

    const cbX = ix + 2.6;
    const cbY = iy + 2.1;
    if (isChecked) {
      doc.setFillColor(29, 99, 184);
      doc.roundedRect(cbX, cbY, 4.8, 4.8, 1, 1, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text('X', cbX + 2.4, cbY + 3.5, { align: 'center' });
    } else {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.35);
      doc.roundedRect(cbX, cbY, 4.8, 4.8, 1, 1, 'FD');
    }

    doc.setFont('helvetica', isChecked ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(isChecked ? 15 : 71, isChecked ? 41 : 85, isChecked ? 66 : 105);
    doc.text(typeItem, cbX + 7.2, iy + 5.7);
  });

  y += 3 * (typeRowH + 2) + 3.5;

  // --- 4. LOCAL / ATIVIDADE / DATA ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const localText = sanitizePdfText(report.local || '—') || '—';
  const activityText = sanitizePdfText(report.activity || '—') || '—';
  const localLines = doc.splitTextToSize(localText, INNER_W - 8) as string[];
  const actColW = INNER_W - 44;
  const activityLines = doc.splitTextToSize(activityText, actColW - 8) as string[];

  const localH = 6.5 + localLines.length * 4.4 + 2.5;
  const actH = 6.5 + Math.max(1, activityLines.length) * 4.4 + 2.5;
  const metaH = localH + actH;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN, y, INNER_W, metaH, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('LOCAL', MARGIN + 4, y + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  localLines.forEach((line, idx) => {
    doc.text(line, MARGIN + 4, y + 9.4 + idx * 4.4);
  });

  const metaMidY = y + localH;
  doc.setDrawColor(226, 232, 240);
  doc.line(MARGIN, metaMidY, MARGIN + INNER_W, metaMidY);
  doc.line(MARGIN + actColW, metaMidY, MARGIN + actColW, y + metaH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('ATIVIDADE', MARGIN + 4, metaMidY + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  activityLines.forEach((line, idx) => {
    doc.text(line, MARGIN + 4, metaMidY + 9.4 + idx * 4.4);
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('DATA', MARGIN + actColW + 4, metaMidY + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(29, 99, 184);
  doc.text(formatDateBR(report.date) || '—', MARGIN + actColW + 4, metaMidY + 10);

  y += metaH + 5;

  // --- 5. NARRATIVE DESCRIPTION CARD ---
  const headlineText = sanitizePdfText(
    report.headlineTitle || report.activity || 'Resumo da Ação'
  );
  const descText = sanitizePdfText(report.description || '');
  const closingText = sanitizePdfText(report.closingPhrase || '');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  const headlineLines = doc.splitTextToSize(headlineText || 'Resumo da Ação', INNER_W - 10) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const descLines = descText
    ? (doc.splitTextToSize(descText, INNER_W - 10) as string[])
    : [];

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  const closingLines = closingText
    ? (doc.splitTextToSize(closingText, INNER_W - 10) as string[])
    : [];

  const textCardH =
    6 +
    headlineLines.length * 5.4 +
    (descLines.length > 0 ? 2.5 + descLines.length * 4.6 : 0) +
    (closingLines.length > 0 ? 3 + closingLines.length * 4.6 : 0) +
    4.5;

  if (y + textCardH > BOTTOM_SAFE_Y) {
    doc.addPage();
    y = drawContinuationHeader();
  }

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN, y, INNER_W, textCardH, 2.5, 2.5, 'FD');

  let ty = y + 7.2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(15, 41, 66);
  headlineLines.forEach((line) => {
    doc.text(line, MARGIN + 5, ty);
    ty += 5.4;
  });

  if (descLines.length > 0) {
    ty += 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    descLines.forEach((line) => {
      doc.text(line, MARGIN + 5, ty);
      ty += 4.6;
    });
  }

  if (closingLines.length > 0) {
    ty += 2.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(29, 99, 184);
    closingLines.forEach((line) => {
      doc.text(line, MARGIN + 5, ty);
      ty += 4.6;
    });
  }

  y += textCardH + 6;

  // --- 6. PHOTO DOCUMENTATION GRID (CLEAN MULTI-PAGE BREAKS) ---
  if (loadedPhotos.length > 0) {
    if (y + 22 > BOTTOM_SAFE_Y) {
      doc.addPage();
      y = drawContinuationHeader();
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('REGISTROS FOTOGRÁFICOS', MARGIN, y);
    doc.text(
      `${loadedPhotos.length} ${loadedPhotos.length === 1 ? 'FOTO' : 'FOTOS'}`,
      PAGE_W - MARGIN,
      y,
      { align: 'right' }
    );
    y += 3.5;

    if (loadedPhotos.length === 1) {
      const p = loadedPhotos[0];
      const imgW = INNER_W;
      const imgH = 104;
      const capLines = p.caption
        ? (doc.splitTextToSize(p.caption, imgW - 6) as string[])
        : [];
      const cardH = imgH + (capLines.length > 0 ? 3.5 + capLines.length * 4 + 2 : 0);

      if (y + cardH > BOTTOM_SAFE_Y) {
        doc.addPage();
        y = drawContinuationHeader();
      }

      const dataUrl = imageToCoverJpegDataUrl(p.img, 1280, 720);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(MARGIN, y, imgW, cardH, 2.5, 2.5, 'FD');
      doc.addImage(dataUrl, 'JPEG', MARGIN + 0.3, y + 0.3, imgW - 0.6, imgH - 0.6, undefined, 'FAST');

      if (capLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        capLines.forEach((line, lIdx) => {
          doc.text(line, MARGIN + 3, y + imgH + 4.5 + lIdx * 4);
        });
      }
      y += cardH + 5;
    } else {
      const photoGap = 4;
      const colW = (INNER_W - photoGap) / 2;

      for (let i = 0; i < loadedPhotos.length; i += 2) {
        const leftPhoto = loadedPhotos[i];
        const rightPhoto = loadedPhotos[i + 1] ?? null;
        const isSingleLastOdd = rightPhoto === null && loadedPhotos.length >= 3;

        if (isSingleLastOdd) {
          const imgW = INNER_W;
          const imgH = 84;
          const capLines = leftPhoto.caption
            ? (doc.splitTextToSize(leftPhoto.caption, imgW - 6) as string[])
            : [];
          const cardH = imgH + (capLines.length > 0 ? 3 + capLines.length * 4 + 2 : 0);

          if (y + cardH > BOTTOM_SAFE_Y) {
            doc.addPage();
            y = drawContinuationHeader();
          }

          const dataUrl = imageToCoverJpegDataUrl(leftPhoto.img, 1280, 580);
          doc.setFillColor(255, 255, 255);
          doc.setDrawColor(203, 213, 225);
          doc.roundedRect(MARGIN, y, imgW, cardH, 2.5, 2.5, 'FD');
          doc.addImage(
            dataUrl,
            'JPEG',
            MARGIN + 0.3,
            y + 0.3,
            imgW - 0.6,
            imgH - 0.6,
            undefined,
            'FAST'
          );

          if (capLines.length > 0) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(51, 65, 85);
            capLines.forEach((line, lIdx) => {
              doc.text(line, MARGIN + 3, y + imgH + 4.5 + lIdx * 4);
            });
          }
          y += cardH + 5;
        } else {
          const imgH = 62;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          const leftCaps = leftPhoto.caption
            ? (doc.splitTextToSize(leftPhoto.caption, colW - 5) as string[])
            : [];
          const rightCaps =
            rightPhoto && rightPhoto.caption
              ? (doc.splitTextToSize(rightPhoto.caption, colW - 5) as string[])
              : [];
          const maxCapLines = Math.max(leftCaps.length, rightCaps.length);
          const cardH = imgH + (maxCapLines > 0 ? 2.5 + maxCapLines * 3.8 + 2 : 0);

          if (y + cardH > BOTTOM_SAFE_Y) {
            doc.addPage();
            y = drawContinuationHeader();
          }

          const rowItems = rightPhoto
            ? [
                { photo: leftPhoto, caps: leftCaps, x: MARGIN },
                { photo: rightPhoto, caps: rightCaps, x: MARGIN + colW + photoGap },
              ]
            : [{ photo: leftPhoto, caps: leftCaps, x: MARGIN }];

          rowItems.forEach(({ photo, caps, x }) => {
            const dataUrl = imageToCoverJpegDataUrl(photo.img, 840, 580);
            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(203, 213, 225);
            doc.roundedRect(x, y, colW, cardH, 2.2, 2.2, 'FD');
            doc.addImage(
              dataUrl,
              'JPEG',
              x + 0.3,
              y + 0.3,
              colW - 0.6,
              imgH - 0.6,
              undefined,
              'FAST'
            );

            if (caps.length > 0) {
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(8);
              doc.setTextColor(51, 65, 85);
              caps.forEach((line, lIdx) => {
                doc.text(line, x + 2.5, y + imgH + 4.2 + lIdx * 3.8);
              });
            }
          });

          y += cardH + 4;
        }
      }
    }
  }

  // --- 7. SIGNATURE & MOTTO FOOTER ---
  const sigBlockH = 34;
  if (y + sigBlockH > PAGE_H - 8) {
    doc.addPage();
    y = drawContinuationHeader();
  }

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(MARGIN, y + 2, MARGIN + INNER_W, y + 2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 41, 66);
  doc.text(
    sanitizePdfText(
      report.teamSignature ||
        'CSS Construtora S/A – Equipe de Saúde e Segurança do Trabalho.'
    ),
    MARGIN,
    y + 8.5
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const respLabel = 'RESPONSÁVEL PELA AÇÃO: ';
  doc.text(respLabel, MARGIN, y + 14.2);
  const respLabelW = doc.getTextWidth(respLabel);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(report.responsible || '—') || '—', MARGIN + respLabelW, y + 14.2);

  // Institutional motto banner
  const mottoY = Math.max(y + 20, PAGE_H - 21);
  doc.setFillColor(15, 41, 66);
  doc.rect(0, mottoY, PAGE_W, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(
    sanitizePdfText(report.zeroAccidentMotto || 'NOSSA META DIÁRIA É ZERO ACIDENTES') ||
      'NOSSA META DIÁRIA É ZERO ACIDENTES',
    PAGE_W / 2,
    mottoY + 8.2,
    { align: 'center' }
  );

  // Page numbering footer on multi-page reports
  const totalPages = doc.getNumberOfPages();
  if (totalPages > 1) {
    for (let page = 1; page <= totalPages; page++) {
      doc.setPage(page);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Página ${page} de ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 4, {
        align: 'right',
      });
    }
  }

  return {
    blob: doc.output('blob'),
    filename: getReportPdfFilename(report),
  };
}
