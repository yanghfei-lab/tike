const foodService = require('../../services/food-service');

// 成人每日推荐摄入量（参考《中国居民膳食营养素参考摄入量》）
const DAILY_TARGETS = {
  calories: 2000,
  protein: 60,
  fat: 65,
  carbs: 300,
};

/** 餐别映射 */
const CATEGORY_LABELS = {
  'breakfast': '早餐',
  'lunch': '午餐',
  'dinner': '晚餐',
  'staple': '午餐',
  'soup': '午餐',
  'fruit': '午餐',
  'drink': '早餐',
};

Page({
  data: {
    date: '',
    loading: true,
    meals: [],           // [{mealType, label, dishes: [{...}]}]
    plate: [],           // [{...dish, mealType}]
    plateNutrition: { calories: 0, protein: 0, fat: 0, carbs: 0 },
    targets: DAILY_TARGETS,
    showPlate: false,
    selectedMap: {},     // { 'dishId_mealType': true }
  },

  onLoad(options) {
    const d = options.date
      ? new Date(options.date)
      : new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.setData({ date });
    this.loadMenu(date);
  },

  async loadMenu(date) {
    this.setData({ loading: true });
    try {
      const res = await foodService.getDay(date);
      const menuData = res && res.data ? res.data : res;
      if (menuData && menuData.items && menuData.items.length > 0) {
        const meals = this.groupByMeal(menuData);
        this.setData({ meals, loading: false });
      } else {
        this.setData({ loading: false, meals: [] });
        wx.showToast({ title: '该日期暂无菜单', icon: 'none' });
      }
    } catch (e) {
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  /** 按餐别分组（category → 早餐/午餐/晚餐） */
  groupByMeal(dayData) {
    const items = dayData.items || dayData.menuItems || [];
    if (!items || !items.length) return [];

    const mealMap = {};
    for (const item of items) {
      const cat = item.category || '';
      const mealType = CATEGORY_LABELS[cat] || '其他';
      if (!mealMap[mealType]) mealMap[mealType] = [];
      const nut = item.nutrition || {};
      mealMap[mealType].push({
        _id: item._id || item.id,
        dishName: item.name || '未知菜品',
        mealType,
        calories: nut.calories || 0,
        protein: nut.protein || 0,
        fat: nut.fat || 0,
        carbs: nut.carbs || 0,
      });
    }

    const mealOrder = ['早餐', '午餐', '晚餐', '加餐'];
    const result = [];
    for (const type of mealOrder) {
      if (mealMap[type] && mealMap[type].length > 0) {
        result.push({ mealType: type, label: type, dishes: mealMap[type] });
      }
    }
    // 剩余未匹配的餐别
    for (const type of Object.keys(mealMap)) {
      if (!mealOrder.includes(type)) {
        result.push({ mealType: type, label: type, dishes: mealMap[type] });
      }
    }
    return result;
  },

  /** 切换菜品选择 */
  toggleDish(e) {
    const dish = e.currentTarget.dataset.dish;
    if (!dish) return;

    const key = `${dish._id}_${dish.mealType}`;
    const selectedMap = { ...this.data.selectedMap };
    let plate = [...this.data.plate];

    if (selectedMap[key]) {
      // 取消选择
      delete selectedMap[key];
      plate = plate.filter(p => p._key !== key);
    } else {
      // 选择
      selectedMap[key] = true;
      plate.push({ ...dish, _key: key });
    }

    const plateNutrition = this.calcNutrition(plate);
    this.setData({
      selectedMap,
      plate,
      plateNutrition,
      showPlate: plate.length > 0,
    });
  },

  /** 清空餐盘 */
  clearPlate() {
    this.setData({
      plate: [],
      plateNutrition: { calories: 0, protein: 0, fat: 0, carbs: 0 },
      selectedMap: {},
      showPlate: false,
    });
  },

  /** 一键选择全部 */
  selectAll() {
    const selectedMap = {};
    const plate = [];
    for (const meal of this.data.meals) {
      for (const dish of meal.dishes) {
        const key = `${dish._id}_${dish.mealType}`;
        selectedMap[key] = true;
        plate.push({ ...dish, _key: key });
      }
    }
    const plateNutrition = this.calcNutrition(plate);
    this.setData({ selectedMap, plate, plateNutrition, showPlate: true });
  },

  /** 计算营养总和 */
  calcNutrition(plate) {
    return plate.reduce(
      (sum, d) => ({
        calories: sum.calories + (d.calories || 0),
        protein: sum.protein + (d.protein || 0),
        fat: sum.fat + (d.fat || 0),
        carbs: sum.carbs + (d.carbs || 0),
      }),
      { calories: 0, protein: 0, fat: 0, carbs: 0 }
    );
  },

  /** 百分比（不超过100%） */
  pct(val, max) {
    return max > 0 ? Math.min(100, Math.round(val / max * 100)) : 0;
  },

  /** 超标判断 */
  isOver(val, max) {
    return max > 0 && val > max;
  },
});
