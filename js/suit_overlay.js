/**
 * PhotoStudio AI - 1-Click Studio Suit, Blazer, Shirt & Hijab Wardrobe (js/suit_overlay.js)
 * Tailors formal passport attire directly onto the 300 DPI cutout canvas aligned to detected chin/neck coordinates.
 */

(function () {
  'use strict';

  const SUIT_STYLES = {
    none: { label: 'আসল পোশাক' },
    navy_suit: {
      label: 'নেভি স্যুট ও লাল টাই',
      jacketDark: '#0f172a',
      jacketMid: '#1e3a5f',
      jacketLight: '#284b78',
      lapelColor: '#172e4d',
      shirtColor: '#f8fafc',
      shirtShadow: '#e2e8f0',
      tieMain: '#991b1b',
      tieHighlight: '#dc2626',
      tieDark: '#450a0a',
      hasTie: true,
    },
    black_blazer: {
      label: 'কালো ব্লেজার ও টাই',
      jacketDark: '#09090b',
      jacketMid: '#18181b',
      jacketLight: '#27272a',
      lapelColor: '#121215',
      shirtColor: '#ffffff',
      shirtShadow: '#e4e4e7',
      tieMain: '#1e3a8a',
      tieHighlight: '#2563eb',
      tieDark: '#0f172a',
      hasTie: true,
    },
    charcoal_suit: {
      label: 'গ্রে স্যুট ও টাই',
      jacketDark: '#1f2937',
      jacketMid: '#374151',
      jacketLight: '#4b5563',
      lapelColor: '#2c3542',
      shirtColor: '#f0f9ff',
      shirtShadow: '#dbeafe',
      tieMain: '#0f172a',
      tieHighlight: '#334155',
      tieDark: '#020617',
      hasTie: true,
    },
    white_shirt: {
      label: 'সাদা অফিশিয়াল শার্ট',
      shirtOnly: true,
      shirtColor: '#ffffff',
      shirtMid: '#f1f5f9',
      shirtShadow: '#cbd5e1',
    },
    modest_hijab: {
      label: 'মার্জিত হিজাব / ড্রেস',
      isHijab: true,
      fabricDark: '#0f172a',
      fabricMid: '#1e293b',
      fabricLight: '#334155',
      trimColor: '#475569',
    },
  };

  function computeChinOnCanvas(outW, outH, cropRect, adjustments) {
    if (!cropRect || !cropRect.cropHeight) {
      return { cx: outW * 0.5, chinY: outH * 0.72 };
    }
    const scale = outH / cropRect.cropHeight;
    const zoom = adjustments.zoom || 1.0;
    const srcCenterY = cropRect.cropY + cropRect.cropHeight / 2;
    const relChinY = (cropRect.chinY - srcCenterY) * scale * zoom;
    const cx = outW / 2 + (adjustments.panX || 0);
    const chinY = outH / 2 + (adjustments.panY || 0) + relChinY;
    return { cx, chinY };
  }

  function applyStudioSuit(targetCanvas, cropRect, adjustments, bgColor, suitOptions = {}) {
    const styleKey = suitOptions.style || 'none';
    if (!styleKey || styleKey === 'none' || !SUIT_STYLES[styleKey]) {
      return targetCanvas;
    }

    const style = SUIT_STYLES[styleKey];
    const W = targetCanvas.width;
    const H = targetCanvas.height;

    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    ctx.drawImage(targetCanvas, 0, 0);

    const { cx: baseCx, chinY: baseChinY } = computeChinOnCanvas(W, H, cropRect, adjustments);
    const suitScale = (suitOptions.scale || 1.0) * (W / 413);
    const cx = baseCx + (suitOptions.offsetX || 0) * (W / 413);
    // Collar sits slightly below the chin to reveal natural neck
    const collarTopY = baseChinY + (14 + (suitOptions.offsetY || 0)) * (H / 531);

    // If background is solid, paint over old stray clothing shoulders below collarTopY + 12
    const canMaskOldClothes = bgColor && bgColor !== 'original' && bgColor !== 'transparent';
    if (canMaskOldClothes) {
      ctx.save();
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.moveTo(0, collarTopY + 8 * suitScale);
      ctx.lineTo(cx - 52 * suitScale, collarTopY + 8 * suitScale);
      ctx.quadraticCurveTo(cx, collarTopY + 24 * suitScale, cx + 52 * suitScale, collarTopY + 8 * suitScale);
      ctx.lineTo(W, collarTopY + 8 * suitScale);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, collarTopY);
    ctx.scale(suitScale, suitScale);

    if (style.isHijab) {
      drawHijabOutfit(ctx, style);
    } else if (style.shirtOnly) {
      drawWhiteShirt(ctx, style);
    } else {
      drawTailoredSuit(ctx, style);
    }

    ctx.restore();
    return out;
  }

  function drawTailoredSuit(ctx, s) {
    // Subtle neck shadow above shirt collar
    const neckGrad = ctx.createLinearGradient(0, -6, 0, 26);
    neckGrad.addColorStop(0, 'rgba(0,0,0,0)');
    neckGrad.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = neckGrad;
    ctx.beginPath();
    ctx.ellipse(0, 12, 46, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dress Shirt V-Front
    const shirtGrad = ctx.createLinearGradient(0, 0, 0, 165);
    shirtGrad.addColorStop(0, s.shirtColor);
    shirtGrad.addColorStop(1, s.shirtShadow);
    ctx.fillStyle = shirtGrad;
    ctx.beginPath();
    ctx.moveTo(-58, 0);
    ctx.lineTo(58, 0);
    ctx.lineTo(48, 175);
    ctx.lineTo(-48, 175);
    ctx.closePath();
    ctx.fill();

    // Necktie (under collar flaps)
    if (s.hasTie) {
      const tieGrad = ctx.createLinearGradient(-16, 12, 16, 155);
      tieGrad.addColorStop(0, s.tieHighlight);
      tieGrad.addColorStop(0.45, s.tieMain);
      tieGrad.addColorStop(1, s.tieDark);

      // Tie blade
      ctx.fillStyle = tieGrad;
      ctx.beginPath();
      ctx.moveTo(-8, 28);
      ctx.lineTo(8, 28);
      ctx.lineTo(18, 160);
      ctx.lineTo(0, 178);
      ctx.lineTo(-18, 160);
      ctx.closePath();
      ctx.fill();

      // Subtle tie stripe texture
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      for (let y = 45; y < 165; y += 18) {
        ctx.beginPath();
        ctx.moveTo(-14, y);
        ctx.lineTo(14, y - 10);
        ctx.stroke();
      }

      // Tie knot
      ctx.fillStyle = s.tieDark;
      ctx.beginPath();
      ctx.moveTo(-13, 12);
      ctx.lineTo(13, 12);
      ctx.lineTo(9, 32);
      ctx.lineTo(-9, 32);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = tieGrad;
      ctx.beginPath();
      ctx.moveTo(-11, 13);
      ctx.lineTo(11, 13);
      ctx.lineTo(8, 30);
      ctx.lineTo(-8, 30);
      ctx.closePath();
      ctx.fill();
    }

    // Shirt Left & Right Collar Flaps
    ctx.fillStyle = s.shirtColor;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.4;

    // Left collar
    ctx.beginPath();
    ctx.moveTo(-54, 4);
    ctx.lineTo(-10, 12);
    ctx.lineTo(-18, 38);
    ctx.lineTo(-56, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right collar
    ctx.beginPath();
    ctx.moveTo(54, 4);
    ctx.lineTo(10, 12);
    ctx.lineTo(18, 38);
    ctx.lineTo(56, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main Jacket Shoulders & Torso
    const jacketGrad = ctx.createLinearGradient(-195, 0, 195, 190);
    jacketGrad.addColorStop(0, s.jacketDark);
    jacketGrad.addColorStop(0.35, s.jacketMid);
    jacketGrad.addColorStop(0.5, s.jacketLight);
    jacketGrad.addColorStop(0.65, s.jacketMid);
    jacketGrad.addColorStop(1, s.jacketDark);

    // Left Jacket Side
    ctx.fillStyle = jacketGrad;
    ctx.beginPath();
    ctx.moveTo(-52, 4);
    ctx.quadraticCurveTo(-130, 14, -185, 58);
    ctx.lineTo(-225, 195);
    ctx.lineTo(0, 195);
    ctx.lineTo(0, 152);
    ctx.lineTo(-42, 42);
    ctx.closePath();
    ctx.fill();

    // Right Jacket Side
    ctx.beginPath();
    ctx.moveTo(52, 4);
    ctx.quadraticCurveTo(130, 14, 185, 58);
    ctx.lineTo(225, 195);
    ctx.lineTo(0, 195);
    ctx.lineTo(0, 152);
    ctx.lineTo(42, 42);
    ctx.closePath();
    ctx.fill();

    // Tailored Lapels (with notch)
    ctx.fillStyle = s.lapelColor;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.2;

    // Left Lapel
    ctx.beginPath();
    ctx.moveTo(-52, 4);
    ctx.lineTo(-84, 56);
    ctx.lineTo(-68, 64);
    ctx.lineTo(-86, 86);
    ctx.lineTo(-2, 156);
    ctx.lineTo(-42, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right Lapel
    ctx.beginPath();
    ctx.moveTo(52, 4);
    ctx.lineTo(84, 56);
    ctx.lineTo(68, 64);
    ctx.lineTo(86, 86);
    ctx.lineTo(2, 156);
    ctx.lineTo(42, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle shoulder seam highlights
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-148, 36);
    ctx.lineTo(-162, 195);
    ctx.moveTo(148, 36);
    ctx.lineTo(162, 195);
    ctx.stroke();
  }

  function drawWhiteShirt(ctx, s) {
    const shirtGrad = ctx.createLinearGradient(-180, 0, 180, 180);
    shirtGrad.addColorStop(0, s.shirtMid);
    shirtGrad.addColorStop(0.5, s.shirtColor);
    shirtGrad.addColorStop(1, s.shirtMid);

    ctx.fillStyle = shirtGrad;
    ctx.beginPath();
    ctx.moveTo(-50, 4);
    ctx.quadraticCurveTo(-130, 14, -188, 60);
    ctx.lineTo(-225, 195);
    ctx.lineTo(225, 195);
    ctx.lineTo(188, 60);
    ctx.quadraticCurveTo(130, 14, 50, 4);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();

    // Center placket & buttons
    ctx.strokeStyle = s.shirtShadow;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-9, 26);
    ctx.lineTo(-9, 195);
    ctx.moveTo(9, 26);
    ctx.lineTo(9, 195);
    ctx.stroke();

    for (let y = 52; y < 180; y += 38) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Collar flaps
    ctx.fillStyle = s.shirtColor;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-50, 4);
    ctx.lineTo(-6, 18);
    ctx.lineTo(-22, 42);
    ctx.lineTo(-56, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(50, 4);
    ctx.lineTo(6, 18);
    ctx.lineTo(22, 42);
    ctx.lineTo(56, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawHijabOutfit(ctx, s) {
    const grad = ctx.createLinearGradient(-160, -20, 160, 190);
    grad.addColorStop(0, s.fabricDark);
    grad.addColorStop(0.5, s.fabricMid);
    grad.addColorStop(1, s.fabricDark);

    // Draped Hijab + Modest Shoulders
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-64, -22);
    ctx.quadraticCurveTo(-72, 16, -42, 22);
    ctx.quadraticCurveTo(0, 32, 42, 22);
    ctx.quadraticCurveTo(72, 16, 64, -22);
    ctx.lineTo(92, 6);
    ctx.quadraticCurveTo(155, 25, 220, 195);
    ctx.lineTo(-220, 195);
    ctx.quadraticCurveTo(-155, 25, -92, 6);
    ctx.closePath();
    ctx.fill();

    // Soft draped fold lines
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-64, 14);
    ctx.quadraticCurveTo(0, 62, 64, 14);
    ctx.moveTo(-88, 36);
    ctx.quadraticCurveTo(0, 96, 88, 36);
    ctx.stroke();
  }

  window.studioSuitWardrobe = {
    SUIT_STYLES,
    applyStudioSuit,
  };
})();
