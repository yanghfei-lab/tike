const foodService = require('../../services/food-service');
const app = getApp();

Page({
  data: { menus: [], loading: true },

  onShow() { this.loadMenus(); },

  async loadMenus() {
    try {
      const res = await foodService.getMenus();
      this.setData({ menus: res.data || [], loading: false });
    } catch (e) { this.setData({ loading: false }); }
  },

  // 01: 菜单上传
  goUpload() { wx.navigateTo({ url: '/package-food/upload/upload' }); },

  // 02: 可选餐盘
  goMealPlate() {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    wx.navigateTo({ url: `/package-food/meal-plate/meal-plate?date=${today}` });
  },

  // 03: 营养计算
  goNutrition() {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    wx.navigateTo({ url: `/package-food/menu-day/menu-day?date=${today}` });
  },

  // 04: AI点评
  goAdvice() { wx.navigateTo({ url: '/package-food/advice/advice' }); },

  toggleMenu(e) {
    const id = e.currentTarget.dataset.id;
    const menus = this.data.menus.map(m => ({ ...m, _open: m.id === id ? !m._open : m._open }));
    this.setData({ menus });
  },

  goDay(e) {
    wx.navigateTo({ url: `/package-food/menu-day/menu-day?date=${e.currentTarget.dataset.date}` });
  },
});
