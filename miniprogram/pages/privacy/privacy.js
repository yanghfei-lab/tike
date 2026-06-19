const app = getApp();

Page({
  data: { show: false },

  onLoad() {
    this.setData({ show: true });
  },

  agreePrivacy() {
    // 保存同意状态
    wx.setStorageSync('privacyAgreed', true);
    app.globalData.privacyAgreed = true;

    // 通知微信隐私授权系统
    const resolve = app.globalData.privacyResolve;
    if (typeof resolve === 'function') {
      resolve({ buttonId: 'agree-btn', event: 'agree' });
      app.globalData.privacyResolve = null;
    }

    wx.showToast({ title: '已同意', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 500);
  },

  disagree() {
    wx.showModal({
      title: '提示',
      content: '需要同意隐私政策才能使用本小程序',
      showCancel: false,
    });
  },
});
