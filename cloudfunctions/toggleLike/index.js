const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { postId } = event;
  const { OPENID } = cloud.getWXContext();

  try {
    const existing = (await db.collection('likes').where({
      postId, userId: OPENID,
    }).get()).data;

    if (existing.length > 0) {
      // 取消点赞
      await db.collection('likes').doc(existing[0]._id).remove();
      await db.collection('fitness_posts').doc(postId).update({
        data: { likeCount: db.command.inc(-1) },
      });
      return { code: 0, data: { liked: false } };
    } else {
      // 点赞
      await db.collection('likes').add({
        data: { postId, userId: OPENID, createdAt: db.serverDate() },
      });
      await db.collection('fitness_posts').doc(postId).update({
        data: { likeCount: db.command.inc(1) },
      });
      return { code: 0, data: { liked: true } };
    }
  } catch (e) {
    return { code: -1, message: e.message };
  }
};
