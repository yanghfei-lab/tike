const foodService = require('../../services/food-service');

Page({
  data: {
    date: '',
    dayData: {},
    mealGroups: [],
    loading: true,
  },

  onLoad(options) {
    const date = options.date || this.getToday();
    this.setData({ date });
    this.loadDay(date);
  },

  getToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  async loadDay(date) {
    try {
      const res = await foodService.getDay(date);
      const data = res.data;
      if (!data) {
        wx.showToast({ title: '该日期暂无菜谱', icon: 'none' });
        this.setData({ loading: false });
        return;
      }
      this.setData({
        dayData: data,
        mealGroups: this.groupByMeal(data),
        loading: false,
      });
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' });
      this.setData({ loading: false });
    }
  },

  groupByMeal(day) {
    const groups = [];
    if (!day || !day.items) {
      console.warn('groupByMeal: no data for', day?.date || 'unknown');
      return groups;
    }
    const items = day.items;

    const breakfastItems = items.filter(i => i.category === 'breakfast' || i.category === 'drink');
    const lunchItems = items.filter(i => i.category === 'lunch' || i.category === 'staple' || i.category === 'soup' || i.category === 'fruit');
    const dinnerItems = items.filter(i => i.category === 'dinner');

    if (breakfastItems.length) {
      groups.push({
        label: '早餐', icon: '🌅',
        items: breakfastItems,
        totalCal: Math.round(breakfastItems.reduce((s, i) => s + (i.nutrition?.calories || 0), 0)),
      });
    }
    if (lunchItems.length) {
      groups.push({
        label: '午餐', icon: '🌞',
        items: lunchItems,
        totalCal: Math.round(lunchItems.reduce((s, i) => s + (i.nutrition?.calories || 0), 0)),
      });
    }
    if (dinnerItems.length) {
      groups.push({
        label: '晚餐', icon: '🌙',
        items: dinnerItems,
        totalCal: Math.round(dinnerItems.reduce((s, i) => s + (i.nutrition?.calories || 0), 0)),
      });
    }

    return groups;
  },

  goMealSelect() {
    wx.navigateTo({ url: `/package-food/meal-select/meal-select?date=${this.data.date}` });
  },

  /** 前一天 */
  prevDay() { this.shiftDay(-1); },
  /** 后一天 */
  nextDay() { this.shiftDay(1); },
  /** 日期选择器 */
  onDateChange(e) { this.setData({ date: e.detail.value }); this.loadDay(e.detail.value); },

  shiftDay(delta) {
    const d = new Date(this.data.date);
    d.setDate(d.getDate() + delta);
    const newDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.setData({ date: newDate });
    this.loadDay(newDate);
  },
});
