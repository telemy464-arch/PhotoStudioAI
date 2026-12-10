/**
 * PhotoStudio AI - ID Card (NID) A4 & Document Perspective Scanner (js/doc_tools.js)
 * Features:
 * 1. NID / ID Card Front-Back A4 Sheet Builder (85.6mm x 54mm true size, 1/2/4 sets, Color/Enhanced/Crisp B&W Photocopy)
 * 2. Document A4 Scanner with Interactive 4-Corner Perspective Warp & Magic Scan Enhancement
 */

(function () {
  'use strict';

  // =========================================================================
  // SHARED GEOMETRY & IMAGE FILTER HELPERS
  // =========================================================================
  function solveLinearSystem(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let maxRow = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) maxRow = r;
      }
      const tmp = M[col];
      M[col] = M[maxRow];
      M[maxRow] = tmp;

      const pivot = M[col][col];
      if (Math.abs(pivot) < 1e-10) continue;
      for (let j = col; j <= n; j++) M[col][j] /= pivot;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = M[r][col];
        for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
      }
    }
    return M.map((row) => row[n]);
  }

  /**
   * Compute 3x3 inverse homography mapping destination rectangle (0..dstW, 0..dstH) -> source quad [tl, tr, br, bl]
   */
  function computeInverseHomography(dstW, dstH, quad) {
    const dstPts = [
      [0, 0],
      [dstW, 0],
      [dstW, dstH],
      [0, dstH],
    ];
    const A = [];
    const b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = dstPts[i];
      const [u, v] = [quad[i].x, quad[i].y];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
      b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
      b.push(v);
    }
    const h = solveLinearSystem(A, b);
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }

  function warpPerspective(sourceImg, quadNormalized, outW, outH) {
    const srcW = sourceImg.naturalWidth || sourceImg.width;
    const srcH = sourceImg.naturalHeight || sourceImg.height;

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = srcW;
    srcCanvas.height = srcH;
    const sCtx = srcCanvas.getContext('2d');
    sCtx.drawImage(sourceImg, 0, 0, srcW, srcH);
    const srcData = sCtx.getImageData(0, 0, srcW, srcH).data;

    const quadPx = quadNormalized.map((p) => ({ x: p.x * srcW, y: p.y * srcH }));
    const H = computeInverseHomography(outW, outH, quadPx);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const oCtx = outCanvas.getContext('2d');
    const outImgData = oCtx.createImageData(outW, outH);
    const dst = outImgData.data;

    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        const denom = H[6] * x + H[7] * y + H[8];
        if (Math.abs(denom) < 1e-8) continue;
        const sx = (H[0] * x + H[1] * y + H[2]) / denom;
        const sy = (H[3] * x + H[4] * y + H[5]) / denom;

        const ix = Math.floor(sx);
        const iy = Math.floor(sy);
        const oIdx = (y * outW + x) * 4;

        if (ix >= 0 && ix < srcW - 1 && iy >= 0 && iy < srcH - 1) {
          const fx = sx - ix;
          const fy = sy - iy;
          const i00 = (iy * srcW + ix) * 4;
          const i10 = i00 + 4;
          const i01 = i00 + srcW * 4;
          const i11 = i01 + 4;

          const w00 = (1 - fx) * (1 - fy);
          const w10 = fx * (1 - fy);
          const w01 = (1 - fx) * fy;
          const w11 = fx * fy;

          dst[oIdx] = srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11;
          dst[oIdx + 1] =
            srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11;
          dst[oIdx + 2] =
            srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11;
          dst[oIdx + 3] = 255;
        } else {
          dst[oIdx] = 255;
          dst[oIdx + 1] = 255;
          dst[oIdx + 2] = 255;
          dst[oIdx + 3] = 255;
        }
      }
    }

    oCtx.putImageData(outImgData, 0, 0);
    return outCanvas;
  }

  function applyDocumentFilter(canvas, mode = 'original') {
    if (mode === 'original') return canvas;
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(canvas, 0, 0);

    const imgData = ctx.getImageData(0, 0, out.width, out.height);
    const d = imgData.data;

    if (mode === 'enhanced' || mode === 'bright_color') {
      for (let i = 0; i < d.length; i += 4) {
        for (let c = 0; c < 3; c++) {
          let v = (d[i + c] - 128) * 1.24 + 136;
          if (v > 218) v = 255; // Whiten off-white paper cleanly
          d[i + c] = Math.max(0, Math.min(255, v));
        }
      }
    } else if (mode === 'photocopy' || mode === 'magic_bw') {
      const contrast = mode === 'magic_bw' ? 1.65 : 1.45;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        let v = (lum - 135) * contrast + 145;
        if (v > 210) v = 255;
        if (v < 45) v = 18;
        v = Math.max(0, Math.min(255, v));
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return out;
  }

  function rotateCanvas90(imgOrCanvas) {
    const w = imgOrCanvas.naturalWidth || imgOrCanvas.width;
    const h = imgOrCanvas.naturalHeight || imgOrCanvas.height;
    const c = document.createElement('canvas');
    c.width = h;
    c.height = w;
    const ctx = c.getContext('2d');
    ctx.translate(h / 2, w / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(imgOrCanvas, -w / 2, -h / 2);
    return c;
  }

  // =========================================================================
  // PART 1: ID CARD (NID) A4 BUILDER
  // =========================================================================
  const nidState = {
    front: null,
    back: null,
    layout: 'stacked', // 'stacked' | 'side_by_side' | 'two_sets' | 'four_sets'
    filter: 'enhanced',
    showBorders: true,
    nextSlot: 'front',
    sheetCanvas: null,
  };

  function initNidStudio() {
    const fInput = document.getElementById('nid-front-input');
    const bInput = document.getElementById('nid-back-input');
    const layoutSel = document.getElementById('nid-layout-select');
    const filterSel = document.getElementById('nid-filter-select');
    const borderCheck = document.getElementById('nid-border-check');

    if (!fInput || !bInput) return;

    fInput.addEventListener('change', (e) => {
      if (e.target.files?.[0]) loadNidFile('front', e.target.files[0]);
    });
    bInput.addEventListener('change', (e) => {
      if (e.target.files?.[0]) loadNidFile('back', e.target.files[0]);
    });

    document.getElementById('nid-front-rotate-btn')?.addEventListener('click', () => {
      if (!nidState.front) return;
      nidState.front = rotateCanvas90(nidState.front);
      updateNidThumb('front');
      renderNidA4Sheet();
    });
    document.getElementById('nid-back-rotate-btn')?.addEventListener('click', () => {
      if (!nidState.back) return;
      nidState.back = rotateCanvas90(nidState.back);
      updateNidThumb('back');
      renderNidA4Sheet();
    });

    if (layoutSel) {
      layoutSel.addEventListener('change', (e) => {
        nidState.layout = e.target.value;
        renderNidA4Sheet();
      });
    }
    if (filterSel) {
      filterSel.addEventListener('change', (e) => {
        nidState.filter = e.target.value;
        renderNidA4Sheet();
      });
    }
    if (borderCheck) {
      borderCheck.addEventListener('change', (e) => {
        nidState.showBorders = e.target.checked;
        renderNidA4Sheet();
      });
    }

    document.getElementById('nid-download-jpg-btn')?.addEventListener('click', () => exportNid('jpg'));
    document.getElementById('nid-download-pdf-btn')?.addEventListener('click', () => exportNid('pdf'));
    document.getElementById('nid-print-btn')?.addEventListener('click', () => exportNid('print'));

    renderNidA4Sheet();
  }

  function loadNidFile(side, file) {
    const reader = new FileReader();
    reader.onload = (evt) => loadNidFromDataUrl(side, evt.target.result);
    reader.readAsDataURL(file);
  }

  function loadNidFromDataUrl(side, dataUrl) {
    const img = new Image();
    img.onload = () => {
      nidState[side] = img;
      updateNidThumb(side);
      renderNidA4Sheet();
    };
    img.src = dataUrl;
  }

  function addNidFromDataUrl(dataUrl) {
    loadNidFromDataUrl(nidState.nextSlot, dataUrl);
    nidState.nextSlot = nidState.nextSlot === 'front' ? 'back' : 'front';
  }

  function updateNidThumb(side) {
    const thumb = document.getElementById(`nid-${side}-thumb`);
    if (!thumb || !nidState[side]) return;
    thumb.src = nidState[side].toDataURL ? nidState[side].toDataURL('image/jpeg', 0.85) : nidState[side].src;
    thumb.classList.remove('hidden');
  }

  function drawCardFitted(ctx, rawCard, x, y, w, h, filterMode, drawBorder) {
    if (!rawCard) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.setLineDash([8, 8]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
      return;
    }

    // Render card to exact target pixel canvas, then apply filter
    const cardCanvas = document.createElement('canvas');
    cardCanvas.width = w;
    cardCanvas.height = h;
    const cCtx = cardCanvas.getContext('2d');
    cCtx.fillStyle = '#ffffff';
    cCtx.fillRect(0, 0, w, h);

    const srcW = rawCard.naturalWidth || rawCard.width;
    const srcH = rawCard.naturalHeight || rawCard.height;
    const scale = Math.min(w / srcW, h / srcH);
    const dw = srcW * scale;
    const dh = srcH * scale;
    cCtx.drawImage(rawCard, (w - dw) / 2, (h - dh) / 2, dw, dh);

    const filtered = applyDocumentFilter(cardCanvas, filterMode);
    ctx.drawImage(filtered, x, y, w, h);

    if (drawBorder) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
    }
  }

  function renderNidA4Sheet() {
    const scale = 300 / 25.4;
    const pageW = Math.round(210 * scale);
    const pageH = Math.round(297 * scale);

    const sheet = document.createElement('canvas');
    sheet.width = pageW;
    sheet.height = pageH;
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageW, pageH);

    // Standard ID-1 Card Size = 85.6mm x 54mm
    const cardW = Math.round(85.6 * scale);
    const cardH = Math.round(54 * scale);

    if (nidState.layout === 'stacked') {
      const cx = Math.round((pageW - cardW) / 2);
      drawCardFitted(ctx, nidState.front, cx, Math.round(30 * scale), cardW, cardH, nidState.filter, nidState.showBorders);
      drawCardFitted(ctx, nidState.back, cx, Math.round(98 * scale), cardW, cardH, nidState.filter, nidState.showBorders);
    } else if (nidState.layout === 'side_by_side') {
      const gap = Math.round(12 * scale);
      const startX = Math.round((pageW - (cardW * 2 + gap)) / 2);
      const y = Math.round(30 * scale);
      drawCardFitted(ctx, nidState.front, startX, y, cardW, cardH, nidState.filter, nidState.showBorders);
      drawCardFitted(ctx, nidState.back, startX + cardW + gap, y, cardW, cardH, nidState.filter, nidState.showBorders);
    } else {
      const sets = nidState.layout === 'four_sets' ? 4 : 2;
      const gapX = Math.round(12 * scale);
      const gapY = Math.round(12 * scale);
      const startX = Math.round((pageW - (cardW * 2 + gapX)) / 2);
      const startY = Math.round(20 * scale);
      for (let r = 0; r < sets; r++) {
        const y = startY + r * (cardH + gapY);
        drawCardFitted(ctx, nidState.front, startX, y, cardW, cardH, nidState.filter, nidState.showBorders);
        drawCardFitted(ctx, nidState.back, startX + cardW + gapX, y, cardW, cardH, nidState.filter, nidState.showBorders);
      }
    }

    nidState.sheetCanvas = sheet;
    const preview = document.getElementById('nid-preview-canvas');
    if (preview) {
      preview.width = 744;
      preview.height = 1052;
      preview.getContext('2d').drawImage(sheet, 0, 0, preview.width, preview.height);
    }
  }

  function exportNid(mode) {
    if (!nidState.front && !nidState.back) {
      alert('আগে আইডি কার্ডের সামনের বা পেছনের ছবি আপলোড করুন।');
      return;
    }
    if (!nidState.sheetCanvas) renderNidA4Sheet();
    window.studioStats?.record('nid', 1);

    if (mode === 'jpg') {
      const link = document.createElement('a');
      link.download = 'NID_Card_A4_300dpi.jpg';
      link.href = nidState.sheetCanvas.toDataURL('image/jpeg', 0.95);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (mode === 'pdf') {
      if (typeof jspdf === 'undefined' || !jspdf.jsPDF) return;
      const doc = new jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      doc.addImage(nidState.sheetCanvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      doc.save('NID_Card_A4.pdf');
    } else if (mode === 'print') {
      const container = document.getElementById('print-sheet-container');
      if (!container) return;
      document.body.classList.remove('printing-compose');
      container.innerHTML = '';
      const img = document.createElement('img');
      img.src = nidState.sheetCanvas.toDataURL('image/jpeg', 0.95);
      img.style.width = '100%';
      img.style.display = 'block';
      container.appendChild(img);
      setTimeout(() => window.print(), 150);
    }
  }

  // =========================================================================
  // PART 2: DOCUMENT A4 PERSPECTIVE SCANNER
  // =========================================================================
  const docScanState = {
    source: null,
    corners: [
      { x: 0.06, y: 0.06 }, // TL
      { x: 0.94, y: 0.06 }, // TR
      { x: 0.94, y: 0.94 }, // BR
      { x: 0.06, y: 0.94 }, // BL
    ],
    activeCornerIdx: -1,
    filter: 'magic_bw',
    marginMm: 8,
    resultA4Canvas: null,
  };

  function initDocScanner() {
    const fileInput = document.getElementById('docscan-file-input');
    const cropCanvas = document.getElementById('docscan-crop-canvas');
    const straightenBtn = document.getElementById('docscan-straighten-btn');
    const resetBtn = document.getElementById('docscan-reset-corners-btn');
    const rotateBtn = document.getElementById('docscan-rotate-btn');
    const filterSel = document.getElementById('docscan-filter-select');

    if (!fileInput || !cropCanvas) return;

    fileInput.addEventListener('change', (e) => {
      if (e.target.files?.[0]) {
        const reader = new FileReader();
        reader.onload = (evt) => loadDocFromDataUrl(evt.target.result);
        reader.readAsDataURL(e.target.files[0]);
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        docScanState.corners = [
          { x: 0.05, y: 0.05 },
          { x: 0.95, y: 0.05 },
          { x: 0.95, y: 0.95 },
          { x: 0.05, y: 0.95 },
        ];
        drawCropOverlay();
      });
    }

    if (rotateBtn) {
      rotateBtn.addEventListener('click', () => {
        if (!docScanState.source) return;
        docScanState.source = rotateCanvas90(docScanState.source);
        drawCropOverlay();
        straightenDocument();
      });
    }

    if (straightenBtn) straightenBtn.addEventListener('click', straightenDocument);
    if (filterSel) {
      filterSel.addEventListener('change', (e) => {
        docScanState.filter = e.target.value;
        straightenDocument();
      });
    }

    document.getElementById('docscan-download-jpg-btn')?.addEventListener('click', () => exportDocScan('jpg'));
    document.getElementById('docscan-download-pdf-btn')?.addEventListener('click', () => exportDocScan('pdf'));
    document.getElementById('docscan-print-btn')?.addEventListener('click', () => exportDocScan('print'));

    // Pointer interaction for 4 corners
    const getNormPos = (clientX, clientY) => {
      const rect = cropCanvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      };
    };

    const startDrag = (clientX, clientY) => {
      if (!docScanState.source) return;
      const pos = getNormPos(clientX, clientY);
      let best = -1;
      let bestDist = 0.09;
      docScanState.corners.forEach((c, idx) => {
        const d = Math.hypot(c.x - pos.x, c.y - pos.y);
        if (d < bestDist) {
          bestDist = d;
          best = idx;
        }
      });
      docScanState.activeCornerIdx = best;
    };

    const moveDrag = (clientX, clientY) => {
      if (docScanState.activeCornerIdx < 0) return;
      docScanState.corners[docScanState.activeCornerIdx] = getNormPos(clientX, clientY);
      drawCropOverlay();
    };

    const endDrag = () => {
      docScanState.activeCornerIdx = -1;
    };

    cropCanvas.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', endDrag);

    cropCanvas.addEventListener('touchstart', (e) => {
      if (e.touches[0]) {
        startDrag(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }
    }, { passive: false });
    cropCanvas.addEventListener('touchmove', (e) => {
      if (e.touches[0] && docScanState.activeCornerIdx >= 0) {
        moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }
    }, { passive: false });
    window.addEventListener('touchend', endDrag);
  }

  function loadDocFromDataUrl(dataUrl) {
    const img = new Image();
    img.onload = () => {
      docScanState.source = img;
      docScanState.corners = [
        { x: 0.06, y: 0.06 },
        { x: 0.94, y: 0.06 },
        { x: 0.94, y: 0.94 },
        { x: 0.06, y: 0.94 },
      ];
      drawCropOverlay();
      straightenDocument();
    };
    img.src = dataUrl;
  }

  function drawCropOverlay() {
    const canvas = document.getElementById('docscan-crop-canvas');
    if (!canvas || !docScanState.source) return;
    const srcW = docScanState.source.naturalWidth || docScanState.source.width;
    const srcH = docScanState.source.naturalHeight || docScanState.source.height;

    const maxW = 540;
    const scale = Math.min(1, maxW / srcW);
    canvas.width = Math.round(srcW * scale);
    canvas.height = Math.round(srcH * scale);

    const ctx = canvas.getContext('2d');
    ctx.drawImage(docScanState.source, 0, 0, canvas.width, canvas.height);

    const pts = docScanState.corners.map((c) => ({ x: c.x * canvas.width, y: c.y * canvas.height }));
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();
    ctx.stroke();

    pts.forEach((p, idx) => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), p.x, p.y);
    });
  }

  function straightenDocument() {
    if (!docScanState.source) return;

    // 200 DPI A4 inner box (1654 x 2339 px) for instant smooth warp in browser
    const a4W = 1654;
    const a4H = 2339;
    const marginPx = Math.round((docScanState.marginMm / 210) * a4W);
    const warpW = a4W - marginPx * 2;
    const warpH = a4H - marginPx * 2;

    const warped = warpPerspective(docScanState.source, docScanState.corners, warpW, warpH);
    const filtered = applyDocumentFilter(warped, docScanState.filter);

    const a4 = document.createElement('canvas');
    a4.width = a4W;
    a4.height = a4H;
    const ctx = a4.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, a4W, a4H);
    ctx.drawImage(filtered, marginPx, marginPx);

    docScanState.resultA4Canvas = a4;

    const preview = document.getElementById('docscan-result-canvas');
    if (preview) {
      preview.width = 595;
      preview.height = 842;
      preview.getContext('2d').drawImage(a4, 0, 0, preview.width, preview.height);
    }
  }

  function exportDocScan(mode) {
    if (!docScanState.resultA4Canvas) {
      alert('আগে একটি ডকুমেন্টের ছবি আপলোড করুন।');
      return;
    }
    window.studioStats?.record('docscan', 1);

    if (mode === 'jpg') {
      const link = document.createElement('a');
      link.download = 'Document_A4_Scan.jpg';
      link.href = docScanState.resultA4Canvas.toDataURL('image/jpeg', 0.94);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (mode === 'pdf') {
      if (typeof jspdf === 'undefined' || !jspdf.jsPDF) return;
      const doc = new jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      doc.addImage(docScanState.resultA4Canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      doc.save('Document_A4_Scan.pdf');
    } else if (mode === 'print') {
      const container = document.getElementById('print-sheet-container');
      if (!container) return;
      document.body.classList.remove('printing-compose');
      container.innerHTML = '';
      const img = document.createElement('img');
      img.src = docScanState.resultA4Canvas.toDataURL('image/jpeg', 0.94);
      img.style.width = '100%';
      img.style.display = 'block';
      container.appendChild(img);
      setTimeout(() => window.print(), 150);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNidStudio();
    initDocScanner();
  });

  window.docTools = {
    addNidFromDataUrl,
    loadDocFromDataUrl,
  };
})();
