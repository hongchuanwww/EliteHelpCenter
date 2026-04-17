/* ============================================================
   引力理赔快讯 Poster Generator — Canvas Drawing Logic
   poster.js
   ============================================================ */

'use strict';

// ── Constants ───────────────────────────────────────────────
const W    = 750;
const FONT       = "'ZCOOL KuaiLe', 'STXingkai', 'AR PL UKai CN', cursive";
const FONT_SANS  = "'Noto Sans SC', 'PingFang SC', 'Heiti SC', 'Microsoft YaHei', sans-serif";

// Colors — dark-grey palette (not yellow/black)
const C_BG         = '#F5F0E8';   // warm off-white background
const C_BG_DOT     = 'rgba(0,0,0,0.05)';
const C_HEADER_BG  = '#FFFFFF';
const C_WHITE_BOX  = '#FFFFFF';
const C_DARK       = '#2D2D2D';   // near-black for titles/values
const C_LABEL      = '#666666';   // mid-grey for labels
const C_ACCENT     = '#D4A017';   // muted gold accent (thin lines only)
const C_BORDER     = '#E8E8E8';
const C_FOOTER_BG  = '#F0C040';   // gold footer bar
const C_FOOTER_TXT = '#2D2D2D';

// Layout
const PAD       = 28;
const BOX_PAD   = 24;
const GAP       = 16;
const LINE_H    = 46;
const FONT_BODY = 24;
const ROW_H     = 52;

// ── Module state ────────────────────────────────────────────
let uploadedImage = null;
let qrImage       = null;   // preloaded QR code

// ── Init ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Default date
  document.getElementById('pub-date').value = new Date().toISOString().slice(0, 10);

  // Preload QR code image (bundled in same folder)
  const qr = new Image();
  qr.onload = () => { qrImage = qr; };
  qr.onerror = () => { qrImage = null; };
  qr.src = 'QR Code.jpg';

  // Issue +1 button
  document.getElementById('btn-issue-plus').addEventListener('click', () => {
    const el = document.getElementById('issue-no');
    const cur = parseInt(el.value, 10);
    el.value = isNaN(cur) ? 1 : cur + 1;
  });

  document.getElementById('upload-img').addEventListener('change', handleImageUpload);
  document.getElementById('btn-preview').addEventListener('click', renderPoster);
  document.getElementById('btn-download').addEventListener('click', downloadPoster);
  document.getElementById('modal-close').addEventListener('click', () => {
    document.getElementById('wechat-modal').classList.add('hidden');
  });
});

// ── Image upload ─────────────────────────────────────────────
function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    const img = new Image();
    img.onload = () => {
      uploadedImage = img;
      const preview = document.getElementById('upload-preview');
      preview.src = evt.target.result;
      preview.style.display = 'block';
      const lbl = document.querySelector('.upload-label');
      if (lbl) lbl.childNodes[lbl.childNodes.length - 1].textContent = ' ' + file.name;
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

// ── Collect form data ────────────────────────────────────────
function collectFormData() {
  const issueRaw = parseInt(document.getElementById('issue-no').value, 10);
  return {
    date:       formatDate(document.getElementById('pub-date').value),
    issueNo:    isNaN(issueRaw) ? '' : `第${issueRaw}期`,
    insured:    document.getElementById('insured').value     || '',
    insType:    document.getElementById('ins-type').value    || '',
    product:    document.getElementById('product').value     || '',
    incident:   document.getElementById('incident').value    || '',
    amount:     document.getElementById('amount').value      || '',
    turnaround: document.getElementById('turnaround').value  || '',
    broker:     document.getElementById('broker').value      || '',
    caseReview: document.getElementById('case-review').value || '',
  };
}

// ── Format date ──────────────────────────────────────────────
function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}年${m}月${d}日`;
}

// ── Round rect ───────────────────────────────────────────────
function roundRect(ctx, x, y, w, h, r) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

// ── wrapText ─────────────────────────────────────────────────
function wrapText(ctx, text, x, y, maxWidth, lineH, draw) {
  if (!text) return y;
  const paragraphs = text.split('\n');
  let curY = y;
  for (const para of paragraphs) {
    if (para.trim() === '') { curY += lineH * 0.5; continue; }
    const chars = para.split('');
    let line = '';
    for (const ch of chars) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        if (draw) ctx.fillText(line, x, curY);
        line = ch;
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) { if (draw) ctx.fillText(line, x, curY); curY += lineH; }
  }
  return curY;
}

// ── Height calculation ───────────────────────────────────────
function calculateHeights(ctx, data) {
  const HEADER_H = 52;
  const HERO_H   = 120;

  // Section 1: ①② in 2-col, ③ full-width, ④ full-width, ⑤⑥ in 2-col, ⑦ full-width
  // Rows: row0=①②, row1=③, row2=④, row3=⑤⑥, row4=⑦  → 5 rows
  const SECTION1_H = 100 + 26 + 5 * ROW_H + 20;

  // Section 2: case detail — wrapped text
  const SECTION2_TITLE_H = 126;
  ctx.font = `${FONT_BODY}px ${FONT_SANS}`;
  const caseMaxW = W - PAD * 2 - BOX_PAD * 2;
  const caseBottomY = wrapText(ctx, data.caseReview, 0, SECTION2_TITLE_H, caseMaxW, LINE_H, false);
  const SECTION2_H = caseBottomY + 28;

  // Uploaded image — enforce 3:4 aspect ratio crop area
  let UPLOAD_H = 0;
  if (uploadedImage) {
    const imgW = W - PAD * 2;
    UPLOAD_H = Math.round(imgW * (4 / 3));  // 3:4 display box
  }

  // Footer with QR code
  const FOOTER_H = 160;

  const total = PAD
    + HEADER_H + GAP
    + HERO_H   + GAP
    + SECTION1_H + GAP
    + SECTION2_H + GAP
    + (UPLOAD_H > 0 ? UPLOAD_H + GAP : 0)
    + FOOTER_H + PAD;

  return { HEADER_H, HERO_H, SECTION1_H, SECTION2_H, UPLOAD_H, FOOTER_H, total };
}

// ── Main render ──────────────────────────────────────────────
function renderPoster() {
  const data   = collectFormData();
  const canvas = document.getElementById('poster-canvas');
  const ctx    = canvas.getContext('2d');
  const dpr    = Math.min(window.devicePixelRatio || 1, 2);

  // Dry-run pass for heights
  canvas.width  = W * dpr;
  canvas.height = 100 * dpr;
  ctx.scale(dpr, dpr);
  const h = calculateHeights(ctx, data);

  canvas.width  = W * dpr;
  canvas.height = h.total * dpr;
  canvas.style.width  = '100%';
  canvas.style.height = 'auto';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  drawPoster(ctx, data, h);

  const ps = document.getElementById('preview-section');
  ps.classList.add('visible');
  setTimeout(() => ps.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
}

// ── Full poster ──────────────────────────────────────────────
function drawPoster(ctx, data, h) {
  drawBackground(ctx, h.total);
  let y = PAD;

  drawHeader(ctx, data, y, h.HEADER_H);
  y += h.HEADER_H + GAP;

  drawHero(ctx, data, y, h.HERO_H);
  y += h.HERO_H + GAP;

  drawSection1(ctx, data, y, h.SECTION1_H);
  y += h.SECTION1_H + GAP;

  drawSection2(ctx, data, y, h.SECTION2_H);
  y += h.SECTION2_H + GAP;

  if (uploadedImage && h.UPLOAD_H > 0) {
    drawUploadedImage(ctx, y, h.UPLOAD_H);
    y += h.UPLOAD_H + GAP;
  }

  drawFooter(ctx, h.total - h.FOOTER_H - PAD, h.FOOTER_H);
}

// ── Background ───────────────────────────────────────────────
function drawBackground(ctx, totalH) {
  ctx.fillStyle = C_BG;
  ctx.fillRect(0, 0, W, totalH);
  ctx.fillStyle = C_BG_DOT;
  for (let x = 12; x < W; x += 24) {
    for (let y = 12; y < totalH; y += 24) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
}

// ── Header: centered team name in light-tinted block ──────────
function drawHeader(ctx, data, y, h) {
  ctx.fillStyle = '#FDF6E3';
  ctx.fillRect(0, y, W, h);

  ctx.strokeStyle = C_ACCENT;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, y + h);
  ctx.lineTo(W, y + h);
  ctx.stroke();

  ctx.font = `400 40px ${FONT}`;
  ctx.fillStyle = '#5C4033';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('明亚引力团队', W / 2, y + h / 2);
}

// ── Hero: block-style title (inspired by test.html) ──────────
function drawHero(ctx, data, y, h) {
  const BLOCK_H  = h - 16;
  const blockY   = y + 8;

  // Left block
  const leftW = 430;
  ctx.fillStyle = '#8B5E52';
  roundRect(ctx, PAD, blockY, leftW, BLOCK_H, 8);
  ctx.fill();

  // "引力理赔快讯" in Microsoft YaHei, white, large, bold
  ctx.font = `700 56px 'Microsoft YaHei', 'PingFang SC', 'Heiti SC', sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('引力理赔快讯', PAD + leftW / 2, blockY + BLOCK_H / 2);

  // Right accent block — date + issue
  const rightX = PAD + leftW + 12;
  const rightW = W - PAD - rightX;
  ctx.fillStyle = C_ACCENT;
  roundRect(ctx, rightX, blockY, rightW, BLOCK_H, 8);
  ctx.fill();

  // Issue number — big, white
  ctx.font = `400 38px ${FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(data.issueNo || '', rightX + rightW / 2, blockY + BLOCK_H / 2 - 16);

  // Date — smaller, white
  ctx.font = `400 20px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(data.date, rightX + rightW / 2, blockY + BLOCK_H / 2 + 22);
}

// ── Section 1: 案件概览 ───────────────────────────────────────
// Layout: ①② two-col | ③ full | ④ full | ⑤⑥ two-col | ⑦ full
function drawSection1(ctx, data, y, h) {
  const boxX = PAD;
  const boxW = W - PAD * 2;
  drawShadowBox(ctx, boxX, y, boxW, h);
  drawSectionTitle(ctx, '理 赔 概 览', y + 50);

  const FONT_SM = 26;
  const colW  = (boxW - BOX_PAD * 2 - 16) / 2;
  const fullW = boxW - BOX_PAD * 2;
  const x0    = boxX + BOX_PAD;
  const x1    = x0 + colW + 16;
  let   rowY  = y + 100 + FONT_SM; // unified spacing below title

  ctx.textBaseline = 'alphabetic';

  function drawField(num, label, value, bold, baseX, fy, maxW) {
    // Circled number — FONT_SANS, accent color
    ctx.font = `500 ${FONT_SM}px ${FONT_SANS}`;
    ctx.fillStyle = C_ACCENT;
    ctx.textAlign = 'left';
    ctx.fillText(num, baseX, fy);

    // Label + colon — same font, label color
    ctx.font = `500 ${FONT_SM}px ${FONT_SANS}`;
    ctx.fillStyle = C_LABEL;
    ctx.fillText(label + '：', baseX + 28, fy);

    const labelW = ctx.measureText(label + '：').width;
    const valX   = baseX + 28 + labelW;
    const valMaxW = baseX + maxW - valX;

    // Value — same font size, dark, bold only for ⑤⑥
    ctx.font = bold ? `700 ${FONT_SM}px ${FONT_SANS}` : `500 ${FONT_SM}px ${FONT_SANS}`;
    ctx.fillStyle = C_DARK;
    let val = value || '';
    if (val && ctx.measureText(val).width > valMaxW) {
      while (val.length > 0 && ctx.measureText(val + '…').width > valMaxW) val = val.slice(0, -1);
      val += '…';
    }
    ctx.fillText(val, valX, fy);

    if (bold && value) {
      const uw = Math.min(ctx.measureText(val).width, valMaxW);
      ctx.strokeStyle = C_DARK; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(valX, fy + 3); ctx.lineTo(valX + uw, fy + 3); ctx.stroke();
    }
  }

  // Row 0: ① ②  — two columns
  drawField('①', '客户',  data.insured, false, x0, rowY, colW);
  drawField('②', '险种',  data.insType, false, x1, rowY, colW);
  rowY += ROW_H;

  // Row 1: ③  — full width
  drawField('③', '产品及保费', data.product, false, x0, rowY, fullW);
  rowY += ROW_H;

  // Row 2: ④  — full width
  drawField('④', '出险事由', data.incident, false, x0, rowY, fullW);
  rowY += ROW_H;

  // Row 3: ⑤ ⑥  — two columns
  drawField('⑤', '理赔金额', data.amount,    true,  x0, rowY, colW);
  drawField('⑥', '理赔时效', data.turnaround, true, x1, rowY, colW);
  rowY += ROW_H;

  // Row 4: ⑦  — full width
  drawField('⑦', '经纪人', data.broker, false, x0, rowY, fullW);
}

// ── Section 2: 案件详情及重点关注 ────────────────────────────
function drawSection2(ctx, data, y, h) {
  const boxX = PAD;
  const boxW = W - PAD * 2;
  drawShadowBox(ctx, boxX, y, boxW, h);
  drawSectionTitle(ctx, '理赔详情及重点关注', y + 50);

  ctx.font = `${FONT_BODY}px ${FONT_SANS}`;
  ctx.fillStyle = C_DARK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  wrapText(ctx, data.caseReview, boxX + BOX_PAD, y + 126, boxW - BOX_PAD * 2, LINE_H, true);
}

// ── Uploaded image — displayed at 3:4 aspect ratio ───────────
function drawUploadedImage(ctx, y, imgH) {
  const imgX = PAD;
  const imgW = W - PAD * 2;

  // Draw image cropped/fitted to 3:4 box (object-fit: cover style)
  const srcW = uploadedImage.naturalWidth;
  const srcH = uploadedImage.naturalHeight;
  const targetRatio = imgH / imgW;  // 4/3
  const srcRatio    = srcH / srcW;

  let sx, sy, sw, sh;
  if (srcRatio > targetRatio) {
    // Image is taller than target — crop top/bottom
    sw = srcW;
    sh = Math.round(srcW * targetRatio);
    sx = 0;
    sy = Math.round((srcH - sh) / 2);
  } else {
    // Image is wider — crop sides
    sh = srcH;
    sw = Math.round(srcH / targetRatio);
    sy = 0;
    sx = Math.round((srcW - sw) / 2);
  }

  ctx.save();
  roundRect(ctx, imgX, y, imgW, imgH, 8);
  ctx.clip();
  ctx.drawImage(uploadedImage, sx, sy, sw, sh, imgX, y, imgW, imgH);
  ctx.restore();

  ctx.strokeStyle = C_BORDER;
  ctx.lineWidth = 1;
  roundRect(ctx, imgX, y, imgW, imgH, 8);
  ctx.stroke();
}

// ── Footer: gold bar with QR code ────────────────────────────
function drawFooter(ctx, y, h) {
  // Gold background
  ctx.fillStyle = C_FOOTER_BG;
  ctx.fillRect(0, y, W, h);

  const qrSize = h - 24;
  const qrX    = W / 2 - qrSize / 2;
  const qrY    = y + 12;

  if (qrImage) {
    // White background behind QR
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, qrX - 4, qrY - 4, qrSize + 8, qrSize + 8, 6);
    ctx.fill();
    ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);
  } else {
    // Fallback placeholder
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, qrX, qrY, qrSize, qrSize, 6);
    ctx.fill();
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = C_LABEL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('公众号二维码', W / 2, y + h / 2);
  }
}

// ── Shadow box ───────────────────────────────────────────────
function drawShadowBox(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor   = 'rgba(0,0,0,0.08)';
  ctx.shadowBlur    = 12;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle     = C_WHITE_BOX;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = C_BORDER;
  ctx.lineWidth   = 1;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
}

// ── Section title ────────────────────────────────────────────
function drawSectionTitle(ctx, title, centerY) {
  ctx.font = `700 40px 'Microsoft YaHei', 'PingFang SC', 'Heiti SC', sans-serif`;
  ctx.fillStyle = C_DARK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, W / 2, centerY);

  const tw = ctx.measureText(title).width;
  ctx.strokeStyle = C_ACCENT;
  ctx.lineWidth   = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - tw / 2, centerY + 10);
  ctx.lineTo(W / 2 + tw / 2, centerY + 10);
  ctx.stroke();
}

// ── Download ─────────────────────────────────────────────────
function downloadPoster() {
  const canvas = document.getElementById('poster-canvas');
  if (canvas.width === 0 || canvas.height === 0) {
    alert('请先点击「预览海报」生成海报');
    return;
  }
  let dataURL;
  try {
    dataURL = canvas.toDataURL('image/png');
  } catch (e) {
    alert('图片导出失败，请检查上传的图片是否来自本地文件');
    return;
  }
  if (isWeChat()) {
    document.getElementById('modal-poster-img').src = dataURL;
    document.getElementById('wechat-modal').classList.remove('hidden');
    document.getElementById('wechat-modal').scrollTop = 0;
  } else {
    const a = document.createElement('a');
    a.download = '引力理赔快讯.png';
    a.href = dataURL;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

function isWeChat() {
  return /MicroMessenger/i.test(navigator.userAgent);
}
