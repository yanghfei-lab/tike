const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const { page = 1, pageSize = 20 } = event;
  const { OPENID } = cloud.getWXContext();

  try {
    const count = (await db.collection('fitness_posts').count()).total;
    const posts = (await db.collection('fitness_posts')
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * pageSize).limit(pageSize)
      .get()).data;

    // 查用户是否点赞
    const postIds = posts.map(p => p._id);
    const likes = postIds.length
      ? (await db.collection('likes').where({
          postId: _.in(postIds), userId: OPENID,
        }).get()).data
      : [];

    const likedSet = new Set(likes.map(l => l.postId));

    const feed = posts.map(p => ({
      ...p, isLiked: likedSet.has(p._id),
    }));

    return { code: 0, data: { list: feed, total: count } };
  } catch (e) {
    return { code: -1, message: e.message };
  }
};
