const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const { content, images, type = 'post' } = event;

  try {
    // 获取用户信息
    const user = (await db.collection('users').where({ openId: OPENID }).get()).data[0];
    const nickname = user?.nickname || '健身达人';
    const avatarUrl = user?.avatarUrl || '';

    const data = {
      openId: OPENID, nickname, avatarUrl,
      content: content || '', images: images || [],
      type, likeCount: 0, commentCount: 0,
      createdAt: db.serverDate(),
    };

    const res = await db.collection('fitness_posts').add({ data });

    return { code: 0, data: { id: res._id, ...data }, message: '发布成功' };
  } catch (e) {
    return { code: -1, message: e.message };
  }
};
