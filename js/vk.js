let isVKEnvironment = false;
let vkUserId = null;
let vkPlayerName = 'Выживший';

async function initVK() {
  if (typeof vkBridge === 'undefined') {
    return false;
  }

  try {
    await vkBridge.send('VKWebAppInit');
    isVKEnvironment = true;

    const userInfo = await vkBridge.send('VKWebAppGetUserInfo');
    if (userInfo && userInfo.first_name) {
      vkUserId = userInfo.id;
      vkPlayerName = userInfo.first_name;
      if (typeof gameState !== 'undefined') {
        gameState.playerName = vkPlayerName;
      }
    }
    return true;
  } catch (error) {
    console.log('Локальный режим:', error);
    isVKEnvironment = false;
    return false;
  }
}


async function saveToCloudOrLocal(key, jsonString) {
  localStorage.setItem(key, jsonString);
  if (isVKEnvironment) {
    try {
      await vkBridge.send('VKWebAppStorageSet', {
        key: key,
        value: jsonString
      });
    } catch (e) {
      console.error('Ошибка записи в VK Storage:', e);
    }
  }
}

async function loadFromCloudOrLocal(key) {
  if (isVKEnvironment) {
    try {
      const response = await vkBridge.send('VKWebAppStorageGet', { keys: [key] });
      if (response.keys && response.keys.length > 0 && response.keys[0].value !== '') {
        // Обновляем локальный кэш свежими данными из облака
        localStorage.setItem(key, response.keys[0].value);
        return response.keys[0].value;
      }
    } catch (e) {
      console.error('Ошибка чтения из VK Storage:', e);
    }
  }
  return localStorage.getItem(key);
}


async function showRewardedAd() {
  if (!isVKEnvironment) {
    return true;
  }

  try {
    const result = await vkBridge.send('VKWebAppShowNativeAds', {
      ad_format: 'reward'
    });
    return Boolean(result && result.result);
  } catch (e) {
    console.warn('Реклама сейчас недоступна:', e);
    alert('Рекламный блок временно недоступен. Попробуйте через пару минут.');
    return false;
  }
}
