const bodyService = require('../../services/body-service');
const { BASE_URL } = require('../../utils/request');
const app = getApp();

Page({
  data: {
    height: '',
    weight: '',
    bmi: '',
    bmiLevel: '',
    bmiPercent: 50,
    recordedAt: '',
    note: '',
    latest: null,
  },

  onLoad() {
    const d = new Date();
    this.setData({ recordedAt: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` });
    this.loadLatest();
  },

  onShow() { this.loadLatest(); },

  async loadLatest() {
    try {
      const res = await bodyService.list(app.getOpenId(), 1);
      if (res.data?.length) this.setData({ latest: res.data[0] });
    } catch (e) { /* ignore */ }
  },

  onHeightInput(e) { this.setData({ height: e.detail.value }); this.calcBMI(); },
  onWeightInput(e) { this.setData({ weight: e.detail.value }); this.calcBMI(); },
  onNoteInput(e) { this.setData({ note: e.detail.value }); },
  onDateChange(e) { this.setData({ recordedAt: e.detail.value }); },

  calcBMI() {
    const h = parseFloat(this.data.height);
    const w = parseFloat(this.data.weight);
    if (!h || !w || h < 50 || w < 10) return;
    const bmi = Math.round((w / ((h / 100) * (h / 100))) * 10) / 10;
    let level = '', pct = 50;
    if (bmi < 18.5) { level = '偏瘦'; pct = 15; }
    else if (bmi < 24) { level = '正常'; pct = 35; }
    else if (bmi < 28) { level = '偏胖'; pct = 65; }
    else { level = '肥胖'; pct = 90; }
    this.setData({ bmi: String(bmi), bmiLevel: level, bmiPercent: pct });
  },

  async save() {
    const { height, weight, recordedAt, note, bmi } = this.data;
    if (!height || !weight) { wx.showToast({ title: '请输入身高和体重', icon: 'none' }); return; }

    try {
      await bodyService.upsert(app.getOpenId(), {
        height: parseFloat(height),
        weight: parseFloat(weight),
        bmi: parseFloat(bmi) || 0,
        recordedAt,
        note,
      });
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.loadLatest();
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  /** 拍照OCR识别体脂数据 */
  async goCamera() {
    try {
      const media = await new Promise((resolve, reject) => {
        wx.chooseMedia({ count: 1, mediaType: ['image'], sourceType: ['camera'], success: resolve, fail: reject });
      });

      const filePath = media.tempFiles[0].tempFilePath;
      wx.showLoading({ title: '识别中...' });

      const res = await new Promise((resolve, reject) => {
        wx.uploadFile({
          url: `${BASE_URL}/api/body/ocr-image`,
          filePath,
          name: 'image',
          success: (r) => resolve(JSON.parse(r.data)),
          fail: reject,
        });
      });

      wx.hideLoading();

      if (res.data && res.data.success && res.data.data) {
        const d = res.data.data;
        if (d.weight) this.setData({ weight: String(d.weight) });
        if (d.height) this.setData({ height: String(d.height) });
        if (d.bodyFat) this.setData({ bodyFat: String(d.bodyFat) });
        this.calcBMI();
        wx.showToast({ title: '识别成功，请核对数据', icon: 'success' });
      } else {
        wx.showToast({ title: res.data?.message || '未识别到数据，请手动录入', icon: 'none' });
      }
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '拍照失败，请重试', icon: 'none' });
    }
  },

  goHistory() { wx.navigateTo({ url: '/package-body/history/history' }); },
});
