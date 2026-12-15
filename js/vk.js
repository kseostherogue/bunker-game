let isVKEnvironment = false;
let vkUserId = null;
let vkPlayerName = 'Выживший';

async function initVK() {
  if (typeof vkBridge === 'undefined') {
    isVKEnvironment = false;
    return false;
  }

  try {
    await vkBridge.send('VKWebAppInit');
    isVKEnvironment = true;
  } catch (error) {
    console.log('Локальный режим (VKWebAppInit не прошёл):', error);
    isVKEnvironment = false;
    return false;
  }

  try {
    const userInfo = await vkBridge.send('VKWebAppGetUserInfo');
    if (userInfo && userInfo.first_name) {
      vkUserId = userInfo.id;
      vkPlayerName = userInfo.first_name;
      if (typeof gameState !== 'undefined') {
        gameState.playerName = vkPlayerName;
      }
    }
  } catch (error) {
    console.warn('Не удалось получить профиль ВК, но облачный режим активен:', error);
  }

  return true;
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
