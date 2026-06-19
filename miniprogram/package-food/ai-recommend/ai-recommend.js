const foodService = require('../../services/food-service');

Page({
  data: {
    date: '',
    loading: true,
    combinations: [],
    message: '',
    expanded: null, // 当前展开的方案索引
  },

  onLoad() {
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.setData({ date });
    this.loadRecommendations(date);
  },

  async loadRecommendations(date) {
    this.setData({ loading: true });
    try {
      const result = await foodService.recommendMeals(date);
      if (result && result.code === 0) {
        this.setData({
          combinations: result.data.combinations || [],
          message: result.data.message || '',
          loading: false,
        });
      } else {
        this.setData({ loading: false, message: result.message || '请求失败' });
      }
    } catch (e) {
      this.setData({ loading: false, message: '网络异常: ' + e.message });
    }
  },

  /** 切换展开 */
  toggleExpand(e) {
    const idx = e.currentTarget.dataset.index;
    this.setData({
      expanded: this.data.expanded === idx ? null : idx,
    });
  },

  /** 应用此搭配 → 跳转到选餐页自动选中 */
  applyCombination(e) {
    const idx = e.currentTarget.dataset.index;
    const combo = this.data.combinations[idx];
    if (!combo) return;

    // 把所有推荐菜品ID收集起来
    const dishIds = [];
    for (const meal of combo.meals) {
      for (const dish of meal.dishes) {
        if (dish._id) dishIds.push(dish._id);
      }
    }

    wx.showModal({
      title: '应用搭配',
      content: `是否跳转到选餐页，自动选择「${combo.name}」推荐菜品？`,
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: `/package-food/meal-select/meal-select?date=${this.data.date}&recommended=${dishIds.join(',')}`,
          });
        }
      },
    });
  },

  /** 重试 */
  retry() {
    this.loadRecommendations(this.data.date);
  },
});
