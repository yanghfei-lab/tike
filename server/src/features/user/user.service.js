const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const userService = {
  /** 自动登录/注册 */
  async autoLogin(openId, wxUserInfo) {
    let user = await prisma.user.findUnique({ where: { openId } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          openId,
          nickname: wxUserInfo?.nickName || '健身达人',
          avatarUrl: wxUserInfo?.avatarUrl || null,
        },
      });
    } else {
      // 更新微信最新资料
      if (wxUserInfo?.avatarUrl || wxUserInfo?.nickName) {
        user = await prisma.user.update({
          where: { openId },
          data: {
            nickname: wxUserInfo.nickName || user.nickname,
            avatarUrl: wxUserInfo.avatarUrl || user.avatarUrl,
          },
        });
      }
    }
    return user;
  },

  /** 获取用户资料 */
  async getProfile(openId) {
    const user = await prisma.user.findUnique({ where: { openId } });
    if (!user) return null;
    return user;
  },

  /** 更新用户资料 */
  async updateProfile(openId, data) {
    return prisma.user.update({
      where: { openId },
      data: {
        nickname: data.nickname,
        avatarUrl: data.avatarUrl,
        phone: data.phone,
        signature: data.signature,
      },
    });
  },

  /** 获取所有用户（健身圈成员） */
  async listUsers() {
    return prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  },
};

module.exports = userService;
