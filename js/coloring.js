// База чертежей (совпадает с ID в магазине)
const DRAWINGS_DB = {
  pic_house: {
    title: 'Бункер-домик',
    icon: '🏠',
    drawLines: (ctx) => {
      ctx.strokeStyle = '#15161a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(240, 60, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeRect(75, 140, 150, 120);
      ctx.beginPath(); ctx.moveTo(60, 140); ctx.lineTo(150, 70); ctx.lineTo(240, 140); ctx.closePath(); ctx.stroke();
      ctx.strokeRect(130, 190, 40, 70);
      ctx.strokeRect(90, 165, 28, 28);
      ctx.strokeRect(182, 165, 28, 28);
    }
  },
  pic_cat: {
    title: 'Кот-сталкер',
    icon: '🐱',
    drawLines: (ctx) => {
      ctx.strokeStyle = '#15161a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(150, 160, 75, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(90, 110); ctx.lineTo(80, 50); ctx.lineTo(130, 88); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(210, 110); ctx.lineTo(220, 50); ctx.lineTo(170, 88); ctx.stroke();
      ctx.beginPath(); ctx.arc(125, 145, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(175, 145, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(142, 175); ctx.lineTo(158, 175); ctx.lineTo(150, 187); ctx.closePath(); ctx.stroke();
    }
  },
  pic_rocket: {
    title: 'Ракета "Заря"',
    icon: '🚀',
    drawLines: (ctx) => {
      ctx.strokeStyle = '#15161a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(150, 40);
      ctx.quadraticCurveTo(205, 120, 185, 220);
      ctx.lineTo(115, 220);
      ctx.quadraticCurveTo(95, 120, 150, 40);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(150, 130, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(115, 180); ctx.lineTo(75, 240); ctx.lineTo(115, 220); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(185, 180); ctx.lineTo(225, 240); ctx.lineTo(185, 220); ctx.stroke();
    }
  },
    pic_c0001: {
    title: 'Есть!',
    icon: '🖼',
    drawLines: (ctx) => {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, 300, 300);
        ctx.drawImage(img, 0, 0, 300, 300);
      };
      img.onerror = () => {
        alert('Не удалось загрузить картинку по пути: ' + img.src);
      };
      img.src = 'img/colorings/c0001.png';
    }
  },
};

const PALETTE_COLORS = [
  '#FF595E', '#FF924C', '#FFCA3A', '#8AC926',
  '#1982C4', '#6A4C93', '#FF85A1', '#4ECDC4', '#8D5B4C'
];

let currentTool = 'brush';
let activeColor = PALETTE_COLORS[0];
let isDrawing = false;

document.addEventListener('DOMContentLoaded', () => {
  initColoringModule();
});

function initColoringModule() {
  const paintCanvas = document.getElementById('paintCanvas');
  const lineCanvas = document.getElementById('lineCanvas');
  const pCtx = paintCanvas.getContext('2d', { willReadFrequently: true });
  const lCtx = lineCanvas.getContext('2d', { willReadFrequently: true });

  const paletteEl = document.getElementById('coloringPalette');
  PALETTE_COLORS.forEach((hex, idx) => {
    const dot = document.createElement('div');
    dot.className = 'color-dot' + (idx === 0 ? ' active' : '');
    dot.style.backgroundColor = hex;
    dot.addEventListener('click', () => {
      document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      activeColor = hex;
    });
    paletteEl.appendChild(dot);
  });

  const brushBtn = document.getElementById('toolBrushBtn');
  const fillBtn = document.getElementById('toolFillBtn');

  brushBtn.addEventListener('click', () => {
    currentTool = 'brush';
    brushBtn.classList.add('active');
    fillBtn.classList.remove('active');
  });

  fillBtn.addEventListener('click', () => {
    currentTool = 'fill';
    fillBtn.classList.add('active');
    brushBtn.classList.remove('active');
  });

  document.getElementById('clearCanvasBtn').addEventListener('click', () => {
    clearPaintLayer(pCtx);
  });
  // --- ЗУМ И ПЕРЕМЕЩЕНИЕ ДВУМЯ ПАЛЬЦАМИ ---
  const viewport = document.getElementById('canvasViewport');
  const wrapper = document.getElementById('canvasWrapper');
  let zoomScale = 1, panX = 0, panY = 0;
  let initialPinchDist = 0, initialZoom = 1;
  let lastPinchCenter = null;

  function applyCanvasTransform() {
    wrapper.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
  }

  document.getElementById('resetCanvasZoomBtn').addEventListener('click', () => {
    zoomScale = 1; panX = 0; panY = 0;
    applyCanvasTransform();
  });

  // Сбрасываем зум при возврате в галерею
  document.getElementById('backToPicsBtn').addEventListener('click', () => {
    zoomScale = 1; panX = 0; panY = 0;
    applyCanvasTransform();
  });

  // Зум колесиком на ПК
  viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.2 : 0.2;
    zoomScale = Math.min(Math.max(1, zoomScale + delta), 4);
    applyCanvasTransform();
  }, { passive: false });

  document.getElementById('backToPicsBtn').addEventListener('click', () => {
    document.getElementById('coloringEditorView').classList.add('hidden');
    document.getElementById('coloringGalleryView').classList.remove('hidden');
    renderUnlockedGallery();
  });

  const coloringTabBtn = document.querySelector('[data-target="tabColoring"]');
  if (coloringTabBtn) {
    coloringTabBtn.addEventListener('click', renderUnlockedGallery);
  }

  function getCoords(e) {
    const rect = paintCanvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.floor((clientX - rect.left) * (paintCanvas.width / rect.width)),
      y: Math.floor((clientY - rect.top) * (paintCanvas.height / rect.height))
    };
  }

  function startAction(e) {
    e.preventDefault();
    const { x, y } = getCoords(e);
    if (currentTool === 'fill') {
      floodFill(pCtx, lCtx, x, y, activeColor);
    } else {
      isDrawing = true;
      pCtx.beginPath();
      pCtx.moveTo(x, y);
      pCtx.lineCap = 'round';
      pCtx.lineJoin = 'round';
      pCtx.lineWidth = 14;
      pCtx.strokeStyle = activeColor;
    }
  }

  function moveAction(e) {
    if (!isDrawing || currentTool !== 'brush') return;
    e.preventDefault();
    const { x, y } = getCoords(e);
    pCtx.lineTo(x, y);
    pCtx.stroke();
  }

  function endAction() {
    isDrawing = false;
  }

  paintCanvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      isDrawing = false;
      initialPinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialZoom = zoomScale;
      lastPinchCenter = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2
      };
    } else if (e.touches.length === 1) {
      startAction(e);
    }
  }, { passive: false });

  paintCanvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      zoomScale = Math.min(Math.max(1, initialZoom * (dist / initialPinchDist)), 4);

      const center = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2
      };
      if (lastPinchCenter) {
        panX += center.x - lastPinchCenter.x;
        panY += center.y - lastPinchCenter.y;
      }
      lastPinchCenter = center;
      applyCanvasTransform();
    } else if (e.touches.length === 1) {
      moveAction(e);
    }
  }, { passive: false });

  window.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) lastPinchCenter = null;
    endAction();
  });

  window.addEventListener('mouseup', endAction);

  let isPinching = false;
  let drawTimer = null;

  paintCanvas.addEventListener('touchstart', (e) => {
    e.preventDefault();

    if (e.touches.length >= 2) {
      // Отменяем запланированное рисование, так как это жест двумя пальцами
      clearTimeout(drawTimer);
      isDrawing = false;
      isPinching = true;

      initialPinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialZoom = zoomScale;
      lastPinchCenter = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2
      };
    } else if (e.touches.length === 1 && !isPinching) {
      // Ждем 40 мс: если второй палец не опустится, начинаем рисовать/заливать
      drawTimer = setTimeout(() => {
        if (!isPinching) {
          startAction(e);
        }
      }, 40);
    }
  }, { passive: false });

  paintCanvas.addEventListener('touchmove', (e) => {
    e.preventDefault();

    if (e.touches.length >= 2) {
      clearTimeout(drawTimer);
      isDrawing = false;
      isPinching = true;

      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      zoomScale = Math.min(Math.max(1, initialZoom * (dist / initialPinchDist)), 4);

      const center = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2
      };
      if (lastPinchCenter) {
        panX += center.x - lastPinchCenter.x;
        panY += center.y - lastPinchCenter.y;
      }
      lastPinchCenter = center;
      applyCanvasTransform();
    } else if (e.touches.length === 1 && !isPinching && isDrawing) {
      moveAction(e);
    }
  }, { passive: false });

  window.addEventListener('touchend', (e) => {
    clearTimeout(drawTimer);
    if (e.touches.length < 2) {
      lastPinchCenter = null;
    }
    // Сбрасываем режим зума только когда оба пальца полностью убраны с экрана
    if (e.touches.length === 0) {
      isPinching = false;
    }
    endAction();
  });


  document.getElementById('finishColoringBtn').addEventListener('click', () => {
    evaluateArtwork(pCtx);
  });

  renderUnlockedGallery();
}
function renderUnlockedGallery() {
  const grid = document.getElementById('unlockedPicsGrid');
  if (!grid) return;
  grid.innerHTML = '';

  gameState.unlockedPictures.forEach(picId => {
    const pic = DRAWINGS_DB[picId];
    if (!pic) return;

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div class="shop-item-icon">${pic.icon}</div>
      <div class="shop-item-title">${pic.title}</div>
      <button class="btn-buy">Раскрасить</button>
    `;
    card.querySelector('button').addEventListener('click', () => openDrawingEditor(picId));
    grid.appendChild(card);
  });
}

function openDrawingEditor(picId) {
  const pic = DRAWINGS_DB[picId];
  const paintCanvas = document.getElementById('paintCanvas');
  const lineCanvas = document.getElementById('lineCanvas');
  const pCtx = paintCanvas.getContext('2d');
  const lCtx = lineCanvas.getContext('2d');

  clearPaintLayer(pCtx);
  lCtx.clearRect(0, 0, lineCanvas.width, lineCanvas.height);
  pic.drawLines(lCtx);

  document.getElementById('coloringGalleryView').classList.add('hidden');
  document.getElementById('coloringEditorView').classList.remove('hidden');
}

function clearPaintLayer(ctx) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 300, 300);
}

function floodFill(pCtx, lCtx, startX, startY, fillHex) {
  const w = 300, h = 300;
  const paintImg = pCtx.getImageData(0, 0, w, h);
  const lineImg = lCtx.getImageData(0, 0, w, h);
  const pData = paintImg.data;
  const lData = lineImg.data;

  const startIdx = (startY * w + startX) * 4;
  if (lData[startIdx + 3] > 128) return;

  const targetR = pData[startIdx];
  const targetG = pData[startIdx + 1];
  const targetB = pData[startIdx + 2];

  const fillR = parseInt(fillHex.slice(1, 3), 16);
  const fillG = parseInt(fillHex.slice(3, 5), 16);
  const fillB = parseInt(fillHex.slice(5, 7), 16);

  if (targetR === fillR && targetG === fillG && targetB === fillB) return;

  const stack = [[startX, startY]];
  const visited = new Uint8Array(w * h);

  while (stack.length > 0) {
    const [x, y] = stack.pop();
    if (x < 0 || x >= w || y < 0 || y >= h) continue;

    const pos = y * w + x;
    if (visited[pos]) continue;
    visited[pos] = 1;

    const idx = pos * 4;
    if (lData[idx + 3] > 100) continue;

    if (
      Math.abs(pData[idx] - targetR) < 20 &&
      Math.abs(pData[idx + 1] - targetG) < 20 &&
      Math.abs(pData[idx + 2] - targetB) < 20
    ) {
      pData[idx] = fillR;
      pData[idx + 1] = fillG;
      pData[idx + 2] = fillB;
      pData[idx + 3] = 255;

      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  }
  pCtx.putImageData(paintImg, 0, 0);
}

function evaluateArtwork(pCtx) {
  const data = pCtx.getImageData(0, 0, 300, 300).data;
  const totalPixels = 300 * 300;
  let coloredPixels = 0;
  const usedHues = new Set();

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (r < 245 || g < 245 || b < 245) {
      coloredPixels++;
      const hue = rgbToHue(r, g, b);
      usedHues.add(Math.round(hue / 15) * 15);
    }
  }

  const coveragePercent = Math.min(100, Math.round((coloredPixels / totalPixels) * 100));

  if (coveragePercent < 5) {
    alert('Холст почти пустой! Раскрасьте рисунок перед сдачей.');
    return;
  }

  const huesArray = Array.from(usedHues);
  let harmonyMultiplier = 1.0;
  let harmonyText = 'Базовая палитра';

  if (huesArray.length >= 2 && huesArray.length <= 4) {
    const diff = Math.abs(huesArray[0] - huesArray[1]);
    if ((diff >= 150 && diff <= 210) || (diff >= 25 && diff <= 60)) {
      harmonyMultiplier = 1.5;
      harmonyText = 'Отличное сочетание цветов! (x1.5)';
    } else {
      harmonyMultiplier = 1.25;
      harmonyText = 'Хороший подбор оттенков (x1.25)';
    }
  } else if (huesArray.length > 4) {
    harmonyMultiplier = 1.1;
    harmonyText = 'Пестрая палитра (x1.1)';
  }

  const charismaBonus = 1 + (gameState.skills.charisma - 1) * 0.1;
  const intBonus = 1 + (gameState.skills.intelligence - 1) * 0.1;

  const earnedCredits = Math.round(coveragePercent * 1.2 * harmonyMultiplier * charismaBonus);
  const earnedXp = Math.round(coveragePercent * 0.8 * harmonyMultiplier * intBonus);

  addResource('credits', earnedCredits);
  addXp(earnedXp);

  alert(
    `Работа оценена!\n` +
    `• Заполнено: ${coveragePercent}%\n` +
    `• Гармония: ${harmonyText}\n` +
    `• Награда: +${earnedCredits} 💰 и +${earnedXp} 🎖 опыта`
  );

  document.getElementById('backToPicsBtn').click();
}

function rgbToHue(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max === min) return 0;
  let h;
  const d = max - min;
  switch (max) {
    case r: h = (g - b) / d + (g < b ? 6 : 0); break;
    case g: h = (b - r) / d + 2; break;
    case b: h = (r - g) / d + 4; break;
  }
  return Math.round(h * 60);
}
