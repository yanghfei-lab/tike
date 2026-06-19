const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();

  try {
    // 默认执行登录（兼容前端 call('login', {}) 和 call('login', { action: 'login' })）
    const action = event.action || 'login';

    if (action === 'login') {
      let user = (await db.collection('users').where({ openId: OPENID }).get()).data[0];
      if (!user) {
        user = {
          openId: OPENID, nickname: '健身达人', avatarUrl: '',
          phone: '', signature: '坚持就是胜利',
          createdAt: db.serverDate(), updatedAt: db.serverDate(),
        };
        await db.collection('users').add({ data: user });
      }
      return { code: 0, data: { user, openId: OPENID } };
    }

    if (action === 'getProfile') {
      const u = (await db.collection('users').where({ openId: OPENID }).get()).data[0];
      return { code: 0, data: u || null };
    }

    if (action === 'updateProfile') {
      await db.collection('users').where({ openId: OPENID }).update({
        data: { ...event.data, updatedAt: db.serverDate() },
      });
      return { code: 0, message: 'ok' };
    }

    if (action === 'getMembers') {
      const list = (await db.collection('users').orderBy('createdAt', 'desc').limit(200).get()).data;
      return { code: 0, data: list };
    }

    return { code: -1, message: '未知操作' };
  } catch (e) {
    return { code: -1, message: e.message };
  }
};
