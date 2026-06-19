const socialService = require('../../services/social-service');
const userService = require('../../services/user-service');
const app = getApp();

Page({
  data: { feed: [], checkedIn: false, checkinDay: 0, userProfile: null },

  onShow() { this.loadFeed(); this.loadCheckin(); this.loadProfile(); },

  async loadProfile() {
    try {
      const res = await userService.getProfile(app.getOpenId());
      if (res.data) this.setData({ userProfile: res.data });
    } catch (e) { /* ignore */ }
  },

  async loadFeed() {
    try {
      const res = await socialService.getFeed(1, app.getOpenId());
      const feed = (res.data || []).map(p => {
        let images = [];
        if (p.images) {
          try { images = typeof p.images === 'string' ? JSON.parse(p.images) : p.images; } catch(e) {}
        }
        return {
          ...p,
          images: images.slice(0, 9),
          imagesStr: images.slice(0, 9),
          createdAt: (p.createdAt || '').slice(0, 16).replace('T', ' '),
          likeCount: p._count?.likes ?? p.likeCount ?? 0,
          commentCount: p._count?.comments ?? p.commentCount ?? 0,
          isLiked: p.isLiked || false,
        };
      });
      this.setData({ feed });
    } catch (e) { console.warn('feed load error:', e); }
  },

  async loadCheckin() {
    try {
      const res = await socialService.getTodayCheckin(app.getOpenId());
      const checkedIn = res.data?.checkedIn;
      const history = await socialService.getCheckinHistory(app.getOpenId());
      this.setData({ checkedIn, checkinDay: (history.data || []).length });
    } catch (e) { /* ignore */ }
  },

  async doCheckin() {
    const profile = this.data.userProfile || {};
    try {
      await socialService.createPost({
        openId: app.getOpenId(),
        nickname: profile.nickname || '健身达人',
        avatarUrl: profile.avatarUrl,
        content: '今日打卡完成！坚持就是胜利 💪',
        type: 'checkin',
      });
      wx.showToast({ title: '打卡成功！' });
      this.setData({ checkedIn: true, checkinDay: this.data.checkinDay + 1 });
      this.loadFeed();
    } catch (e) { wx.showToast({ title: '打卡失败', icon: 'none' }); }
  },

  async toggleLike(e) {
    const id = e.currentTarget.dataset.id;
    try {
      const res = await socialService.toggleLike(id, app.getOpenId());
      const feed = this.data.feed.map(p => p.id === id ? { ...p, isLiked: res.data.liked, likeCount: (p.likeCount || 0) + (res.data.liked ? 1 : -1) } : p);
      this.setData({ feed });
    } catch (e) { /* ignore */ }
  },

  previewImage(e) {
    const { url, imgs } = e.currentTarget.dataset;
    wx.previewImage({ current: url, urls: imgs });
  },

  goComment(e) { wx.showToast({ title: '评论功能开发中', icon: 'none' }); },
  goPost() { wx.navigateTo({ url: '/package-social/post/post' }); },
});
