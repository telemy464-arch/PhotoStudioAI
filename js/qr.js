/**
 * PhotoStudio AI - Offline QR Code Generator & Mobile Wi-Fi Upload Bridge (js/qr.js)
 * Pure ISO/IEC 18004 Byte-Mode QR Code Encoder (Versions 1-8, ECC Level M)
 * Works 100% offline with zero external CDN dependencies.
 */

(function () {
  'use strict';

  // GF(256) with primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(data.length + ecCount);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version tables for ECC Level M (1..8):
  // [size, totalDataBytes, ecBytesPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, alignCenters]
  const VERSION_M = {
    1: { size: 21, dataBytes: 16, ecPerBlock: 10, g1B: 1, g1D: 16, g2B: 0, g2D: 0, align: [] },
    2: { size: 25, dataBytes: 28, ecPerBlock: 16, g1B: 1, g1D: 28, g2B: 0, g2D: 0, align: [6, 18] },
    3: { size: 29, dataBytes: 44, ecPerBlock: 26, g1B: 1, g1D: 44, g2B: 0, g2D: 0, align: [6, 22] },
    4: { size: 33, dataBytes: 64, ecPerBlock: 18, g1B: 2, g1D: 32, g2B: 0, g2D: 0, align: [6, 26] },
    5: { size: 37, dataBytes: 86, ecPerBlock: 24, g1B: 2, g1D: 43, g2B: 0, g2D: 0, align: [6, 30] },
    6: { size: 41, dataBytes: 108, ecPerBlock: 16, g1B: 4, g1D: 27, g2B: 0, g2D: 0, align: [6, 34] },
    7: { size: 45, dataBytes: 124, ecPerBlock: 18, g1B: 4, g1D: 31, g2B: 0, g2D: 0, align: [6, 22, 38] },
    8: { size: 49, dataBytes: 154, ecPerBlock: 22, g1B: 2, g1D: 38, g2B: 2, g2D: 39, align: [6, 24, 42] },
  };

  function encodeQRMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    let version = 0;
    for (let v = 1; v <= 8; v++) {
      // 4 bits mode + 8 bits length + payload + 4 bits terminator <= dataBytes * 8
      if (bytes.length + 2 <= VERSION_M[v].dataBytes) {
        version = v;
        break;
      }
    }
    if (!version) throw new Error('Text too long for QR v1-8');
    const spec = VERSION_M[version];

    // Bit buffer
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = spec.dataBytes * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCodewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let val = 0;
      for (let b = 0; b < 8; b++) val = (val << 1) | bits[i + b];
      dataCodewords.push(val);
    }
    let padIdx = 0;
    while (dataCodewords.length < spec.dataBytes) {
      dataCodewords.push(padIdx % 2 === 0 ? 0xec : 0x11);
      padIdx++;
    }

    // Split into blocks and generate RS ECC
    const blocksData = [];
    const blocksEc = [];
    let offset = 0;
    for (let i = 0; i < spec.g1B; i++) {
      const slice = Uint8Array.from(dataCodewords.slice(offset, offset + spec.g1D));
      offset += spec.g1D;
      blocksData.push(slice);
      blocksEc.push(rsEncode(slice, spec.ecPerBlock));
    }
    for (let i = 0; i < spec.g2B; i++) {
      const slice = Uint8Array.from(dataCodewords.slice(offset, offset + spec.g2D));
      offset += spec.g2D;
      blocksData.push(slice);
      blocksEc.push(rsEncode(slice, spec.ecPerBlock));
    }

    // Interleave data + ECC codewords
    const finalBytes = [];
    const maxDataLen = Math.max(spec.g1D, spec.g2D);
    for (let i = 0; i < maxDataLen; i++) {
      for (const bd of blocksData) {
        if (i < bd.length) finalBytes.push(bd[i]);
      }
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (const be of blocksEc) {
        if (i < be.length) finalBytes.push(be[i]);
      }
    }

    const n = spec.size;
    const matrix = Array.from({ length: n }, () => new Int8Array(n)); // 0=empty, 1=white, 2=black
    const reserved = Array.from({ length: n }, () => new Uint8Array(n));

    const setMod = (r, c, black, isRes = true) => {
      if (r < 0 || r >= n || c < 0 || c >= n) return;
      matrix[r][c] = black ? 2 : 1;
      if (isRes) reserved[r][c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
          const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const isBlack =
            inBox &&
            (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setMod(rr, cc, isBlack, true);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Alignment patterns
    const centers = spec.align;
    for (const cr of centers) {
      for (const cc of centers) {
        if (
          (cr <= 8 && cc <= 8) ||
          (cr <= 8 && cc >= n - 9) ||
          (cr >= n - 9 && cc <= 8)
        ) {
          continue;
        }
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            const isBlack =
              Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
            setMod(cr + r, cc + c, isBlack, true);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      if (!reserved[6][i]) setMod(6, i, i % 2 === 0, true);
      if (!reserved[i][6]) setMod(i, 6, i % 2 === 0, true);
    }

    // Dark module + reserve format info areas
    setMod(4 * version + 9, 8, true, true);
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        if (!reserved[8][i]) reserved[8][i] = 1;
        if (!reserved[i][8]) reserved[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i++) {
      if (!reserved[8][n - 1 - i]) reserved[8][n - 1 - i] = 1;
      if (!reserved[n - 1 - i][8]) reserved[n - 1 - i][8] = 1;
    }

    // Version info for v >= 7
    if (version >= 7) {
      // BCH(18,6) version info
      let d = version << 12;
      const g = 0x1f25;
      for (let i = 5; i >= 0; i--) {
        if ((d >>> (i + 12)) & 1) d ^= g << i;
      }
      const vBits = (version << 12) | d;
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) === 1;
        const r = Math.floor(i / 3);
        const c = n - 11 + (i % 3);
        setMod(r, c, bit, true);
        setMod(c, r, bit, true);
      }
    }

    // Place data bits in zig-zag
    const dataBits = [];
    for (const byte of finalBytes) {
      for (let b = 7; b >= 0; b--) dataBits.push((byte >>> b) & 1);
    }
    let bitIdx = 0;
    let upward = true;
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < n; step++) {
        const r = upward ? n - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!reserved[r][c]) {
            const bit = bitIdx < dataBits.length ? dataBits[bitIdx++] : 0;
            matrix[r][c] = bit ? 2 : 1;
          }
        }
      }
      upward = !upward;
    }

    // Evaluate 8 mask patterns and pick lowest penalty
    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
    ];

    function applyFormat(grid, maskId) {
      // ECC M = 00
      const data5 = (0b00 << 3) | maskId;
      let rem = data5 << 10;
      const gp = 0x537;
      for (let i = 4; i >= 0; i--) {
        if ((rem >>> (i + 10)) & 1) rem ^= gp << i;
      }
      const fmt = ((data5 << 10) | rem) ^ 0x5412;
      for (let i = 0; i < 6; i++) {
        const b = ((fmt >>> i) & 1) === 1;
        grid[8][i] = b ? 2 : 1;
        grid[n - 1 - i][8] = b ? 2 : 1;
      }
      grid[8][7] = ((fmt >>> 6) & 1) ? 2 : 1;
      grid[8][8] = ((fmt >>> 7) & 1) ? 2 : 1;
      grid[7][8] = ((fmt >>> 8) & 1) ? 2 : 1;
      grid[n - 7][8] = ((fmt >>> 6) & 1) ? 2 : 1;
      for (let i = 9; i < 15; i++) {
        const b = ((fmt >>> i) & 1) ? 2 : 1;
        grid[14 - i][8] = b;
        grid[8][n - 15 + i] = b;
      }
    }

    function calcPenalty(grid) {
      let score = 0;
      // Run length horizontal & vertical
      for (let r = 0; r < n; r++) {
        let run = 1;
        let runV = 1;
        for (let c = 1; c < n; c++) {
          if (grid[r][c] === grid[r][c - 1]) run++;
          else {
            if (run >= 5) score += run - 2;
            run = 1;
          }
          if (grid[c][r] === grid[c - 1][r]) runV++;
          else {
            if (runV >= 5) score += runV - 2;
            runV = 1;
          }
        }
        if (run >= 5) score += run - 2;
        if (runV >= 5) score += runV - 2;
      }
      // 2x2 blocks
      for (let r = 0; r < n - 1; r++) {
        for (let c = 0; c < n - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
            score += 3;
          }
        }
      }
      return score;
    }

    let bestMask = 0;
    let bestScore = Infinity;
    let bestGrid = null;

    for (let m = 0; m < 8; m++) {
      const g = matrix.map((row) => Int8Array.from(row));
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!reserved[r][c] && maskFn[m](r, c)) {
            g[r][c] = g[r][c] === 2 ? 1 : 2;
          }
        }
      }
      applyFormat(g, m);
      const p = calcPenalty(g);
      if (p < bestScore) {
        bestScore = p;
        bestMask = m;
        bestGrid = g;
      }
    }

    return bestGrid.map((row) => Array.from(row, (v) => v === 2));
  }

  function renderQRToCanvas(canvas, text, pxSize = 220) {
    if (!canvas) return;
    const grid = encodeQRMatrix(text);
    const n = grid.length;
    const quiet = 3;
    const total = n + quiet * 2;
    const cell = Math.max(4, Math.floor(pxSize / total));
    const dim = total * cell;
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
      }
    }
  }

  // -------------------------------------------------------------
  // QR Mobile Upload Bridge Controller
  // -------------------------------------------------------------
  const qrState = {
    sessionId: null,
    uploadUrl: '',
    target: 'batch', // 'batch' | 'single' | 'joint' | 'nid' | 'docscan'
    pollTimer: null,
    receivedCount: 0,
  };

  function bindQRUI() {
    const modal = document.getElementById('qr-upload-modal');
    if (!modal) return;

    const closeBtn = document.getElementById('close-qr-modal-btn');
    const closeFooterBtn = document.getElementById('qr-modal-done-btn');
    const refreshBtn = document.getElementById('qr-refresh-session-btn');
    const copyLinkBtn = document.getElementById('qr-copy-url-btn');
    const targetSelect = document.getElementById('qr-target-select');

    const closeModal = () => {
      modal.classList.add('hidden');
      stopPolling();
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (closeFooterBtn) closeFooterBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => startSession(true));
    }

    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', async () => {
        if (!qrState.uploadUrl) return;
        try {
          await navigator.clipboard.writeText(qrState.uploadUrl);
          if (window.showStudioToast) {
            window.showStudioToast('লিংক কপি হয়েছে', qrState.uploadUrl, 'success');
          }
        } catch (e) {}
      });
    }

    if (targetSelect) {
      targetSelect.addEventListener('change', (e) => {
        qrState.target = e.target.value;
      });
    }

    document.querySelectorAll('[data-open-qr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tgt = btn.getAttribute('data-open-qr') || 'batch';
        openModal(tgt);
      });
    });
  }

  async function startSession(forceNew = false) {
    const canvas = document.getElementById('qr-code-canvas');
    const urlText = document.getElementById('qr-url-display');
    const statusText = document.getElementById('qr-session-status');
    try {
      const res = await fetch('/api/qr-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: forceNew ? '' : qrState.sessionId || '' }),
      });
      const data = await res.json();
      qrState.sessionId = data.session_id;
      qrState.uploadUrl = data.upload_url;

      if (urlText) urlText.textContent = data.upload_url;
      if (canvas) renderQRToCanvas(canvas, data.upload_url, 220);
      if (statusText) {
        statusText.textContent = `অপেক্ষায় আছে... একই Wi-Fi (${data.local_ip}) থেকে স্ক্যান করুন`;
      }
      startPolling();
    } catch (e) {
      if (statusText) {
        statusText.textContent = 'লোকাল সার্ভার চালু নেই (python server.py চালু থাকলে QR কাজ করবে)।';
      }
    }
  }

  function startPolling() {
    stopPolling();
    if (!qrState.sessionId) return;
    qrState.pollTimer = setInterval(pollOnce, 1600);
  }

  function stopPolling() {
    if (qrState.pollTimer) {
      clearInterval(qrState.pollTimer);
      qrState.pollTimer = null;
    }
  }

  async function pollOnce() {
    if (!qrState.sessionId) return;
    try {
      const res = await fetch(`/api/qr-poll/${encodeURIComponent(qrState.sessionId)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (!data.active) return;
      if (data.images && data.images.length > 0) {
        qrState.receivedCount = data.total_received;
        const countEl = document.getElementById('qr-received-count');
        const thumbsEl = document.getElementById('qr-received-thumbs');
        if (countEl) countEl.textContent = String(qrState.receivedCount);

        for (const item of data.images) {
          if (thumbsEl) {
            const img = document.createElement('img');
            img.src = item.data_url;
            img.alt = item.name;
            img.className = 'w-12 h-12 rounded-lg object-cover border border-emerald-400 shadow-sm';
            thumbsEl.appendChild(img);
          }
          dispatchIncomingPhoto(item);
        }

        if (window.showStudioToast) {
          window.showStudioToast(
            'ফোন থেকে ছবি এসেছে!',
            `${data.images.length}টি ছবি সরাসরি স্টুডিওতে যুক্ত হয়েছে।`,
            'success'
          );
        }
      }
    } catch (e) {}
  }

  function dispatchIncomingPhoto(item) {
    const t = qrState.target;
    if (t === 'batch' && window.batchStudio) {
      window.batchStudio.addFromDataUrl(item.data_url, item.name);
      window.studioNav?.go('batch');
    } else if (t === 'joint' && window.jointStudio) {
      window.jointStudio.addFromDataUrl(item.data_url, item.name);
      window.studioNav?.go('joint');
    } else if (t === 'nid' && window.docTools) {
      window.docTools.addNidFromDataUrl(item.data_url);
      window.studioNav?.go('nid');
    } else if (t === 'docscan' && window.docTools) {
      window.docTools.loadDocFromDataUrl(item.data_url);
      window.studioNav?.go('docscan');
    } else if (window.loadSinglePhotoFromDataUrl) {
      window.loadSinglePhotoFromDataUrl(item.data_url);
    }
  }

  function openModal(target = 'batch') {
    const modal = document.getElementById('qr-upload-modal');
    const targetSelect = document.getElementById('qr-target-select');
    qrState.target = target || 'batch';
    if (targetSelect) targetSelect.value = qrState.target;
    if (modal) modal.classList.remove('hidden');
    startSession(false);
  }

  document.addEventListener('DOMContentLoaded', bindQRUI);

  window.qrStudio = {
    openModal,
    renderQRToCanvas,
    encodeQRMatrix,
  };
})();
