const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const socialService = {
  /** 健身圈动态流 - 朋友圈式 */
  async feed(page = 1, size = 20, requestOpenId) {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * size,
      take: size,
      include: {
        _count: { select: { comments: true, likes: true } },
      },
    });

    // 标记当前用户是否已点赞
    if (requestOpenId && posts.length > 0) {
      const postIds = posts.map(p => p.id);
      const myLikes = await prisma.like.findMany({
        where: { postId: { in: postIds }, openId: requestOpenId },
        select: { postId: true },
      });
      const likedSet = new Set(myLikes.map(l => l.postId));
      return posts.map(p => ({ ...p, isLiked: likedSet.has(p.id) }));
    }

    return posts;
  },

  /** 发动态/打卡 */
  async create(openId, nickname, avatarUrl, content, images, type = 'post') {
    return prisma.post.create({
      data: { openId, nickname, avatarUrl, content, images: images ? JSON.stringify(images) : null, type },
    });
  },

  /** 打卡 */
  async doCheckin(openId, content) {
    const today = new Date().toISOString().slice(0, 10);
    const existing = await prisma.checkin.findUnique({ where: { openId_date: { openId, date: today } } });
    if (existing) return existing;

    // 同时创建一条打卡动态
    const checkin = await prisma.checkin.create({ data: { openId, date: today, content } });
    await prisma.post.create({
      data: {
        openId,
        nickname: '健身达人',
        content: content || '今日打卡完成！坚持就是胜利 💪',
        type: 'checkin',
      },
    });
    return checkin;
  },

  /** 今日打卡状态 */
  async getTodayCheckin(openId, date) {
    return prisma.checkin.findUnique({ where: { openId_date: { openId, date } } });
  },

  /** 打卡历史 */
  async getCheckinHistory(openId, limit = 30) {
    return prisma.checkin.findMany({
      where: { openId },
      orderBy: { date: 'desc' },
      take: limit,
    });
  },

  /** 动态详情 */
  async getById(id) {
    return prisma.post.findUnique({
      where: { id },
      include: {
        comments: { orderBy: { createdAt: 'asc' }, take: 50 },
        _count: { select: { likes: true } },
      },
    });
  },

  /** 点赞/取消 */
  async toggleLike(postId, openId) {
    const existing = await prisma.like.findUnique({
      where: { postId_openId: { postId, openId } },
    });
    if (existing) {
      await prisma.like.delete({ where: { id: existing.id } });
      await prisma.post.update({ where: { id: postId }, data: { likeCount: { decrement: 1 } } });
      return { liked: false };
    } else {
      await prisma.like.create({ data: { postId, openId } });
      await prisma.post.update({ where: { id: postId }, data: { likeCount: { increment: 1 } } });
      return { liked: true };
    }
  },

  /** 评论 */
  async comment(postId, openId, nickname, content) {
    const comment = await prisma.comment.create({
      data: { postId, openId, nickname, content },
    });
    await prisma.post.update({ where: { id: postId }, data: { commentCount: { increment: 1 } } });
    return comment;
  },

  /** 删除动态 */
  async delete(postId, openId) {
    const post = await prisma.post.findUnique({ where: { id: postId } });
    if (!post || post.openId !== openId) throw new Error('无权限');
    return prisma.post.delete({ where: { id: postId } });
  },
};

module.exports = socialService;
