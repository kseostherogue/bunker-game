const SFX_FILES = {
  merge_low:   'sfx/merge_low.mp3',   // Слияние 1-3 ур.
  merge_mid:   'sfx/merge_mid.mp3',   // Слияние 4-7 ур.
  merge_high:  'sfx/merge_high.mp3',  // Слияние 8 ур.
  merge_max:   'sfx/merge_max.mp3',   // Слияние 9 -> 10 ур.
  slide:       'sfx/slide.mp3',       // Падение / сдвиг документов
  combo:       'sfx/combo.mp3',       // Шаг комбо (тон повышается с каждым шагом)
  boom:        'sfx/boom.mp3',        // Взрыв конверта
  envelope:    'sfx/envelope.mp3',    // Открытие конверта
  pickup:      'sfx/pickup.mp3',      // Подбор ящика, котомки, техдоков
  eraser_loop: 'sfx/eraser_loop.mp3', // Фоновое шипение активного выжигателя
  burn_one:    'sfx/burn_one.mp3',    // Выжигание одной клетки
  burn_all:    'sfx/burn_all.mp3',    // Сжигание всей доски
  shuffle:     'sfx/shuffle.mp3',     // Перемешивание доски
  coins:       'sfx/coins.mp3',       // Вылет кредитов
  select:      'sfx/select.mp3',      // Мягкий клик выбора листика
  error:       'sfx/error.mp3'        // Глухой стук ошибки слияния
};

const SoundFX = (() => {
  let ctx = null;
  const buffers = {};
  const loading = {};
  let activeLoopSource = null;
  let activeLoopGain = null;
  let activeLoopName = null;

  let isMuted = localStorage.getItem('bunker_sfx_muted') === '1';

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  async function loadBuffer(name) {
    if (buffers[name]) return buffers[name];
    if (loading[name]) return loading[name];

    const url = SFX_FILES[name];
    const audioCtx = ensureContext();
    if (!url || !audioCtx) return null;

    loading[name] = fetch(url)
      .then(res => {
        if (!res.ok) throw new Error('404');
        return res.arrayBuffer();
      })
      .then(arr => audioCtx.decodeAudioData(arr))
      .then(decoded => {
        buffers[name] = decoded;
        return decoded;
      })
      .catch(() => null);

    return loading[name];
  }
  function preloadAll() {
    Object.keys(SFX_FILES).forEach(name => loadBuffer(name));
  }
  // Проигрывание короткого звука (Web Audio с откатом на стандартный Audio)
  async function play(name, options = {}) {
    if (isMuted) return;
    const url = SFX_FILES[name];
    if (!url) return;
    const {
      volume = 0.75,
      pitch = 1.0,
      pitchJitter = 0
    } = options;
    const audioCtx = ensureContext();
    const buffer = audioCtx ? (buffers[name] || (await loadBuffer(name))) : null;

    if (buffer && audioCtx && !isMuted) {
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;

      const jitterOffset = pitchJitter > 0 ? (Math.random() * 2 - 1) * pitchJitter : 0;
      source.playbackRate.value = Math.max(0.4, Math.min(2.5, pitch + jitterOffset));

      const gainNode = audioCtx.createGain();
      gainNode.gain.value = Math.max(0, Math.min(1.5, volume));

      source.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      source.start(0);
      return;
    }
    // Откат на стандартный HTML5 Audio, если файл ещё грузится или нестандартно закодирован
    if (!isMuted) {
      try {
        const a = new Audio(url);
        a.volume = Math.max(0, Math.min(1.0, volume));
        const jitterOffset = pitchJitter > 0 ? (Math.random() * 2 - 1) * pitchJitter : 0;
        a.playbackRate = Math.max(0.5, Math.min(2.0, pitch + jitterOffset));
        a.play().catch(() => {});
      } catch (e) {}
    }
  }
  // Бесшовный зацикленный звук (для активного выжигателя)
  async function startLoop(name, volume = 0.45) {
    if (isMuted) return;
    const url = SFX_FILES[name];
    if (!url) return;
    if (activeLoopName === name && activeLoopSource) return;
    stopLoop();
    const audioCtx = ensureContext();
    const buffer = audioCtx ? (buffers[name] || (await loadBuffer(name))) : null;
    if (buffer && audioCtx && !isMuted) {
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gainNode = audioCtx.createGain();
      gainNode.gain.value = Math.max(0, Math.min(1.0, volume));
      source.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      source.start(0);
      activeLoopSource = source;
      activeLoopGain = gainNode;
      activeLoopName = name;
      return;
    }
    // Откат на зацикленный HTML5 Audio
    if (!isMuted) {
      try {
        const a = new Audio(url);
        a.loop = true;
        a.volume = Math.max(0, Math.min(1.0, volume));
        a.play().catch(() => {});
        activeLoopSource = a;
        activeLoopName = name;
      } catch (e) {}
    }
  }
  function stopLoop() {
    if (activeLoopSource) {
      try {
        if (typeof activeLoopSource.stop === 'function') {
          activeLoopSource.stop(0);
          activeLoopSource.disconnect();
        } else if (typeof activeLoopSource.pause === 'function') {
          activeLoopSource.pause();
          activeLoopSource.currentTime = 0;
        }
      } catch (e) {}
    }
    activeLoopSource = null;
    activeLoopGain = null;
    activeLoopName = null;
  }


  // Специальный хелпер для слияния документов по уровням
  function playMergeByLevel(sourceLvl) {
    if (sourceLvl >= 9) {
      play('merge_max', { volume: 0.85, pitchJitter: 0.03 });
    } else if (sourceLvl === 8) {
      play('merge_high', { volume: 0.8, pitchJitter: 0.05 });
    } else if (sourceLvl >= 4) {
      play('merge_mid', { volume: 0.72, pitchJitter: 0.07 });
    } else {
      play('merge_low', { volume: 0.65, pitchJitter: 0.08 });
    }
  }

  // Нарастающий по высоте звук комбо (step = 1, 2, 3...)
  function playCombo(step = 1) {
    const pitch = Math.min(1.85, 1.0 + (step - 1) * 0.13);
    play('combo', { volume: 0.75, pitch });
  }

  function setMuted(muted) {
    isMuted = Boolean(muted);
    localStorage.setItem('bunker_sfx_muted', isMuted ? '1' : '0');
    if (isMuted) stopLoop();
    updateMuteButtonUI();
  }

  function toggleMute() {
    setMuted(!isMuted);
    if (!isMuted) {
      play('select', { volume: 0.5 });
    }
  }

  function updateMuteButtonUI() {
    const btn = document.getElementById('toggleSoundBtn');
    if (btn) {
      btn.textContent = isMuted ? '🔇' : '🔊';
      btn.title = isMuted ? 'Включить звук' : 'Выключить звук';
    }
  }

  // Авто-разблокировка аудио при первом касании и остановка петли при сворачивании
  document.addEventListener('pointerdown', () => {
    ensureContext();
    preloadAll();
  }, { once: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    }
  });

  document.addEventListener('DOMContentLoaded', updateMuteButtonUI);

  return {
    play,
    startLoop,
    stopLoop,
    playMergeByLevel,
    playCombo,
    setMuted,
    toggleMute,
    isMuted: () => isMuted
  };
})();
