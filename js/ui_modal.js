// Универсальное окно уведомлений (иконка, заголовок, HTML-текст, текст кнопки)
function showGameAlert(icon, title, htmlText, btnText = 'Понятно') {
  const modal = document.getElementById('gameAlertModal');
  if (!modal) return;
  const iconEl = document.getElementById('gameModalIcon');
  const titleEl = document.getElementById('gameModalTitle');
  const textEl = document.getElementById('gameModalText');
  const okBtn = document.getElementById('gameModalOkBtn');
  const cancelBtn = document.getElementById('gameModalCancelBtn');

  iconEl.textContent = icon || '💬';
  titleEl.textContent = title || 'Сообщение';
  titleEl.style.color = '';
  textEl.innerHTML = htmlText.replace(/\n/g, '<br>');

  okBtn.textContent = btnText;
  cancelBtn.classList.add('hidden');

  modal.classList.remove('hidden');

  return new Promise((resolve) => {
    okBtn.onclick = () => {
      modal.classList.add('hidden');
      resolve(true);
    };
  });
}
// Универсальное окно подтверждения (с кнопками "Да" и "Отмена")
// В showGameConfirm (js/ui_modal.js) замените заголовок функции и блок кнопок:
function showGameConfirm(icon, title, htmlText, confirmText = 'Подтвердить', cancelText = 'Отмена') {
  const modal = document.getElementById('gameAlertModal');
  if (!modal) return Promise.resolve(false);

  const iconEl = document.getElementById('gameModalIcon');
  const titleEl = document.getElementById('gameModalTitle');
  const textEl = document.getElementById('gameModalText');
  const okBtn = document.getElementById('gameModalOkBtn');
  const cancelBtn = document.getElementById('gameModalCancelBtn');

  iconEl.textContent = icon || '❓';
  titleEl.textContent = title || 'Подтверждение';
  titleEl.style.color = '';
  textEl.innerHTML = htmlText.replace(/\n/g, '<br>');

  okBtn.textContent = confirmText;
  cancelBtn.textContent = cancelText;
  cancelBtn.classList.remove('hidden');

  modal.classList.remove('hidden');

  return new Promise((resolve) => {
    okBtn.onclick = () => {
      modal.classList.add('hidden');
      resolve(true);
    };
    cancelBtn.onclick = () => {
      modal.classList.add('hidden');
      resolve(false);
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
