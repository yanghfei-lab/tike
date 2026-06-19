const foodService = require('../../services/food-service');
const app = getApp();

Page({
  data: {
    date: '',
    mealType: '',        // breakfast / lunch
    category: '',        // optional: specific category
    allDishes: [],
    selectedIds: [],
    calculating: false,
    result: null,
    proteinPct: 0,
    fatPct: 0,
    carbsPct: 0,
    categoryLabel: {
      breakfast: '早点',
      lunch: '午餐',
      staple: '主食',
      fruit: '水果',
      soup: '汤',
      drink: '饮品',
    },
  },

  onLoad(options) {
    this.setData({
      date: options.date || '',
      mealType: options.mealType || '',
      category: options.cat || '',
      recommended: options.recommended || '', // AI推荐传过来的逗号分隔ID
    });
    this.loadDishes();
  },

  async loadDishes() {
    try {
      const res = await foodService.getDay(this.data.date);
      const allItems = res.data?.items || [];

      // 按餐别过滤
      let dishes = allItems;
      if (this.data.mealType === 'breakfast') {
        dishes = allItems.filter(i => ['breakfast', 'staple', 'fruit', 'soup', 'drink'].includes(i.category));
      } else if (this.data.mealType === 'lunch') {
        dishes = allItems.filter(i => ['lunch', 'staple', 'fruit', 'soup', 'drink'].includes(i.category));
      } else if (this.data.category) {
        dishes = allItems.filter(i => i.category === this.data.category);
      }

      // 如果从AI推荐跳转过来，自动勾选推荐菜品
      let selectedIds = [];
      if (this.data.recommended) {
        const recIds = this.data.recommended.split(',');
        for (const dish of dishes) {
          if (recIds.includes(dish._id) || recIds.includes(dish.id)) {
            selectedIds.push(dish._id || dish.id);
          }
        }
      }

      this.setData({ allDishes: dishes, selectedIds });
    } catch (e) {
      wx.showToast({ title: '加载菜品失败', icon: 'none' });
    }
  },

  toggleDish(e) {
    const id = e.currentTarget.dataset.id;
    let ids = [...this.data.selectedIds];
    const idx = ids.indexOf(id);
    if (idx > -1) {
      ids.splice(idx, 1);
    } else {
      ids.push(id);
    }
    this.setData({ selectedIds: ids, result: null });
  },

  async doCalculate() {
    if (this.data.selectedIds.length === 0) return;

    this.setData({ calculating: true });

    try {
      const openId = app.globalData.openId;
      const { date, mealType, selectedIds } = this.data;
      const res = await foodService.selectMeal(openId, date, mealType || 'meal', selectedIds);

      if (res.code !== 0) {
        wx.showToast({ title: res.message || '计算失败', icon: 'none' });
        this.setData({ calculating: false });
        return;
      }
      if (!res.data || !res.data.nutritionItems) {
        wx.showToast({ title: '返回数据异常', icon: 'none' });
        this.setData({ calculating: false });
        return;
      }

      const items = res.data.nutritionItems;
      const maxMacro = Math.max(
        items.reduce((s, i) => s + i.protein, 0),
        items.reduce((s, i) => s + i.fat, 0),
        items.reduce((s, i) => s + i.carbs, 0),
      ) || 1;

      const totalProtein = res.data.total.protein;
      const totalFat = res.data.total.fat;
      const totalCarbs = res.data.total.carbs;

      this.setData({
        result: res.data,
        proteinPct: Math.round((totalProtein / maxMacro) * 100),
        fatPct: Math.round((totalFat / maxMacro) * 100),
        carbsPct: Math.round((totalCarbs / maxMacro) * 100),
      });
    } catch (e) {
      wx.showToast({ title: '计算失败', icon: 'none' });
    } finally {
      this.setData({ calculating: false });
    }
  },

  saveMeal() {
    wx.showToast({ title: '已保存', icon: 'success' });
  },
});
