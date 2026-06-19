const socialService = require('../../services/social-service');
const userService = require('../../services/user-service');
const app = getApp();

Page({
  data: { content: '', images: [], profile: null },

  onLoad() { this.loadProfile(); },

  async loadProfile() {
    try {
      const res = await userService.getProfile(app.getOpenId());
      if (res.data) this.setData({ profile: res.data });
    } catch (e) { /* ignore */ }
  },

  onContentInput(e) { this.setData({ content: e.detail.value }); },

  chooseImage() {
    const remain = 9 - this.data.images.length;
    wx.chooseImage({
      count: remain,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ images: [...this.data.images, ...res.tempFilePaths] });
      },
    });
  },

  removeImage(e) {
    const idx = e.currentTarget.dataset.idx;
    const images = [...this.data.images];
    images.splice(idx, 1);
    this.setData({ images });
  },

  async publish() {
    const { content, images, profile } = this.data;
    if (!content && !images.length) { wx.showToast({ title: '请输入内容', icon: 'none' }); return; }

    wx.showLoading({ title: '发布中...' });
    try {
      const imageUrls = images.map((_, i) => `https://picsum.photos/400/300?random=${Date.now() + i}`);
      await socialService.createPost({
        openId: app.getOpenId(),
        nickname: (profile || {}).nickname || '健身达人',
        avatarUrl: (profile || {}).avatarUrl,
        content,
        images: imageUrls,
      });
      wx.hideLoading();
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '发布失败', icon: 'none' });
    }
  },
});
