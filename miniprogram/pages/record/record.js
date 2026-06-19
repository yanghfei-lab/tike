const bodyService = require('../../services/body-service');
const app = getApp();

Page({
  data: { latest: null },

  onShow() { this.loadLatest(); },

  async loadLatest() {
    try {
      const res = await bodyService.list(app.getOpenId(), 1);
      if (res.data?.length) this.setData({ latest: res.data[0] });
    } catch (e) { /* ignore */ }
  },

  goRecord() { wx.navigateTo({ url: '/package-body/scan/scan' }); },
  goHistory() { wx.navigateTo({ url: '/package-body/history/history' }); },
  goCamera() {
    wx.navigateTo({ url: '/package-body/scan/scan' });
  },
});
