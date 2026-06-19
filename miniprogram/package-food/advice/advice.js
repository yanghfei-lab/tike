const foodService = require('../../services/food-service');
const app = getApp();

Page({
  data: {
    cal: '', protein: '', fat: '', carbs: '',
    advice: '', fitnessAdvice: '',
    loading: false,
    mealMode: 'junheng',  // jianzhi / zengji / junheng
    evaluation: null,
    mealPlan: '',
    tips: '',
    todayFilled: false,
    personalFilled: false,
  },

  setMode(e) {
    const mode = e.currentTarget.dataset.mode;
    this.setData({ mealMode: mode, advice: '', evaluation: null });
  },

  onCal(e) { this.setData({ cal: e.detail.value }); },
  onProtein(e) { this.setData({ protein: e.detail.value }); },
  onFat(e) { this.setData({ fat: e.detail.value }); },
  onCarbs(e) { this.setData({ carbs: e.detail.value }); },

  /** 一键填充今日菜谱营养（全部菜品） */
  async fillToday() {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    try {
      const res = await foodService.getDay(today);
      const dt = res.data?.dailyTotal;
      if (dt) {
        this.setData({
          cal: String(Math.round(dt.cal)),
          protein: String(Math.round(dt.protein)),
          fat: String(Math.round(dt.fat)),
          carbs: String(Math.round(dt.carbs)),
          todayFilled: true,
        });
        wx.showToast({ title: '已填充今日全部菜谱数据' });
      } else {
        wx.showToast({ title: '今日无菜谱数据', icon: 'none' });
      }
    } catch (e) { wx.showToast({ title: '获取失败', icon: 'none' }); }
  },

  /** 一键填充个人选餐数据 */
  async fillPersonal() {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    try {
      if (app.globalData.cloudEnv) {
        const r = await wx.cloud.callFunction({
          name: 'getDayMeals',
          data: { openId: app.globalData.openId, date: today },
        });
        if (r.result.code === 0 && r.result.data && r.result.data.length > 0) {
          const selections = r.result.data;
          // 取最新的选餐记录
          const latest = selections[0];
          const total = latest.total;
          if (total) {
            this.setData({
              cal: String(Math.round(total.calories || total.cal || 0)),
              protein: String(Math.round(total.protein || 0)),
              fat: String(Math.round(total.fat || 0)),
              carbs: String(Math.round(total.carbs || 0)),
              personalFilled: true,
            });
            wx.showToast({ title: '已填充个人选餐数据' });
            return;
          }
        }
        wx.showToast({ title: '今日暂无选餐记录', icon: 'none' });
      } else {
        wx.showToast({ title: '云开发未启用', icon: 'none' });
      }
    } catch (e) {
      wx.showToast({ title: '获取选餐数据失败，可手动输入', icon: 'none' });
    }
  },

  async getAdvice() {
    const { cal, protein, fat, carbs, mealMode } = this.data;
    if (!cal) { wx.showToast({ title: '请至少输入热量', icon: 'none' }); return; }

    this.setData({ loading: true, advice: '' });
    try {
      let result;
      const params = {
        totalCal: Number(cal),
        protein: Number(protein) || 0,
        fat: Number(fat) || 0,
        carbs: Number(carbs) || 0,
        mealMode,
        ageGroup: '30-40岁',
      };

      if (app.globalData.cloudEnv) {
        const r = await wx.cloud.callFunction({ name: 'generateAdvice', data: params });
        result = r.result;
      } else {
        const { request } = require('../../utils/request');
        result = await request({ url: '/api/food/advice', method: 'POST', data: params });
      }

      if (result.code === 0 && result.data) {
        const d = result.data;
        this.setData({
          loading: false,
          advice: d.dietAdvice || '暂无建议',
          fitnessAdvice: d.fitnessAdvice || '',
          evaluation: d.evaluation || null,
          mealPlan: d.mealPlan || '',
          tips: d.tips || '',
        });
      } else {
        this.setData({ loading: false });
        wx.showToast({ title: result.message || '获取失败', icon: 'none' });
      }
    } catch (e) {
      this.setData({ loading: false });
      wx.showToast({ title: '获取失败', icon: 'none' });
    }
  },
});
