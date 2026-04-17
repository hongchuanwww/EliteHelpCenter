// ── Canvas constants ────────────────────────────────────────
const log = require('../../utils/log');
const W          = 750;
const FONT       = "'ZCOOL KuaiLe', cursive";
const FONT_SANS  = "'Noto Sans SC', 'PingFang SC', 'Heiti SC', sans-serif";
const FONT_YH    = "'Microsoft YaHei', 'PingFang SC', 'Heiti SC', sans-serif";

// ── API (fill in after API Gateway is deployed) ──────────────
const API_BASE = 'https://1317490131-jnaw2tuq0o.ap-shanghai.tencentscf.com';

const C_BG        = '#F5F0E8';
const C_BG_DOT    = 'rgba(0,0,0,0.05)';
const C_WHITE_BOX = '#FFFFFF';
const C_DARK      = '#2D2D2D';
const C_LABEL     = '#666666';
const C_ACCENT    = '#D4A017';
const C_BORDER    = '#E8E8E8';
const C_FOOTER_BG = '#F0C040';

const PAD       = 28;
const BOX_PAD   = 24;
const GAP       = 16;
const LINE_H    = 46;
const FONT_BODY = 24;
const ROW_H     = 52;

// ── Helpers ─────────────────────────────────────────────────
function roundRect(ctx, x, y, w, h, r) {
  if (w < 2*r) r = w/2;
  if (h < 2*r) r = h/2;
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y,   x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x,   y+h, r);
  ctx.arcTo(x,   y+h, x,   y,   r);
  ctx.arcTo(x,   y,   x+w, y,   r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxW, lh, draw) {
  if (!text) return y;
  let curY = y;
  for (const para of text.split('\n')) {
    if (!para.trim()) { curY += lh * 0.5; continue; }
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line.length > 0) {
        if (draw) ctx.fillText(line, x, curY);
        line = ch; curY += lh;
      } else line = test;
    }
    if (line) { if (draw) ctx.fillText(line, x, curY); curY += lh; }
  }
  return curY;
}

function drawShadowBox(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.08)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;
  ctx.fillStyle = C_WHITE_BOX; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = C_BORDER; ctx.lineWidth = 1; roundRect(ctx, x, y, w, h, 10); ctx.stroke();
}

function drawSectionTitle(ctx, title, centerY) {
  ctx.font = `700 40px ${FONT_YH}`;
  ctx.fillStyle = C_DARK;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, W/2, centerY);
  const tw = ctx.measureText(title).width;
  ctx.strokeStyle = C_ACCENT; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W/2-tw/2, centerY+10); ctx.lineTo(W/2+tw/2, centerY+10); ctx.stroke();
}

// ── Draw functions ───────────────────────────────────────────
function drawBackground(ctx, totalH) {
  ctx.fillStyle = C_BG; ctx.fillRect(0, 0, W, totalH);
  ctx.fillStyle = C_BG_DOT;
  for (let x=12; x<W; x+=24)
    for (let y=12; y<totalH; y+=24)
      ctx.fillRect(x, y, 2, 2);
}

function drawHeader(ctx, y, h) {
  ctx.fillStyle = '#FDF6E3'; ctx.fillRect(0, y, W, h);
  ctx.strokeStyle = C_ACCENT; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, y+h); ctx.lineTo(W, y+h); ctx.stroke();
  ctx.font = `400 40px ${FONT}`; ctx.fillStyle = '#5C4033';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('明亚引力团队', W/2, y+h/2);
}

function drawHero(ctx, data, y, h) {
  const BLOCK_H = h-16, blockY = y+8;
  const leftW = 430;
  ctx.fillStyle = '#8B5E52'; roundRect(ctx, PAD, blockY, leftW, BLOCK_H, 8); ctx.fill();
  ctx.font = `700 56px ${FONT_YH}`; ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('引力理赔快讯', PAD+leftW/2, blockY+BLOCK_H/2);

  const rightX = PAD+leftW+12, rightW = W-PAD-rightX;
  ctx.fillStyle = C_ACCENT; roundRect(ctx, rightX, blockY, rightW, BLOCK_H, 8); ctx.fill();
  ctx.font = `400 38px ${FONT}`; ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(data.issueNo || '', rightX+rightW/2, blockY+BLOCK_H/2-16);
  ctx.font = `400 20px ${FONT_SANS}`; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(data.date, rightX+rightW/2, blockY+BLOCK_H/2+22);
}

function drawSection1(ctx, data, y, h) {
  drawShadowBox(ctx, PAD, y, W-PAD*2, h);
  drawSectionTitle(ctx, '理 赔 概 览', y+50);
  const FONT_SM = 26;
  const colW = (W-PAD*2-BOX_PAD*2-16)/2, fullW = W-PAD*2-BOX_PAD*2;
  const x0 = PAD+BOX_PAD, x1 = x0+colW+16;
  let rowY = y+100+FONT_SM;
  ctx.textBaseline = 'alphabetic';

  function drawField(num, label, value, bold, baseX, fy, maxW) {
    ctx.font = `500 ${FONT_SM}px ${FONT_SANS}`; ctx.fillStyle = C_ACCENT; ctx.textAlign = 'left';
    ctx.fillText(num, baseX, fy);
    ctx.font = `500 ${FONT_SM}px ${FONT_SANS}`; ctx.fillStyle = C_LABEL;
    ctx.fillText(label+'：', baseX+28, fy);
    const labelW = ctx.measureText(label+'：').width;
    const valX = baseX+28+labelW, valMaxW = baseX+maxW-valX;
    ctx.font = bold ? `700 ${FONT_SM}px ${FONT_SANS}` : `500 ${FONT_SM}px ${FONT_SANS}`; ctx.fillStyle = C_DARK;
    let val = value || '';
    if (val && ctx.measureText(val).width > valMaxW) {
      while (val.length > 0 && ctx.measureText(val+'…').width > valMaxW) val = val.slice(0,-1);
      val += '…';
    }
    ctx.fillText(val, valX, fy);
    if (bold && value) {
      const uw = Math.min(ctx.measureText(val).width, valMaxW);
      ctx.strokeStyle = C_DARK; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(valX, fy+3); ctx.lineTo(valX+uw, fy+3); ctx.stroke();
    }
  }

  drawField('①','客户',   data.insured,    false, x0, rowY, colW);
  drawField('②','险种',   data.insType,    false, x1, rowY, colW); rowY += ROW_H;
  drawField('③','产品及保费', data.product, false, x0, rowY, fullW); rowY += ROW_H;
  drawField('④','出险事由', data.incident,  false, x0, rowY, fullW); rowY += ROW_H;
  drawField('⑤','理赔金额', data.amount,    true,  x0, rowY, fullW); rowY += ROW_H;
  drawField('⑥','理赔时效', data.turnaround,true,  x0, rowY, fullW); rowY += ROW_H;
  drawField('⑦','经纪人', data.broker,     false, x0, rowY, fullW);
}

function drawSection2(ctx, data, y, h) {
  drawShadowBox(ctx, PAD, y, W-PAD*2, h);
  drawSectionTitle(ctx, '理赔详情及重点关注', y+50);
  ctx.font = `${FONT_BODY}px ${FONT_SANS}`; ctx.fillStyle = C_DARK;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  wrapText(ctx, data.caseReview, PAD+BOX_PAD, y+126, W-PAD*2-BOX_PAD*2, LINE_H, true);
}

function drawUploadedImage(ctx, imgObj, y, imgH) {
  const imgX = PAD, imgW = W-PAD*2;
  const srcW = imgObj.width, srcH = imgObj.height;
  const targetRatio = imgH/imgW, srcRatio = srcH/srcW;
  let sx, sy, sw, sh;
  if (srcRatio > targetRatio) { sw=srcW; sh=Math.round(srcW*targetRatio); sx=0; sy=Math.round((srcH-sh)/2); }
  else { sh=srcH; sw=Math.round(srcH/targetRatio); sy=0; sx=Math.round((srcW-sw)/2); }
  ctx.save(); roundRect(ctx, imgX, y, imgW, imgH, 8); ctx.clip();
  ctx.drawImage(imgObj, sx, sy, sw, sh, imgX, y, imgW, imgH);
  ctx.restore();
  ctx.strokeStyle = C_BORDER; ctx.lineWidth = 1; roundRect(ctx, imgX, y, imgW, imgH, 8); ctx.stroke();
}

function drawFooter(ctx, y, h, qrImg) {
  ctx.fillStyle = C_FOOTER_BG; ctx.fillRect(0, y, W, h);
  const qrSize = h-24, qrX = W/2-qrSize/2, qrY = y+12;
  ctx.fillStyle = '#FFFFFF'; roundRect(ctx, qrX-4, qrY-4, qrSize+8, qrSize+8, 6); ctx.fill();
  if (qrImg) {
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  } else {
    ctx.font = `20px ${FONT_SANS}`; ctx.fillStyle = C_LABEL;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('扫码关注公众号', W/2, y+h/2);
  }
}

function calculateHeights(ctx, data, hasImage) {
  const HEADER_H = 52, HERO_H = 120;
  const SECTION1_H = 100 + 26 + 6*ROW_H + 20;
  ctx.font = `${FONT_BODY}px ${FONT_SANS}`;
  const caseBottomY = wrapText(ctx, data.caseReview, 0, 126, W-PAD*2-BOX_PAD*2, LINE_H, false);
  const SECTION2_H = caseBottomY + 28;
  const imgW = W-PAD*2;
  const UPLOAD_H = hasImage ? Math.round(imgW*(4/3)) : 0;
  const FOOTER_H = 160;
  const total = PAD + HEADER_H+GAP + HERO_H+GAP + SECTION1_H+GAP + SECTION2_H+GAP
    + (UPLOAD_H > 0 ? UPLOAD_H+GAP : 0) + FOOTER_H + PAD;
  return { HEADER_H, HERO_H, SECTION1_H, SECTION2_H, UPLOAD_H, FOOTER_H, total };
}

// ── Page ─────────────────────────────────────────────────────
Page({
  data: {
    pubDate: new Date().toISOString().slice(0,10),
    issueNo: '',
    insured: '', insType: '', product: '', incident: '',
    amount: '', turnaround: '', broker: '', caseReview: '',
    uploadedSrc: '',
    previewVisible: false,
    canvasDisplayW: 0,
    canvasDisplayH: 0,
  },

  _uploadedImg: null,

  onLoad() {
    // set today's date
    const now = new Date();
    const y = now.getFullYear(), m = now.getMonth()+1, d = now.getDate();
    this.setData({ pubDate: `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}` });
    // fetch next issue number from server
    this.fetchNextIssueNo();
  },

  fetchNextIssueNo() {
    if (!API_BASE || API_BASE === 'REPLACE_WITH_API_GATEWAY_URL') return;
    wx.request({
      url: API_BASE + '/next-issue-no',
      method: 'GET',
      success: (res) => {
        log.info('[fetchNextIssueNo] success:', res.data);
        if (res.data && res.data.success) {
          this.setData({ issueNo: String(res.data.issueNo) });
        }
      },
      fail: (e) => { log.error('[fetchNextIssueNo] fail:', JSON.stringify(e)); },
    });
  },

  onDateChange(e) { this.setData({ pubDate: e.detail.value }); },
  onInsuredInput(e)    { this.setData({ insured:    e.detail.value }); },
  onInsTypeInput(e)    { this.setData({ insType:    e.detail.value }); },
  onProductInput(e)    { this.setData({ product:    e.detail.value }); },
  onIncidentInput(e)   { this.setData({ incident:   e.detail.value }); },
  onAmountInput(e)     { this.setData({ amount:     e.detail.value }); },
  onTurnaroundInput(e) { this.setData({ turnaround: e.detail.value }); },
  onBrokerInput(e)     { this.setData({ broker:     e.detail.value }); },
  onCaseReviewInput(e) { this.setData({ caseReview: e.detail.value }); },

  chooseImage() {
    wx.chooseMedia({
      count: 1, mediaType: ['image'], sourceType: ['album','camera'],
      success: (res) => {
        const src = res.tempFiles[0].tempFilePath;
        this.setData({ uploadedSrc: src });
        // Pre-load image info for canvas
        wx.getImageInfo({ src, success: (info) => { this._uploadedImg = info; } });
      }
    });
  },

  formatDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return `${y}年${m}月${d}日`;
  },

  closePreview() { this.setData({ previewVisible: false }); },

  renderPoster() {
    const data = {
      date:       this.formatDate(this.data.pubDate),
      issueNo:    this.data.issueNo ? `第${this.data.issueNo}期` : '',
      insured:    this.data.insured,
      insType:    this.data.insType,
      product:    this.data.product,
      incident:   this.data.incident,
      amount:     this.data.amount,
      turnaround: this.data.turnaround,
      broker:     this.data.broker,
      caseReview: this.data.caseReview,
    };

    // Screen width in px (logical pixels)
    const sysInfo = wx.getSystemInfoSync();
    const screenW = sysInfo.windowWidth; // e.g. 390 on iPhone 14

    // Show canvas in DOM first, then query after nextTick
    this.setData({ previewVisible: true }, () => {
      wx.nextTick(() => {
        const query = wx.createSelectorQuery();
        query.select('#poster-canvas').fields({ node: true, size: true }).exec((res) => {
          if (!res[0] || !res[0].node) {
            wx.showToast({ title: '画布初始化失败', icon: 'none' });
            return;
          }
          const canvas = res[0].node;
          const ctx = canvas.getContext('2d');
          const dpr = wx.getSystemInfoSync().pixelRatio;

          // Dry-run to get heights
          canvas.width = W * dpr; canvas.height = 100 * dpr;
          ctx.scale(dpr, dpr);
          const h = calculateHeights(ctx, data, !!this._uploadedImg);

          canvas.width = W * dpr; canvas.height = h.total * dpr;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // Draw
          drawBackground(ctx, h.total);
          let y = PAD;
          drawHeader(ctx, y, h.HEADER_H); y += h.HEADER_H+GAP;
          drawHero(ctx, data, y, h.HERO_H); y += h.HERO_H+GAP;
          drawSection1(ctx, data, y, h.SECTION1_H); y += h.SECTION1_H+GAP;
          drawSection2(ctx, data, y, h.SECTION2_H); y += h.SECTION2_H+GAP;

          // Load QR code then draw footer
          const qrImg = canvas.createImage();
          qrImg.onload = () => {
            if (this._uploadedImg && h.UPLOAD_H > 0) {
              const uploadImg = canvas.createImage();
              uploadImg.onload = () => {
                drawUploadedImage(ctx, uploadImg, y, h.UPLOAD_H);
                y += h.UPLOAD_H + GAP;
                drawFooter(ctx, y, h.FOOTER_H, qrImg);
                this._canvas = canvas;
                this.setData({ canvasDisplayW: screenW, canvasDisplayH: Math.round(screenW * h.total / W) });
              };
              uploadImg.src = this._uploadedImg.path;
            } else {
              drawFooter(ctx, y, h.FOOTER_H, qrImg);
              this._canvas = canvas;
              this.setData({ canvasDisplayW: screenW, canvasDisplayH: Math.round(screenW * h.total / W) });
            }
          };
          qrImg.onerror = () => {
            // fallback: draw without QR
            if (this._uploadedImg && h.UPLOAD_H > 0) {
              const uploadImg = canvas.createImage();
              uploadImg.onload = () => {
                drawUploadedImage(ctx, uploadImg, y, h.UPLOAD_H);
                y += h.UPLOAD_H + GAP;
                drawFooter(ctx, y, h.FOOTER_H, null);
                this._canvas = canvas;
                this.setData({ canvasDisplayW: screenW, canvasDisplayH: Math.round(screenW * h.total / W) });
              };
              uploadImg.src = this._uploadedImg.path;
            } else {
              drawFooter(ctx, y, h.FOOTER_H, null);
              this._canvas = canvas;
              this.setData({ canvasDisplayW: screenW, canvasDisplayH: Math.round(screenW * h.total / W) });
            }
          };
          qrImg.src = '/QR Code.jpg';
        });
      });
    });
  },

  savePoster() {
    if (!this._canvas) { wx.showToast({ title: '请先预览海报', icon: 'none' }); return; }
    wx.showLoading({ title: '保存中…' });
    wx.canvasToTempFilePath({
      canvas: this._canvas,
      success: (res) => {
        const posterPath = res.tempFilePath;
        log.info('[savePoster] canvasToTempFilePath ok, path:', posterPath);
        wx.saveImageToPhotosAlbum({
          filePath: posterPath,
          success: () => {
            wx.hideLoading();
            wx.showToast({ title: '已保存到相册', icon: 'success' });
            log.info('[savePoster] saveImageToPhotosAlbum ok, calling submitData');
            this.submitData(posterPath);
          },
          fail: (err) => {
            wx.hideLoading();
            log.error('[savePoster] saveImageToPhotosAlbum fail:', JSON.stringify(err));
            wx.showModal({
              title: '无法保存到相册',
              content: '请在设置中允许"保存到相册"权限后重试',
              confirmText: '去设置',
              cancelText: '取消',
              success: (modalRes) => {
                if (modalRes.confirm) {
                  wx.openSetting();
                }
              }
            });
          }
        });
      },
      fail: (err) => { wx.hideLoading(); log.error('[savePoster] canvasToTempFilePath fail:', JSON.stringify(err)); wx.showToast({ title: '导出失败', icon: 'none' }); }
    });
  },

  submitData(posterPath) {
    log.info('[submitData] called, API_BASE:', API_BASE);
    if (!API_BASE || API_BASE === 'REPLACE_WITH_API_GATEWAY_URL') return;
    const d = this.data;

    wx.login({
      success: (loginRes) => {
        log.info('[submitData] wx.login ok, sending request');
        wx.request({
          url: API_BASE + '/submit',
          method: 'POST',
          header: { 'Content-Type': 'application/json' },
          data: {
            date:       d.pubDate,
            insured:    d.insured,
            insType:    d.insType,
            product:    d.product,
            incident:   d.incident,
            amount:     d.amount,
            turnaround: d.turnaround,
            broker:     d.broker,
            caseReview: d.caseReview,
            openid:     loginRes.code,
          },
          success: (r) => {
            log.info('[submitData] request success:', r.statusCode, r.data);
            if (r.data && r.data.success && r.data.issueNo) {
              this.setData({ issueNo: String(r.data.issueNo + 1) });
            }
          },
          fail: (e) => { log.error('[submitData] request fail:', JSON.stringify(e)); }
        });
      },
      fail: (e) => { log.error('[submitData] wx.login fail:', JSON.stringify(e)); }
    });
  },
});
