/**
 * PhotoStudio AI - Batch Multi-Customer Passport Studio & Joint (Couple) Photo Studio (js/batch_studio.js)
 * Features:
 * 1. Multi-customer batch upload (10+ photos), sequential AI cutout & face crop, per-person passport/stamp copy counts
 * 2. Global background color, AI HD Enhance toggle, quick copy presets (2/4/6/8 + All Stamp)
 * 3. Combined multi-page A4 sheet packing all customers' passport & stamp copies -> JPG / Multi-page PDF / Direct Print
 * 4. Joint / Couple Photo (1.6" x 1.5" = 480x450px @ 300 DPI) from 2 separate portraits with independent alignment
 */

(function () {
  'use strict';

  // =========================================================================
  // PART 1: BATCH PASSPORT & STAMP STUDIO
  // =========================================================================
  const batchState = {
    items: [], // { id, name, rawImg, cutoutCanvas, detection, pRect, sRect, passportCanvas, stampCanvas, passportCount, stampCount, status: 'pending'|'processing'|'ready'|'error' }
    bgColor: '#ffffff',
    aiEnhance: true,
    showCutMarks: true,
    isProcessingQueue: false,
    previewPageIndex: 0,
    sheetPages: [], // Array of HTMLCanvasElement (2480 x 3508 px @ 300 DPI A4)
  };

  let nextItemId = 1;

  function initBatchStudio() {
    const fileInput = document.getElementById('batch-file-input');
    const dropZone = document.getElementById('batch-drop-zone');
    const clearAllBtn = document.getElementById('batch-clear-all-btn');
    const enhanceToggle = document.getElementById('batch-enhance-toggle');
    const cutMarksCheck = document.getElementById('batch-cut-marks-check');
    const customBgInput = document.getElementById('batch-custom-bg-picker');
    const allStampBtn = document.getElementById('batch-all-stamp-btn');
    const downloadJpgBtn = document.getElementById('batch-download-jpg-btn');
    const downloadPdfBtn = document.getElementById('batch-download-pdf-btn');
    const printBtn = document.getElementById('batch-print-btn');
    const prevPageBtn = document.getElementById('batch-prev-page-btn');
    const nextPageBtn = document.getElementById('batch-next-page-btn');

    if (!fileInput || !dropZone) return;

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) {
        addFiles(e.target.files);
        fileInput.value = '';
      }
    });

    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('border-brand-500', 'bg-blue-50/60');
    });

    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('border-brand-500', 'bg-blue-50/60');
    });

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('border-brand-500', 'bg-blue-50/60');
      if (e.dataTransfer.files && e.dataTransfer.files.length) {
        addFiles(e.dataTransfer.files);
      }
    });

    document.querySelectorAll('.batch-bg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        batchState.bgColor = btn.getAttribute('data-color') || '#ffffff';
        document.querySelectorAll('.batch-bg-btn').forEach((b) => {
          b.classList.remove('ring-2', 'ring-brand-500', 'ring-offset-2');
        });
        btn.classList.add('ring-2', 'ring-brand-500', 'ring-offset-2');
        rerenderAllProcessed();
      });
    });

    if (customBgInput) {
      customBgInput.addEventListener('input', (e) => {
        batchState.bgColor = e.target.value;
        rerenderAllProcessed();
      });
    }

    if (enhanceToggle) {
      enhanceToggle.addEventListener('change', (e) => {
        batchState.aiEnhance = e.target.checked;
        rerenderAllProcessed();
      });
    }

    if (cutMarksCheck) {
      cutMarksCheck.addEventListener('change', (e) => {
        batchState.showCutMarks = e.target.checked;
        rebuildCombinedSheets();
      });
    }

    document.querySelectorAll('[data-batch-all-passport]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const count = parseInt(btn.getAttribute('data-batch-all-passport'), 10) || 4;
        batchState.items.forEach((it) => {
          it.passportCount = count;
        });
        renderBatchList();
        rebuildCombinedSheets();
      });
    });

    if (allStampBtn) {
      allStampBtn.addEventListener('click', () => {
        const anyZero = batchState.items.some((it) => it.stampCount === 0);
        batchState.items.forEach((it) => {
          it.stampCount = anyZero ? Math.max(4, it.stampCount || 4) : 0;
        });
        renderBatchList();
        rebuildCombinedSheets();
      });
    }

    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => {
        batchState.items = [];
        batchState.sheetPages = [];
        batchState.previewPageIndex = 0;
        renderBatchUI();
      });
    }

    if (prevPageBtn) {
      prevPageBtn.addEventListener('click', () => {
        if (batchState.previewPageIndex > 0) {
          batchState.previewPageIndex--;
          drawCurrentPreviewPage();
        }
      });
    }

    if (nextPageBtn) {
      nextPageBtn.addEventListener('click', () => {
        if (batchState.previewPageIndex < batchState.sheetPages.length - 1) {
          batchState.previewPageIndex++;
          drawCurrentPreviewPage();
        }
      });
    }

    if (downloadJpgBtn) downloadJpgBtn.addEventListener('click', downloadBatchJPG);
    if (downloadPdfBtn) downloadPdfBtn.addEventListener('click', downloadBatchPDF);
    if (printBtn) printBtn.addEventListener('click', printBatchSheets);

    renderBatchUI();
  }

  function addFiles(fileList) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        addFromDataUrl(evt.target.result, file.name);
      };
      reader.readAsDataURL(file);
    });
  }

  function addFromDataUrl(dataUrl, name = '') {
    const id = nextItemId++;
    const img = new Image();
    img.onload = () => {
      batchState.items.push({
        id,
        name: name || `ছবি ${id}`,
        rawImg: img,
        cutoutCanvas: null,
        detection: null,
        pRect: null,
        sRect: null,
        passportCanvas: null,
        stampCanvas: null,
        passportCount: 4,
        stampCount: 0,
        status: 'pending',
      });
      renderBatchUI();
      processQueue();
    };
    img.src = dataUrl;
  }

  async function processQueue() {
    if (batchState.isProcessingQueue) return;
    batchState.isProcessingQueue = true;

    try {
      while (true) {
        const nextItem = batchState.items.find((it) => it.status === 'pending');
        if (!nextItem) break;

        nextItem.status = 'processing';
        renderBatchList();
        renderBatchStatusGrid();

        try {
          const detections = window.faceCropper ? await window.faceCropper.detectFace(nextItem.rawImg) : [];
          nextItem.detection = detections && detections.length > 0 ? detections[0] : null;

          if (window.backgroundSegmenter) {
            nextItem.cutoutCanvas = await window.backgroundSegmenter.getPersonCutout(
              nextItem.rawImg,
              2,
              nextItem.detection
            );
          } else {
            nextItem.cutoutCanvas = nextItem.rawImg;
          }

          const srcW = nextItem.rawImg.naturalWidth || nextItem.rawImg.width;
          const srcH = nextItem.rawImg.naturalHeight || nextItem.rawImg.height;
          if (window.faceCropper) {
            nextItem.pRect = window.faceCropper.calculateCrop(
              srcW,
              srcH,
              nextItem.detection,
              'passport_bd',
              nextItem.cutoutCanvas
            );
            nextItem.sRect = window.faceCropper.calculateCrop(
              srcW,
              srcH,
              nextItem.detection,
              'stamp',
              nextItem.cutoutCanvas
            );
          }

          renderItemCanvases(nextItem);
          nextItem.status = 'ready';
        } catch (err) {
          console.error('Batch item processing failed:', err);
          nextItem.status = 'error';
        }

        renderBatchList();
        renderBatchStatusGrid();
        rebuildCombinedSheets();
      }
    } finally {
      batchState.isProcessingQueue = false;
    }
  }

  function renderItemCanvases(item) {
    if (!item.cutoutCanvas || !window.faceCropper) return;
    const defaultAdj = {
      zoom: 1.0,
      rotation: 0,
      panX: 0,
      panY: 0,
      brightness: 100,
      contrast: 100,
      sharpness: 100,
      light: 104,
      autoStraighten: true,
      aiEnhance: batchState.aiEnhance,
    };

    let pCanvas = window.faceCropper.renderFinalPhoto(
      item.cutoutCanvas,
      item.pRect,
      defaultAdj,
      'passport_bd',
      batchState.bgColor,
      item.rawImg
    );
    let sCanvas = window.faceCropper.renderFinalPhoto(
      item.cutoutCanvas,
      item.sRect,
      defaultAdj,
      'stamp',
      batchState.bgColor,
      item.rawImg
    );

    if (batchState.aiEnhance && window.imageEnhancer) {
      pCanvas = window.imageEnhancer.enhanceHD(pCanvas, {
        sharpness: 1.0,
        brightnessBoost: 1.04,
        contrastBoost: 1.04,
        skinSmooth: true,
      });
      sCanvas = window.imageEnhancer.enhanceHD(sCanvas, {
        sharpness: 1.0,
        brightnessBoost: 1.04,
        contrastBoost: 1.04,
        skinSmooth: true,
      });
    }

    item.passportCanvas = pCanvas;
    item.stampCanvas = sCanvas;
  }

  function rerenderAllProcessed() {
    batchState.items.forEach((item) => {
      if (item.status === 'ready') {
        renderItemCanvases(item);
      }
    });
    renderBatchStatusGrid();
    rebuildCombinedSheets();
  }

  function getTotalCopies() {
    return batchState.items.reduce(
      (sum, it) => sum + (it.status === 'ready' ? it.passportCount + it.stampCount : 0),
      0
    );
  }

  function renderBatchUI() {
    renderBatchList();
    renderBatchStatusGrid();
    rebuildCombinedSheets();
  }

  function renderBatchList() {
    const listEl = document.getElementById('batch-items-list');
    const summaryEl = document.getElementById('batch-progress-summary');
    const totalBadgeEl = document.getElementById('batch-total-copies-badge');
    const printCountEl = document.getElementById('batch-print-count-text');
    if (!listEl) return;

    const total = batchState.items.length;
    const readyCount = batchState.items.filter((i) => i.status === 'ready').length;
    const pendingCount = batchState.items.filter((i) => i.status === 'pending' || i.status === 'processing').length;
    const totalCopies = getTotalCopies();

    if (summaryEl) {
      if (total === 0) {
        summaryEl.textContent = 'একাধিক ছবি যোগ করুন — অটোমেটিক তৈরি হবে';
      } else if (pendingCount > 0) {
        summaryEl.textContent = `ছবি (${total}) • ${readyCount}টি তৈরি • ${pendingCount}টি চলছে...`;
      } else {
        summaryEl.textContent = `ছবি (${total}) • সবগুলো (${readyCount}টি) তৈরি`;
      }
    }

    if (totalBadgeEl) totalBadgeEl.textContent = `মোট ${totalCopies} কপি`;
    if (printCountEl) printCountEl.textContent = `প্রিন্ট — ${totalCopies}টি কপি`;

    if (total === 0) {
      listEl.innerHTML =
        '<div class="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">এখনো কোনো ছবি যোগ করা হয়নি। উপরে একসাথে ১০+ কাস্টমারের ছবি দিন।</div>';
      return;
    }

    listEl.innerHTML = '';
    batchState.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className =
        'flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl border border-slate-200 bg-white hover:border-brand-300 transition shadow-xs';

      const thumbSrc =
        item.passportCanvas ? item.passportCanvas.toDataURL('image/jpeg', 0.7) : item.rawImg.src;

      const statusBadge =
        item.status === 'ready'
          ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">তৈরি হয়েছে</span>'
          : item.status === 'processing'
          ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 animate-pulse">তৈরি হচ্ছে...</span>'
          : item.status === 'error'
          ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">সমস্যা হয়েছে</span>'
          : '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">অপেক্ষায়</span>';

      row.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="${thumbSrc}" class="w-10 h-12 object-cover rounded-lg border border-slate-200 flex-shrink-0" alt="" />
          <div class="min-w-0">
            <div class="text-xs font-bold text-slate-800 truncate">ছবি ${idx + 1}</div>
            <div class="mt-0.5">${statusBadge}</div>
          </div>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <div class="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-1.5 py-1">
            <span class="text-[10px] font-semibold text-slate-500 px-1">পাসপোর্ট</span>
            <button type="button" data-act="p-dec" class="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold cursor-pointer">-</button>
            <span class="w-5 text-center text-xs font-bold text-slate-900">${item.passportCount}</span>
            <button type="button" data-act="p-inc" class="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold cursor-pointer">+</button>
          </div>
          ${
            item.stampCount > 0
              ? `<div class="flex items-center gap-1 bg-indigo-50 border border-indigo-200 rounded-xl px-1.5 py-1">
                  <span class="text-[10px] font-semibold text-indigo-700 px-1">স্ট্যাম্প</span>
                  <button type="button" data-act="s-dec" class="w-6 h-6 rounded-lg bg-white border border-indigo-200 hover:bg-indigo-100 text-xs font-bold cursor-pointer">-</button>
                  <span class="w-5 text-center text-xs font-bold text-indigo-900">${item.stampCount}</span>
                  <button type="button" data-act="s-inc" class="w-6 h-6 rounded-lg bg-white border border-indigo-200 hover:bg-indigo-100 text-xs font-bold cursor-pointer">+</button>
                </div>`
              : `<button type="button" data-act="s-add" class="px-2.5 py-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/60 hover:bg-indigo-100 text-[11px] font-bold text-indigo-700 cursor-pointer">+ স্ট্যাম্প</button>`
          }
          <button type="button" data-act="remove" class="w-7 h-7 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold cursor-pointer" title="বাদ দিন">×</button>
        </div>
      `;

      row.querySelector('[data-act="p-dec"]').addEventListener('click', () => {
        item.passportCount = Math.max(0, item.passportCount - 1);
        renderBatchList();
        rebuildCombinedSheets();
      });
      row.querySelector('[data-act="p-inc"]').addEventListener('click', () => {
        item.passportCount = Math.min(40, item.passportCount + 1);
        renderBatchList();
        rebuildCombinedSheets();
      });
      const sAdd = row.querySelector('[data-act="s-add"]');
      if (sAdd) {
        sAdd.addEventListener('click', () => {
          item.stampCount = 4;
          renderBatchList();
          rebuildCombinedSheets();
        });
      } else {
        row.querySelector('[data-act="s-dec"]').addEventListener('click', () => {
          item.stampCount = Math.max(0, item.stampCount - 1);
          renderBatchList();
          rebuildCombinedSheets();
        });
        row.querySelector('[data-act="s-inc"]').addEventListener('click', () => {
          item.stampCount = Math.min(40, item.stampCount + 1);
          renderBatchList();
          rebuildCombinedSheets();
        });
      }
      row.querySelector('[data-act="remove"]').addEventListener('click', () => {
        batchState.items = batchState.items.filter((x) => x.id !== item.id);
        renderBatchUI();
      });

      listEl.appendChild(row);
    });
  }

  function renderBatchStatusGrid() {
    const grid = document.getElementById('batch-customer-grid');
    if (!grid) return;
    grid.innerHTML = '';
    batchState.items.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'rounded-xl border border-slate-200 bg-white p-1.5 text-center shadow-xs';
      const src =
        item.passportCanvas ? item.passportCanvas.toDataURL('image/jpeg', 0.75) : item.rawImg.src;
      const badge =
        item.status === 'ready'
          ? '<span class="text-[10px] font-bold text-emerald-600">তৈরি</span>'
          : item.status === 'processing'
          ? '<span class="text-[10px] font-bold text-amber-600">চলছে...</span>'
          : '<span class="text-[10px] font-bold text-slate-400">অপেক্ষায়</span>';
      card.innerHTML = `
        <img src="${src}" class="w-full aspect-[35/45] object-cover rounded-lg bg-slate-100" alt="" />
        <div class="mt-1 flex items-center justify-between px-0.5">
          <span class="text-[10px] font-semibold text-slate-600">#${idx + 1}</span>
          ${badge}
        </div>
      `;
      grid.appendChild(card);
    });
  }

  /**
   * Pack all ready passport (35x45mm) and stamp (20x25mm) items onto A4 (210x297mm) 300 DPI canvases
   */
  function rebuildCombinedSheets() {
    const scale = 300 / 25.4; // 11.8110236 px/mm
    const pageW = Math.round(210 * scale); // 2480
    const pageH = Math.round(297 * scale); // 3508

    const marginXMm = 10;
    const marginYMm = 12;
    const maxXMm = 210 - marginXMm;
    const maxYMm = 297 - marginYMm;
    const gapMm = 5;

    // Build queue of physical tiles sorted: Passports first (uniform 45mm row height), then Stamps (25mm row height)
    const passportTiles = [];
    const stampTiles = [];

    batchState.items.forEach((item) => {
      if (item.status !== 'ready') return;
      for (let i = 0; i < item.passportCount; i++) {
        if (item.passportCanvas) {
          passportTiles.push({ canvas: item.passportCanvas, wMm: 35, hMm: 45 });
        }
      }
      for (let i = 0; i < item.stampCount; i++) {
        if (item.stampCanvas) {
          stampTiles.push({ canvas: item.stampCanvas, wMm: 20, hMm: 25 });
        }
      }
    });

    const allTiles = [...passportTiles, ...stampTiles];
    const pages = [];

    const createBlankPage = () => {
      const c = document.createElement('canvas');
      c.width = pageW;
      c.height = pageH;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, pageW, pageH);
      return { canvas: c, ctx };
    };

    if (allTiles.length === 0) {
      batchState.sheetPages = [createBlankPage().canvas];
      batchState.previewPageIndex = 0;
      drawCurrentPreviewPage();
      return;
    }

    let current = createBlankPage();
    pages.push(current);

    let curX = marginXMm;
    let curY = marginYMm;
    let rowMaxH = 0;

    for (const tile of allTiles) {
      if (curX + tile.wMm > maxXMm + 0.01) {
        curX = marginXMm;
        curY += rowMaxH + gapMm;
        rowMaxH = 0;
      }
      if (curY + tile.hMm > maxYMm + 0.01) {
        current = createBlankPage();
        pages.push(current);
        curX = marginXMm;
        curY = marginYMm;
        rowMaxH = 0;
      }

      const xPx = Math.round(curX * scale);
      const yPx = Math.round(curY * scale);
      const wPx = Math.round(tile.wMm * scale);
      const hPx = Math.round(tile.hMm * scale);

      current.ctx.drawImage(tile.canvas, 0, 0, tile.canvas.width, tile.canvas.height, xPx, yPx, wPx, hPx);

      if (batchState.showCutMarks) {
        current.ctx.strokeStyle = '#cbd5e1';
        current.ctx.lineWidth = 1.5;
        current.ctx.setLineDash([6, 6]);
        current.ctx.strokeRect(xPx, yPx, wPx, hPx);
        current.ctx.setLineDash([]);
      }

      curX += tile.wMm + gapMm;
      if (tile.hMm > rowMaxH) rowMaxH = tile.hMm;
    }

    batchState.sheetPages = pages.map((p) => p.canvas);
    if (batchState.previewPageIndex >= batchState.sheetPages.length) {
      batchState.previewPageIndex = batchState.sheetPages.length - 1;
    }
    drawCurrentPreviewPage();
  }

  function drawCurrentPreviewPage() {
    const previewCanvas = document.getElementById('batch-sheet-preview-canvas');
    const pageLabel = document.getElementById('batch-page-indicator');
    const totalCopies = getTotalCopies();
    const printCountEl = document.getElementById('batch-print-count-text');
    const totalBadgeEl = document.getElementById('batch-total-copies-badge');
    if (printCountEl) printCountEl.textContent = `প্রিন্ট — ${totalCopies}টি কপি`;
    if (totalBadgeEl) totalBadgeEl.textContent = `মোট ${totalCopies} কপি`;

    if (!previewCanvas || !batchState.sheetPages.length) return;
    const src = batchState.sheetPages[batchState.previewPageIndex] || batchState.sheetPages[0];
    previewCanvas.width = 744;
    previewCanvas.height = 1052;
    const ctx = previewCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
    ctx.drawImage(src, 0, 0, previewCanvas.width, previewCanvas.height);

    if (pageLabel) {
      pageLabel.textContent = `পৃষ্ঠা ${batchState.previewPageIndex + 1} / ${batchState.sheetPages.length}`;
    }
  }

  function downloadBatchJPG() {
    const totalCopies = getTotalCopies();
    if (!totalCopies) {
      alert('আগে কমপক্ষে একটি ছবি তৈরি করুন।');
      return;
    }
    batchState.sheetPages.forEach((canvas, idx) => {
      const link = document.createElement('a');
      link.download = `Batch_Passport_A4_Page${idx + 1}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
    window.studioStats?.record('batch', totalCopies);
    window.showStudioToast?.('JPG সেভ হয়েছে', `A4 শিট (${totalCopies} কপি) ডাউনলোড সম্পন্ন।`, 'success');
  }

  function downloadBatchPDF() {
    const totalCopies = getTotalCopies();
    if (!totalCopies) {
      alert('আগে কমপক্ষে একটি ছবি তৈরি করুন।');
      return;
    }
    if (typeof jspdf === 'undefined' || !jspdf.jsPDF) {
      alert('jsPDF লাইব্রেরি লোড হচ্ছে, কয়েক সেকেন্ড পরে চেষ্টা করুন।');
      return;
    }
    const doc = new jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    batchState.sheetPages.forEach((canvas, idx) => {
      if (idx > 0) doc.addPage('a4', 'portrait');
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      doc.addImage(dataUrl, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    });
    doc.save(`Batch_Passport_Sheet_${totalCopies}_copies.pdf`);
    window.studioStats?.record('batch', totalCopies);
    window.showStudioToast?.('PDF তৈরি হয়েছে', `মোট ${totalCopies} কপি সহ PDF ডাউনলোড হয়েছে।`, 'success');
  }

  function printBatchSheets() {
    const totalCopies = getTotalCopies();
    if (!totalCopies) {
      alert('প্রিন্ট করার জন্য আগে কমপক্ষে একটি ছবি যোগ করুন।');
      return;
    }
    const container = document.getElementById('print-sheet-container');
    if (!container) return;
    document.body.classList.remove('printing-compose');
    container.innerHTML = '';
    batchState.sheetPages.forEach((canvas, idx) => {
      const img = document.createElement('img');
      img.src = canvas.toDataURL('image/jpeg', 0.95);
      img.style.width = '100%';
      img.style.display = 'block';
      if (idx < batchState.sheetPages.length - 1) {
        img.style.pageBreakAfter = 'always';
      }
      container.appendChild(img);
    });
    window.studioStats?.record('batch', totalCopies);
    setTimeout(() => window.print(), 180);
  }

  // =========================================================================
  // PART 2: JOINT / COUPLE PHOTO STUDIO (1.6" x 1.5" = 480x450px @ 300 DPI)
  // =========================================================================
  const jointState = {
    p1: { raw: null, cutout: null, detection: null, zoom: 1.0, offsetY: 0, offsetX: 0 },
    p2: { raw: null, cutout: null, detection: null, zoom: 1.0, offsetY: 0, offsetX: 0 },
    bgColor: '#ffffff',
    aiEnhance: true,
    nextSlot: 1,
    finalCanvas: null,
  };

  function initJointStudio() {
    const p1Input = document.getElementById('joint-p1-input');
    const p2Input = document.getElementById('joint-p2-input');
    const enhanceCheck = document.getElementById('joint-enhance-check');
    const customBg = document.getElementById('joint-custom-bg');

    if (!p1Input || !p2Input) return;

    p1Input.addEventListener('change', (e) => {
      if (e.target.files?.[0]) loadJointPerson(1, e.target.files[0]);
    });
    p2Input.addEventListener('change', (e) => {
      if (e.target.files?.[0]) loadJointPerson(2, e.target.files[0]);
    });

    document.querySelectorAll('.joint-bg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        jointState.bgColor = btn.getAttribute('data-color') || '#ffffff';
        document.querySelectorAll('.joint-bg-btn').forEach((b) => {
          b.classList.remove('ring-2', 'ring-brand-500', 'ring-offset-2');
        });
        btn.classList.add('ring-2', 'ring-brand-500', 'ring-offset-2');
        renderJointPhoto();
      });
    });

    if (customBg) {
      customBg.addEventListener('input', (e) => {
        jointState.bgColor = e.target.value;
        renderJointPhoto();
      });
    }
    if (enhanceCheck) {
      enhanceCheck.addEventListener('change', (e) => {
        jointState.aiEnhance = e.target.checked;
        renderJointPhoto();
      });
    }

    const bindSlider = (id, slotKey, prop) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        jointState[slotKey][prop] = parseFloat(e.target.value);
        renderJointPhoto();
      });
    };
    bindSlider('joint-p1-zoom', 'p1', 'zoom');
    bindSlider('joint-p1-y', 'p1', 'offsetY');
    bindSlider('joint-p2-zoom', 'p2', 'zoom');
    bindSlider('joint-p2-y', 'p2', 'offsetY');

    document.getElementById('joint-download-jpg-btn')?.addEventListener('click', () => {
      if (!jointState.finalCanvas) return;
      window.printExportManager?.downloadSingle(jointState.finalCanvas, 'jpg', 'joint_photo_1.6x1.5');
      window.studioStats?.record('joint', 1);
    });
    document.getElementById('joint-download-pdf-btn')?.addEventListener('click', () => exportJointSheet('pdf'));
    document.getElementById('joint-print-btn')?.addEventListener('click', () => exportJointSheet('print'));
    document.getElementById('joint-download-sheet-jpg-btn')?.addEventListener('click', () => exportJointSheet('jpg'));
  }

  function loadJointPerson(slotNum, file) {
    const reader = new FileReader();
    reader.onload = (evt) => loadJointPersonFromDataUrl(slotNum, evt.target.result);
    reader.readAsDataURL(file);
  }

  function loadJointPersonFromDataUrl(slotNum, dataUrl) {
    const slotKey = slotNum === 1 ? 'p1' : 'p2';
    const img = new Image();
    img.onload = async () => {
      jointState[slotKey].raw = img;
      const thumb = document.getElementById(`joint-p${slotNum}-thumb`);
      if (thumb) {
        thumb.src = dataUrl;
        thumb.classList.remove('hidden');
      }
      const status = document.getElementById(`joint-p${slotNum}-status`);
      if (status) status.textContent = 'প্রসেসিং হচ্ছে...';

      try {
        const dets = window.faceCropper ? await window.faceCropper.detectFace(img) : [];
        jointState[slotKey].detection = dets?.[0] || null;
        if (window.backgroundSegmenter) {
          jointState[slotKey].cutout = await window.backgroundSegmenter.getPersonCutout(
            img,
            2,
            jointState[slotKey].detection
          );
        } else {
          jointState[slotKey].cutout = img;
        }
        if (status) status.textContent = 'প্রস্তুত';
      } catch (e) {
        jointState[slotKey].cutout = img;
        if (status) status.textContent = 'প্রস্তুত (র ইমেজ)';
      }

      renderJointPhoto();
    };
    img.src = dataUrl;
  }

  function addFromDataUrl(dataUrl) {
    loadJointPersonFromDataUrl(jointState.nextSlot, dataUrl);
    jointState.nextSlot = jointState.nextSlot === 1 ? 2 : 1;
  }

  function drawPersonIntoHalf(ctx, person, targetX, targetW, targetH) {
    const source = person.cutout || person.raw;
    if (!source) return;

    const srcW = source.naturalWidth || source.width;
    const srcH = source.naturalHeight || source.height;

    let crop = null;
    if (window.faceCropper) {
      crop = window.faceCropper.calculateCrop(srcW, srcH, person.detection, 'passport_bd', person.cutout);
    }
    const sx = crop ? crop.sx : 0;
    const sy = crop ? crop.sy : 0;
    const sw = crop ? crop.sw : srcW;
    const sh = crop ? crop.sh : srcH;

    // Fit nicely inside half-width with slight shoulder overlap allowed cleanly
    const drawH = targetH * person.zoom;
    const drawW = (sw / sh) * drawH;
    const dx = targetX + (targetW - drawW) / 2;
    const dy = targetH - drawH + person.offsetY * 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(targetX, 0, targetW, targetH);
    ctx.clip();
    ctx.drawImage(source, sx, sy, sw, sh, dx, dy, drawW, drawH);
    ctx.restore();
  }

  function renderJointPhoto() {
    const preview = document.getElementById('joint-preview-canvas');
    if (!preview) return;

    // 1.6" x 1.5" @ 300 DPI = 480 x 450 px
    const W = 480;
    const H = 450;
    const work = document.createElement('canvas');
    work.width = W;
    work.height = H;
    const ctx = work.getContext('2d');

    ctx.fillStyle = jointState.bgColor || '#ffffff';
    ctx.fillRect(0, 0, W, H);

    drawPersonIntoHalf(ctx, jointState.p1, 0, W / 2, H);
    drawPersonIntoHalf(ctx, jointState.p2, W / 2, W / 2, H);

    let outCanvas = work;
    if (jointState.aiEnhance && window.imageEnhancer && (jointState.p1.raw || jointState.p2.raw)) {
      outCanvas = window.imageEnhancer.enhanceHD(work, {
        sharpness: 1.0,
        brightnessBoost: 1.04,
        contrastBoost: 1.04,
        skinSmooth: true,
      });
    }

    jointState.finalCanvas = outCanvas;
    preview.width = W;
    preview.height = H;
    preview.getContext('2d').drawImage(outCanvas, 0, 0);
  }

  function exportJointSheet(mode) {
    if (!jointState.finalCanvas || (!jointState.p1.raw && !jointState.p2.raw)) {
      alert('আগে কমপক্ষে দুজনের ছবি দিন।');
      return;
    }
    const copiesSelect = document.getElementById('joint-sheet-copies');
    const count = parseInt(copiesSelect?.value || '6', 10);

    // 1.6" x 1.5" = 40.64mm x 38.1mm
    const tileW = 40.64;
    const tileH = 38.1;
    const scale = 300 / 25.4;
    const sheet = document.createElement('canvas');
    sheet.width = Math.round(210 * scale);
    sheet.height = Math.round(297 * scale);
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheet.width, sheet.height);

    const cols = 4;
    const gap = 8;
    const startX = (210 - (cols * tileW + (cols - 1) * gap)) / 2;
    const startY = 18;

    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const xPx = Math.round((startX + c * (tileW + gap)) * scale);
      const yPx = Math.round((startY + r * (tileH + gap)) * scale);
      const wPx = Math.round(tileW * scale);
      const hPx = Math.round(tileH * scale);
      ctx.drawImage(jointState.finalCanvas, 0, 0, 480, 450, xPx, yPx, wPx, hPx);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(xPx, yPx, wPx, hPx);
      ctx.setLineDash([]);
    }

    window.studioStats?.record('joint', count);

    if (mode === 'jpg') {
      const link = document.createElement('a');
      link.download = `Joint_Photo_A4_${count}_copies.jpg`;
      link.href = sheet.toDataURL('image/jpeg', 0.95);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (mode === 'pdf') {
      if (typeof jspdf === 'undefined' || !jspdf.jsPDF) return;
      const doc = new jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      doc.addImage(sheet.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      doc.save(`Joint_Photo_A4_${count}_copies.pdf`);
    } else if (mode === 'print') {
      const container = document.getElementById('print-sheet-container');
      if (!container) return;
      document.body.classList.remove('printing-compose');
      container.innerHTML = '';
      const img = document.createElement('img');
      img.src = sheet.toDataURL('image/jpeg', 0.95);
      img.style.width = '100%';
      img.style.display = 'block';
      container.appendChild(img);
      setTimeout(() => window.print(), 150);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initBatchStudio();
    initJointStudio();
  });

  window.batchStudio = { addFromDataUrl };
  window.jointStudio = { addFromDataUrl };
})();
