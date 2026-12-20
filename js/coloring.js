// База чертежей (совпадает с ID в магазине)
const DRAWINGS_DB = {
  pic_c0001: {
    title: 'Есть!',
    icon: '🚜',
    src: 'img/colorings/c0001.png'
  }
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
  if (!paintCanvas || !lineCanvas) return;

  const pCtx = paintCanvas.getContext('2d', { willReadFrequently: true });
  const lCtx = lineCanvas.getContext('2d', { willReadFrequently: true });

  // Генерация палитры
  const paletteEl = document.getElementById('coloringPalette');
  if (paletteEl) {
    paletteEl.innerHTML = '';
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
  }

  // Переключение инструментов
  const brushBtn = document.getElementById('toolBrushBtn');
  const fillBtn = document.getElementById('toolFillBtn');

  if (brushBtn && fillBtn) {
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
  }

  const clearBtn = document.getElementById('clearCanvasBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => clearPaintLayer(pCtx));
  }

  // --- ЗУМ И ПЕРЕМЕЩЕНИЕ ДВУМЯ ПАЛЬЦАМИ ---
  const wrapper = paintCanvas.parentElement;
  let zoomScale = 1, panX = 0, panY = 0;
  let initialPinchDist = 0, initialZoom = 1;
  let lastPinchCenter = null;
  let isPinching = false;
  let drawTimer = null;

  function applyCanvasTransform() {
    if (wrapper) {
      wrapper.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
    }
  }

  const resetZoomBtn = document.getElementById('resetCanvasZoomBtn');
  if (resetZoomBtn) {
    resetZoomBtn.addEventListener('click', () => {
      zoomScale = 1; panX = 0; panY = 0;
      applyCanvasTransform();
    });
  }

  const backBtn = document.getElementById('backToPicsBtn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      zoomScale = 1; panX = 0; panY = 0;
      applyCanvasTransform();
      document.getElementById('coloringEditorView').classList.add('hidden');
      document.getElementById('coloringGalleryView').classList.remove('hidden');
      renderUnlockedGallery();
    });
  }
// В initColoringModule() (рядом с backBtn):
    const backToWorkBtn = document.getElementById('backToWorkFromGalleryBtn');
  if (backToWorkBtn) {
    backToWorkBtn.addEventListener('click', () => {
      const workColoring = document.getElementById('workColoringView');
      if (workColoring) workColoring.classList.add('hidden');
      document.getElementById('workMenuView').classList.remove('hidden');
    });
  }

  const workNavBtn = document.querySelector('.nav-btn[data-target="tabWork"]');
  if (workNavBtn) {
    workNavBtn.addEventListener('click', () => {
      zoomScale = 1;
      panX = 0;
      panY = 0;
      applyCanvasTransform();

      const menuView = document.getElementById('workMenuView');
      const mergeView = document.getElementById('workMergeView');
      const workColoring = document.getElementById('workColoringView');
      const galleryView = document.getElementById('coloringGalleryView');
      const editorView = document.getElementById('coloringEditorView');

      if (menuView) menuView.classList.remove('hidden');
      if (mergeView) mergeView.classList.add('hidden');
      if (workColoring) workColoring.classList.add('hidden');
      if (galleryView) galleryView.classList.remove('hidden');
      if (editorView) editorView.classList.add('hidden');
    });
  }

  const openGalleryBtn = document.getElementById('openColoringGameBtn');
  if (openGalleryBtn) {
    openGalleryBtn.addEventListener('click', () => {
      const menuView = document.getElementById('workMenuView');
      const workColoring = document.getElementById('workColoringView');
      const galleryView = document.getElementById('coloringGalleryView');
      const editorView = document.getElementById('coloringEditorView');

      if (menuView) menuView.classList.add('hidden');
      if (workColoring) workColoring.classList.remove('hidden');
      if (galleryView) galleryView.classList.remove('hidden');
      if (editorView) editorView.classList.add('hidden');
      renderUnlockedGallery();
    });
  }


  // Зум колесиком на ПК
  if (wrapper) {
    wrapper.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.2 : 0.2;
      zoomScale = Math.min(Math.max(1, zoomScale + delta), 4);
      applyCanvasTransform();
    }, { passive: false });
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
    const { x, y } = getCoords(e);
    if (currentTool === 'fill') {
      floodFill(pCtx, lCtx, x, y, activeColor);
    } else {
      isDrawing = true;
      pCtx.beginPath();
      pCtx.moveTo(x, y);
      pCtx.lineCap = 'round';
      pCtx.lineJoin = 'round';
      pCtx.lineWidth = 24; //толщина кисти
      pCtx.strokeStyle = activeColor;
    }
  }

  function moveAction(e) {
    if (!isDrawing || currentTool !== 'brush') return;
    const { x, y } = getCoords(e);
    pCtx.lineTo(x, y);
    pCtx.stroke();
  }

  function endAction() {
    isDrawing = false;
  }

  // Управление мышью (ПК)
  paintCanvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    startAction(e);
  });
  paintCanvas.addEventListener('mousemove', (e) => {
    if (isDrawing) {
      e.preventDefault();
      moveAction(e);
    }
  });
  window.addEventListener('mouseup', endAction);

  // Управление пальцами (Смартфон + защита от случайных мазков при зуме)
  paintCanvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (e.touches.length >= 2) {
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
      drawTimer = setTimeout(() => {
        if (!isPinching) startAction(e);
      }, 45);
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
    if (e.touches.length < 2) lastPinchCenter = null;
    if (e.touches.length === 0) isPinching = false;
    endAction();
  });

  const finishBtn = document.getElementById('finishColoringBtn');
  if (finishBtn) {
    finishBtn.addEventListener('click', () => evaluateArtwork(pCtx));
  }

  renderUnlockedGallery();
}

// В renderUnlockedGallery():
function renderUnlockedGallery() {
  const galleryView = document.getElementById('coloringGalleryView');
  if (!galleryView) return;

  let grid = document.getElementById('unlockedPicsGrid');
  if (!grid) {
    grid = document.createElement('div');
    grid.id = 'unlockedPicsGrid';
    grid.className = 'cards-grid';
    galleryView.appendChild(grid);
  }
  grid.innerHTML = '';

  if (!Array.isArray(gameState.unlockedPictures) || gameState.unlockedPictures.length === 0) {
    gameState.unlockedPictures = ['pic_c0001'];
  }

  gameState.unlockedPictures.forEach(picId => {
    const pic = DRAWINGS_DB[picId];
    if (!pic) return;

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `
      <div class="shop-item-icon">${pic.icon}</div>
      <div class="shop-item-title">${pic.title}</div>
      <button type="button" class="btn-buy">Раскрасить</button>
    `;
    card.querySelector('button').addEventListener('click', () => openDrawingEditor(picId));
    grid.appendChild(card);
  });
}




function openDrawingEditor(picId) {
  const pic = DRAWINGS_DB[picId];
  if (!pic) return;

  const paintCanvas = document.getElementById('paintCanvas');
  const lineCanvas = document.getElementById('lineCanvas');
  const pCtx = paintCanvas.getContext('2d');
  const lCtx = lineCanvas.getContext('2d');

  clearPaintLayer(pCtx);
  lCtx.clearRect(0, 0, 600, 600);

  const img = new Image();
  img.onload = () => {
    lCtx.drawImage(img, 0, 0, 600, 600);
  };
  img.onerror = () => {
    alert('Не удалось загрузить картинку: ' + pic.src);
  };
  img.src = pic.src;

  document.getElementById('coloringGalleryView').classList.add('hidden');
  document.getElementById('coloringEditorView').classList.remove('hidden');
}


function clearPaintLayer(ctx) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 600, 600);
}

function floodFill(pCtx, lCtx, startX, startY, fillHex) {
  const w = 600, h = 600;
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
  const data = pCtx.getImageData(0, 0, 600, 600).data;
  const totalPixels = 600 * 600;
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

  if (typeof showGameAlert === 'function') {
    showGameAlert(
      '🎨',
      'Работа оценена!',
      `• Заполнено: <b>${coveragePercent}%</b>\n• Гармония: ${harmonyText}\n• Награда: <b>+${earnedCredits} 💰</b> и <b>+${earnedXp} 🎖 опыта</b>`
    );
  }

  const backBtnEl = document.getElementById('backToPicsBtn');
  if (backBtnEl) backBtnEl.click();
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
