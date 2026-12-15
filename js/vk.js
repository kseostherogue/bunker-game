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

function getSaveTimestamp(rawJson) {
  if (!rawJson) return 0;
  try {
    const data = JSON.parse(rawJson);
    return Number(data.lastSaveTime) || 0;
  } catch (e) {
    return 0;
  }
}

async function saveToCloudOrLocal(key, jsonString) {
  localStorage.setItem(key, jsonString);
  if (isVKEnvironment) {
    if (!isSaveLoaded) return;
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
  const localValue = localStorage.getItem(key);

  if (isVKEnvironment) {
    // Ошибку чтения не глотаем: loadGame() оставит isSaveLoaded = false и заблокирует перезапись облака
    const response = await vkBridge.send('VKWebAppStorageGet', { keys: [key] });
    const cloudValue =
      response.keys && response.keys.length > 0 && response.keys[0].value !== ''
        ? response.keys[0].value
        : null;

    if (cloudValue && localValue) {
      if (getSaveTimestamp(localValue) > getSaveTimestamp(cloudValue)) {
        return localValue;
      }
      localStorage.setItem(key, cloudValue);
      return cloudValue;
    }

    if (cloudValue) {
      localStorage.setItem(key, cloudValue);
      return cloudValue;
    }

    return localValue;
  }

  return localValue;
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
