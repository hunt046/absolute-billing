import { DEFAULT_CLUB, normalizeReceiptPrefix } from '@/lib/club-constants';
import { formatMemberPackageLabel } from '@/lib/promo-offers';
import {
  buildWhatsAppText,
  buildWhatsAppUrl,
  formatDate,
  formatMoney,
  getDue,
  getPaid,
  today
} from '@/lib/utils';

export function getReceiptNumber(member, club = DEFAULT_CLUB) {
  const prefix = normalizeReceiptPrefix(club?.receiptPrefix, club?.name || 'AFC');
  const raw = String(member?.id || '0000').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `${prefix}-${raw.slice(-6).padStart(6, '0')}`;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth) {
  let str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  while (str.length > 1 && ctx.measureText(`${str}...`).width > maxWidth) {
    str = str.slice(0, -1);
  }
  return `${str}...`;
}

function getSafeBaseName(member, club = DEFAULT_CLUB) {
  const brand = String(club?.slug || club?.name || 'gym')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const safeName = String(member?.name || 'member')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${brand || 'gym'}-bill-${safeName || 'member'}`;
}

/**
 * Render a crisp print-ready receipt onto an HTML5 canvas.
 */
async function renderReceiptCanvas(member, trainerName = '', club = DEFAULT_CLUB) {
  const pays = Array.isArray(member?.pays) ? member.pays : [];
  const rowCount = Math.max(1, pays.length);
  const width = 900;
  const pad = 36;
  const cardX = pad;
  const cardY = pad;
  const cardW = width - pad * 2;
  const tableHeaderH = 44;
  const tableRowH = 42;
  const cardH = 650 + rowCount * tableRowH;
  const height = cardH + pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Outer backdrop
  ctx.fillStyle = '#EEF4FF';
  ctx.fillRect(0, 0, width, height);

  // Main invoice card with shadow
  ctx.save();
  ctx.shadowColor = 'rgba(29, 78, 216, 0.16)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Clip to card
  ctx.save();
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.clip();

  // Royal Blue Header Banner
  const headerH = 166;
  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + headerH);
  grad.addColorStop(0, '#1E3A8A');
  grad.addColorStop(0.55, '#1D4ED8');
  grad.addColorStop(1, '#2563EB');
  ctx.fillStyle = grad;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Subtle decorative circles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.arc(cardX + cardW - 60, cardY + 24, 110, 0, Math.PI * 2);
  ctx.fill();

  // Circular Logo
  const logo = await loadImage(club?.logoUrl || '/logo.jpg');
  const logoR = 44;
  const logoCx = cardX + 76;
  const logoCy = cardY + headerH / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoR + 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoR, 0, Math.PI * 2);
  ctx.clip();
  if (logo) {
    ctx.drawImage(logo, logoCx - logoR, logoCy - logoR, logoR * 2, logoR * 2);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(logoCx - logoR, logoCy - logoR, logoR * 2, logoR * 2);
  }
  ctx.restore();

  // Brand Title & Receipt Meta
  const brandTitle = String(club?.name || DEFAULT_CLUB.name).toUpperCase();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillText(fitText(ctx, brandTitle, cardW - 350), cardX + 140, cardY + 72);

  ctx.fillStyle = 'rgba(219, 234, 254, 0.95)';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(
    fitText(ctx, club?.phone ? `OFFICIAL RECEIPT · ${club.phone}` : 'OFFICIAL BILLING RECEIPT', cardW - 350),
    cardX + 140,
    cardY + 102
  );

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '600 15px monospace';
  ctx.fillText(`${getReceiptNumber(member, club)}  •  Date: ${formatDate(today())}`, cardX + 140, cardY + 132);

  // Paid / Due Pill on Right
  const paid = getPaid(member);
  const due = getDue(member);
  const isPaid = due <= 0;
  const badgeW = 148;
  const badgeH = 38;
  const badgeX = cardX + cardW - badgeW - 32;
  const badgeY = cardY + 42;
  roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 19);
  ctx.fillStyle = isPaid ? '#10B981' : '#EF4444';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isPaid ? 'PAID IN FULL' : 'BALANCE DUE', badgeX + badgeW / 2, badgeY + 24);
  ctx.textAlign = 'left';

  // Member Details Panel
  const infoX = cardX + 32;
  const infoY = cardY + headerH + 28;
  const infoW = cardW - 64;
  const infoH = 148;
  roundRectPath(ctx, infoX, infoY, infoW, infoH, 18);
  ctx.fillStyle = '#F8FAFF';
  ctx.fill();
  ctx.strokeStyle = '#DBEAFE';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('MEMBER DETAILS', infoX + 24, infoY + 30);
  ctx.fillText('MEMBERSHIP & VALIDITY', infoX + infoW / 2 + 12, infoY + 30);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(fitText(ctx, member.name, infoW / 2 - 36), infoX + 24, infoY + 66);

  ctx.fillStyle = '#475569';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(member.mob ? `Mob: ${member.mob}` : 'Mob: —', infoX + 24, infoY + 98);
  if (member.type === 'PT') {
    ctx.fillStyle = '#1D4ED8';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(
      fitText(ctx, `Allocated Trainer: ${trainerName || 'Not Assigned'}`, infoW / 2 - 36),
      infoX + 24,
      infoY + 128
    );
  }

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 20px system-ui, sans-serif';
  const pkgLabel = `${member.type === 'PT' ? 'Personal Training' : 'Gym Membership'} · ${formatMemberPackageLabel(member, 'long')}`;
  ctx.fillText(fitText(ctx, pkgLabel, infoW / 2 - 32), infoX + infoW / 2 + 12, infoY + 66);

  ctx.fillStyle = '#475569';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(`${formatDate(member.start)}  →  ${formatDate(member.end)}`, infoX + infoW / 2 + 12, infoY + 98);
  if (member.type === 'PT' && Number(member.sessionsTotal) > 0) {
    ctx.fillStyle = '#1D4ED8';
    ctx.fillText(
      `Sessions: ${member.sessionsDone || 0} / ${member.sessionsTotal}`,
      infoX + infoW / 2 + 12,
      infoY + 126
    );
  } else if (member?.offer?.title) {
    ctx.fillStyle = '#1D4ED8';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(fitText(ctx, `Offer: ${member.offer.title}`, infoW / 2 - 32), infoX + infoW / 2 + 12, infoY + 126);
  }

  // 3-Column Financial Summary Boxes
  const kpiY = infoY + infoH + 22;
  const kpiGap = 16;
  const kpiW = (infoW - kpiGap * 2) / 3;
  const kpiH = 92;
  const kpis = [
    { label: 'TOTAL PACKAGE FEE', val: formatMoney(member.fee), bg: '#F1F5F9', border: '#CBD5E1', text: '#0F172A' },
    { label: 'AMOUNT PAID', val: formatMoney(paid), bg: '#ECFDF5', border: '#A7F3D0', text: '#047857' },
    {
      label: 'BALANCE DUE',
      val: formatMoney(due),
      bg: isPaid ? '#ECFDF5' : '#FEF2F2',
      border: isPaid ? '#A7F3D0' : '#FECACA',
      text: isPaid ? '#047857' : '#DC2626'
    }
  ];

  kpis.forEach((k, i) => {
    const x = infoX + i * (kpiW + kpiGap);
    roundRectPath(ctx, x, kpiY, kpiW, kpiH, 16);
    ctx.fillStyle = k.bg;
    ctx.fill();
    ctx.strokeStyle = k.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(k.label, x + 18, kpiY + 30);

    ctx.fillStyle = k.text;
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText(k.val, x + 18, kpiY + 68);
  });

  // Payment History Table
  const tableY = kpiY + kpiH + 26;
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('PAYMENT BREAKDOWN', infoX, tableY);

  const boxY = tableY + 14;
  const boxH = tableHeaderH + rowCount * tableRowH;
  roundRectPath(ctx, infoX, boxY, infoW, boxH, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Table header
  ctx.save();
  roundRectPath(ctx, infoX, boxY, infoW, tableHeaderH, 14);
  ctx.clip();
  ctx.fillStyle = '#EFF6FF';
  ctx.fillRect(infoX, boxY, infoW, tableHeaderH);
  ctx.restore();

  ctx.fillStyle = '#1E3A8A';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('DATE', infoX + 20, boxY + 27);
  ctx.fillText('PAYMENT MODE', infoX + 260, boxY + 27);
  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT', infoX + infoW - 20, boxY + 27);
  ctx.textAlign = 'left';

  if (pays.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText('No payments recorded yet.', infoX + 20, boxY + tableHeaderH + 27);
  } else {
    pays.forEach((p, idx) => {
      const ry = boxY + tableHeaderH + idx * tableRowH;
      if (idx % 2 === 1) {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(infoX + 1, ry, infoW - 2, tableRowH);
      }
      ctx.fillStyle = '#334155';
      ctx.font = '600 15px monospace';
      ctx.fillText(formatDate(p.d), infoX + 20, ry + 27);

      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText(String(p.mode || 'Cash'), infoX + 260, ry + 27);

      ctx.fillStyle = '#047857';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(formatMoney(p.a), infoX + infoW - 20, ry + 27);
      ctx.textAlign = 'left';
    });
  }

  // Footer
  const footerY = cardY + cardH - 32;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(infoX, footerY - 26);
  ctx.lineTo(infoX + infoW, footerY - 26);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(
    fitText(ctx, `Thank you for training at ${club?.name || DEFAULT_CLUB.name}!`, infoW - 180),
    infoX,
    footerY
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1D4ED8';
  ctx.fillText('Official Digital Bill', infoX + infoW, footerY);
  ctx.textAlign = 'left';

  ctx.restore();
  return canvas;
}

export async function generateReceiptPng(member, trainerName = '', club = DEFAULT_CLUB) {
  const canvas = await renderReceiptCanvas(member, trainerName, club);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 1));
  return {
    blob,
    fileName: `${getSafeBaseName(member, club)}.png`
  };
}

/**
 * Generate and immediately download a PDF receipt without opening the browser print dialog.
 */
export async function downloadReceiptPdf(member, trainerName = '', club = DEFAULT_CLUB) {
  const canvas = await renderReceiptCanvas(member, trainerName, club);
  const { jsPDF } = await import('jspdf');

  // Scale 900px canvas onto A4 portrait width (210mm) with clean margin
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;
  const ratio = canvas.height / canvas.width;

  let imgW = maxW;
  let imgH = imgW * ratio;
  if (imgH > maxH) {
    imgH = maxH;
    imgW = imgH / ratio;
  }

  const x = (pageWidth - imgW) / 2;
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  pdf.addImage(dataUrl, 'PNG', x, margin, imgW, imgH, undefined, 'FAST');
  const fileName = `${getSafeBaseName(member, club)}.pdf`;
  pdf.save(fileName);
  return { fileName };
}

export function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Share visual receipt PNG directly via mobile Share Sheet (WhatsApp),
 * or download PNG and open WhatsApp chat on desktop browsers.
 */
export async function shareReceiptToWhatsApp(member, trainerName = '', club = DEFAULT_CLUB) {
  const { blob, fileName } = await generateReceiptPng(member, trainerName, club);
  const clubTitle = club?.name || DEFAULT_CLUB.name;
  const text = buildWhatsAppText(member, trainerName, clubTitle);

  if (typeof File !== 'undefined' && navigator.share && navigator.canShare) {
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `${clubTitle} Bill · ${member.name}`,
          text
        });
        return { method: 'shared' };
      } catch (err) {
        if (err?.name === 'AbortError') return { method: 'cancelled' };
      }
    }
  }

  // Desktop / fallback: download PNG & open WhatsApp chat
  triggerBlobDownload(blob, fileName);
  try {
    await navigator.clipboard?.writeText(text);
  } catch {
    // ignore clipboard failures
  }
  const waUrl = buildWhatsAppUrl(member, trainerName, clubTitle);
  if (waUrl) {
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }
  return { method: 'downloaded', hasWhatsApp: Boolean(waUrl) };
}
