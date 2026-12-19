// Универсальное окно уведомлений (иконка, заголовок, HTML-текст, текст кнопки)
function showGameAlert(icon, title, htmlText, btnText = 'Понятно') {
  const modal = document.getElementById('gameAlertModal');
  if (!modal) return;
  const iconEl = document.getElementById('gameModalIcon');
  const titleEl = document.getElementById('gameModalTitle');
  const textEl = document.getElementById('gameModalText');
  const okBtn = document.getElementById('gameModalOkBtn');
  const cancelBtn = document.getElementById('gameModalCancelBtn');

  if (icon) {
    iconEl.textContent = icon;
    iconEl.style.display = '';
  } else {
    iconEl.textContent = '';
    iconEl.style.display = 'none';
  }

  if (title) {
    titleEl.textContent = title;
    titleEl.style.display = '';
  } else {
    titleEl.textContent = '';
    titleEl.style.display = 'none';
  }

  titleEl.style.color = '';
  textEl.innerHTML = htmlText.includes('<') ? htmlText : htmlText.replace(/\n/g, '<br>');

  okBtn.textContent = btnText;
  cancelBtn.classList.add('hidden');

  modal.classList.remove('hidden');

  return new Promise((resolve) => {
    const finish = () => {
      modal.classList.add('hidden');
      modal.onclick = null;
      resolve(true);
    };
    okBtn.onclick = finish;
    modal.onclick = (e) => {
      if (e.target === modal) finish();
    };
  });
}

function showGameConfirm(icon, title, htmlText, confirmText = 'Подтвердить', cancelText = 'Отмена') {
  const modal = document.getElementById('gameAlertModal');
  if (!modal) return Promise.resolve(false);

  const iconEl = document.getElementById('gameModalIcon');
  const titleEl = document.getElementById('gameModalTitle');
  const textEl = document.getElementById('gameModalText');
  const okBtn = document.getElementById('gameModalOkBtn');
  const cancelBtn = document.getElementById('gameModalCancelBtn');

  if (icon) {
    iconEl.textContent = icon;
    iconEl.style.display = '';
  } else {
    iconEl.textContent = '';
    iconEl.style.display = 'none';
  }

  if (title) {
    titleEl.textContent = title;
    titleEl.style.display = '';
  } else {
    titleEl.textContent = '';
    titleEl.style.display = 'none';
  }

  titleEl.style.color = '';
  textEl.innerHTML = htmlText.includes('<') ? htmlText : htmlText.replace(/\n/g, '<br>');

  okBtn.textContent = confirmText;
  cancelBtn.textContent = cancelText;
  cancelBtn.classList.remove('hidden');

  modal.classList.remove('hidden');

  return new Promise((resolve) => {
    const finish = (res) => {
      modal.classList.add('hidden');
      modal.onclick = null;
      resolve(res);
    };
    okBtn.onclick = () => finish(true);
    cancelBtn.onclick = () => finish(false);
    modal.onclick = (e) => {
      if (e.target === modal) finish(false);
    };
  });
}


// Перехватываем стандартный window.alert, чтобы все старые сообщения сразу стали красивыми
window.alert = function(message) {
  const msgStr = String(message || '');
  let icon = '📢';
  let title = 'Внимание';

  // Автоматически подбираем тематическую иконку и заголовок по смыслу текста
  if (msgStr.includes('уров') || msgStr.includes('Уров')) {
    icon = '🎖';
    title = 'Новый уровень!';
  } else if (msgStr.includes('Ящик')) {
    icon = '📦';
    title = 'Ящик снабжения';
  } else if (msgStr.includes('документация') || msgStr.includes('Документация')) {
    icon = '📕';
    title = 'Архив расшифрован';
  } else if (msgStr.includes('собрано') || msgStr.includes('Навык')) {
    icon = '✨';
    title = 'Успех!';
  } else if (msgStr.includes('Недостаточно') || msgStr.includes('переполнен') || msgStr.includes('Нельзя')) {
    icon = '⚠️';
    title = 'Ограничение';
  }
  showGameAlert(icon, title, msgStr);
};
document.addEventListener('DOMContentLoaded', () => {
  const buildModal = document.getElementById('buildModal');
  if (buildModal) {
    buildModal.addEventListener('click', (e) => {
      if (e.target === buildModal) buildModal.classList.add('hidden');
    });
  }
});
