const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const { openId, date } = event;
  const { OPENID } = cloud.getWXContext();
  const uid = openId || OPENID;

  try {
    const res = await db.collection('meal_selections')
      .where({ openId: uid, date })
      .orderBy('selectedAt', 'desc')
      .get();
    return { code: 0, data: res.data };
  } catch (e) {
    return { code: -1, message: e.message };
  }
};
