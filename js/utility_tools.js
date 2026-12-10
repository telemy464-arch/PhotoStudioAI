/**
 * PhotoStudio AI - Studio Utility Tools (js/utility_tools.js)
 * Features:
 * 1. Govt Job / Exam Photo & Signature Resizer + Target KB Compressor (300x300 <=100KB, 300x80 <=60KB, Custom)
 * 2. Multi-Image to A4 PDF Combiner (100% offline via jsPDF)
 */

(function () {
  'use strict';

  // =========================================================================
  // PART 1: IMAGE RESIZE & TARGET KB COMPRESSOR
  // =========================================================================
  const resizerState = {
    rawImg: null,
    origBytes: 0,
    preset: 'job_photo', // 'job_photo' | 'job_sig' | 'passport_digital' | 'custom'
    targetW: 300,
    targetH: 300,
    targetKB: 100,
    fitMode: 'cover', // 'cover' | 'contain'
    outputDataUrl: '',
    outputBytes: 0,
  };

  function initResizer() {
    const fileInput = document.getElementById('util-resize-file-input');
    const wInput = document.getElementById('util-width-input');
    const hInput = document.getElementById('util-height-input');
    const kbInput = document.getElementById('util-kb-input');
    const fitSelect = document.getElementById('util-fit-select');
    const downloadBtn = document.getElementById('util-download-jpg-btn');

    if (!fileInput) return;

    fileInput.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      resizerState.origBytes = f.size;
      const reader = new FileReader();
      reader.onload = (evt) => {
        const img = new Image();
        img.onload = () => {
          resizerState.rawImg = img;
          processResizedImage();
        };
        img.src = evt.target.result;
      };
      reader.readAsDataURL(f);
    });

    document.querySelectorAll('[data-resize-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.getAttribute('data-resize-preset');
        resizerState.preset = p;
        document.querySelectorAll('[data-resize-preset]').forEach((b) => {
          b.classList.remove('bg-brand-600', 'text-white', 'border-brand-600');
          b.classList.add('bg-white', 'text-slate-700', 'border-slate-200');
        });
        btn.classList.remove('bg-white', 'text-slate-700', 'border-slate-200');
        btn.classList.add('bg-brand-600', 'text-white', 'border-brand-600');

        if (p === 'job_photo') {
          resizerState.targetW = 300;
          resizerState.targetH = 300;
          resizerState.targetKB = 100;
          resizerState.fitMode = 'cover';
        } else if (p === 'job_sig') {
          resizerState.targetW = 300;
          resizerState.targetH = 80;
          resizerState.targetKB = 60;
          resizerState.fitMode = 'contain';
        } else if (p === 'passport_digital') {
          resizerState.targetW = 600;
          resizerState.targetH = 750;
          resizerState.targetKB = 200;
          resizerState.fitMode = 'cover';
        }

        if (wInput) wInput.value = resizerState.targetW;
        if (hInput) hInput.value = resizerState.targetH;
        if (kbInput) kbInput.value = resizerState.targetKB;
        if (fitSelect) fitSelect.value = resizerState.fitMode;
        if (resizerState.rawImg) processResizedImage();
      });
    });

    const onParamChange = () => {
      resizerState.targetW = Math.max(20, Math.min(4000, parseInt(wInput?.value || '300', 10)));
      resizerState.targetH = Math.max(20, Math.min(4000, parseInt(hInput?.value || '300', 10)));
      resizerState.targetKB = Math.max(5, Math.min(5000, parseInt(kbInput?.value || '100', 10)));
      resizerState.fitMode = fitSelect?.value || 'cover';
      if (resizerState.rawImg) processResizedImage();
    };

    [wInput, hInput, kbInput, fitSelect].forEach((el) => {
      if (el) el.addEventListener('change', onParamChange);
    });

    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        if (!resizerState.outputDataUrl) {
          alert('আগে একটি ছবি আপলোড করুন।');
          return;
        }
        const link = document.createElement('a');
        link.download = `Resized_${resizerState.targetW}x${resizerState.targetH}_${Math.round(resizerState.outputBytes / 1024)}KB.jpg`;
        link.href = resizerState.outputDataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.studioStats?.record('utility', 1);
      });
    }
  }

  function dataUrlByteSize(dataUrl) {
    const base64 = dataUrl.split(',')[1] || '';
    const pad = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
    return Math.floor((base64.length * 3) / 4) - pad;
  }

  function processResizedImage() {
    if (!resizerState.rawImg) return;
    const W = resizerState.targetW;
    const H = resizerState.targetH;
    const maxBytes = resizerState.targetKB * 1024;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const srcW = resizerState.rawImg.naturalWidth || resizerState.rawImg.width;
    const srcH = resizerState.rawImg.naturalHeight || resizerState.rawImg.height;
    const scale =
      resizerState.fitMode === 'cover'
        ? Math.max(W / srcW, H / srcH)
        : Math.min(W / srcW, H / srcH);
    const dw = srcW * scale;
    const dh = srcH * scale;
    ctx.drawImage(resizerState.rawImg, (W - dw) / 2, (H - dh) / 2, dw, dh);

    // Binary search JPEG quality to meet target KB cleanly while preserving max sharpness
    let lo = 0.1;
    let hi = 0.98;
    let bestUrl = canvas.toDataURL('image/jpeg', 0.92);
    if (dataUrlByteSize(bestUrl) > maxBytes) {
      let chosen = canvas.toDataURL('image/jpeg', lo);
      for (let iter = 0; iter < 10; iter++) {
        const mid = (lo + hi) / 2;
        const candidate = canvas.toDataURL('image/jpeg', mid);
        if (dataUrlByteSize(candidate) <= maxBytes) {
          chosen = candidate;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      bestUrl = chosen;
    }

    resizerState.outputDataUrl = bestUrl;
    resizerState.outputBytes = dataUrlByteSize(bestUrl);

    const previewImg = document.getElementById('util-resize-preview');
    const infoEl = document.getElementById('util-resize-stats');
    if (previewImg) {
      previewImg.src = bestUrl;
      previewImg.classList.remove('hidden');
    }
    if (infoEl) {
      const beforeKB = (resizerState.origBytes / 1024).toFixed(1);
      const afterKB = (resizerState.outputBytes / 1024).toFixed(1);
      infoEl.textContent = `আগে: ${beforeKB} KB  →  এখন: ${afterKB} KB (${W} × ${H} px)`;
    }
  }

  // =========================================================================
  // PART 2: MULTI-IMAGE TO A4 PDF COMBINER
  // =========================================================================
  const pdfState = {
    pages: [], // { id, name, dataUrl, width, height }
  };
  let nextPdfId = 1;

  function initPdfCombiner() {
    const input = document.getElementById('util-pdf-files-input');
    const buildBtn = document.getElementById('util-build-pdf-btn');
    const clearBtn = document.getElementById('util-pdf-clear-btn');
    if (!input || !buildBtn) return;

    input.addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
      files.forEach((f) => {
        const reader = new FileReader();
        reader.onload = (evt) => {
          const img = new Image();
          img.onload = () => {
            pdfState.pages.push({
              id: nextPdfId++,
              name: f.name,
              dataUrl: evt.target.result,
              width: img.naturalWidth || img.width,
              height: img.naturalHeight || img.height,
            });
            renderPdfList();
          };
          img.src = evt.target.result;
        };
        reader.readAsDataURL(f);
      });
      input.value = '';
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        pdfState.pages = [];
        renderPdfList();
      });
    }

    buildBtn.addEventListener('click', () => {
      if (!pdfState.pages.length) {
        alert('আগে কমপক্ষে একটি ছবি যোগ করুন।');
        return;
      }
      if (typeof jspdf === 'undefined' || !jspdf.jsPDF) {
        alert('jsPDF লোড হচ্ছে, একটু পরে আবার চেষ্টা করুন।');
        return;
      }
      const doc = new jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const margin = 10;
      const maxW = 210 - margin * 2;
      const maxH = 297 - margin * 2;

      pdfState.pages.forEach((p, idx) => {
        if (idx > 0) doc.addPage('a4', 'portrait');
        const scale = Math.min(maxW / p.width, maxH / p.height);
        const wMm = p.width * scale;
        const hMm = p.height * scale;
        const xMm = (210 - wMm) / 2;
        const yMm = (297 - hMm) / 2;
        doc.addImage(p.dataUrl, xMm, yMm, wMm, hMm, undefined, 'FAST');
      });

      doc.save(`Combined_Document_${pdfState.pages.length}_pages.pdf`);
      window.studioStats?.record('utility', pdfState.pages.length);
      window.showStudioToast?.('PDF তৈরি হয়েছে', `${pdfState.pages.length} পাতার PDF ডাউনলোড সম্পন্ন।`, 'success');
    });

    renderPdfList();
  }

  function renderPdfList() {
    const list = document.getElementById('util-pdf-list');
    if (!list) return;
    if (!pdfState.pages.length) {
      list.innerHTML =
        '<div class="text-xs text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-2xl">একাধিক ছবি বেছে নিন — সবগুলো মিলে একটি A4 PDF তৈরি হবে।</div>';
      return;
    }
    list.innerHTML = '';
    pdfState.pages.forEach((p, idx) => {
      const item = document.createElement('div');
      item.className = 'flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-200 bg-white';
      item.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0">${idx + 1}</span>
          <img src="${p.dataUrl}" class="w-9 h-9 object-cover rounded-lg border border-slate-200 flex-shrink-0" alt="" />
          <span class="text-xs font-medium text-slate-700 truncate">${p.name}</span>
        </div>
        <div class="flex items-center gap-1">
          <button type="button" data-act="up" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold cursor-pointer">↑</button>
          <button type="button" data-act="down" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold cursor-pointer">↓</button>
          <button type="button" data-act="del" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold cursor-pointer">×</button>
        </div>
      `;
      item.querySelector('[data-act="up"]').addEventListener('click', () => {
        if (idx === 0) return;
        [pdfState.pages[idx - 1], pdfState.pages[idx]] = [pdfState.pages[idx], pdfState.pages[idx - 1]];
        renderPdfList();
      });
      item.querySelector('[data-act="down"]').addEventListener('click', () => {
        if (idx === pdfState.pages.length - 1) return;
        [pdfState.pages[idx + 1], pdfState.pages[idx]] = [pdfState.pages[idx], pdfState.pages[idx + 1]];
        renderPdfList();
      });
      item.querySelector('[data-act="del"]').addEventListener('click', () => {
        pdfState.pages = pdfState.pages.filter((x) => x.id !== p.id);
        renderPdfList();
      });
      list.appendChild(item);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initResizer();
    initPdfCombiner();
  });
})();
