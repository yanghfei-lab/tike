/**
 * recommendMeals 云函数（v2）
 * 读取 menu_items 集合，根据当日菜品用规则引擎生成4种搭配方案：
 *   1. 减脂搭配 — 低热量、高蛋白
 *   2. 增肌搭配 — 高蛋白、高碳水
 *   3. 控糖搭配 — 低碳水、低脂肪
 *   4. 普通健康搭配 — 均衡营养
 *
 * 输入: { date: '2026-06-01' }
 * 输出: { code: 0, data: { date, combinations: [...] } }
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// category → 餐别映射（parseMenu 写的是 category 字段）
const CATEGORY_MEAL_MAP = {
  'breakfast': '早餐',
  'lunch': '午餐',
  'dinner': '晚餐',
  'staple': '午餐',    // 主食归入午餐
  'soup': '午餐',      // 汤归入午餐
  'fruit': '午餐',     // 水果归入午餐
  'drink': '早餐',     // 饮品归入早餐
};
const MEAL_ORDER = ['早餐', '午餐', '晚餐'];

exports.main = async (event) => {
  const { date } = event;
  if (!date) return { code: -1, message: '缺少日期参数' };

  try {
    // 1) 从 menu_items 集合读取当日菜品
    const q = await db.collection('menu_items')
      .where({ date })
      .get();

    const items = q.data || [];
    if (!items.length) {
      return { code: 0, data: { date, combinations: [], message: '该日期暂无菜单数据' } };
    }

    // 2) 按餐别分类（category → 早餐/午餐/晚餐）
    const mealMap = {};
    for (const item of items) {
      const cat = item.category || '';
      const mealType = CATEGORY_MEAL_MAP[cat] || '其他';
      if (!mealMap[mealType]) mealMap[mealType] = { dishes: [] };
      mealMap[mealType].dishes.push({
        _id: item._id,
        name: item.name || '未知',
        category: cat,
        calories: item.calories || 0,
        protein: item.protein || 0,
        fat: item.fat || 0,
        carbs: item.carbs || 0,
      });
    }

    // 去重：同餐别同菜名只保留一条
    for (const mt of Object.keys(mealMap)) {
      const seen = new Set();
      mealMap[mt].dishes = mealMap[mt].dishes.filter(d => {
        const key = d.name;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    // 如果某餐没有菜品，跳过
    for (const mt of MEAL_ORDER) {
      if (!mealMap[mt]) mealMap[mt] = { dishes: [] };
    }

    // 3) 生成4种搭配方案
    const combinations = [
      generateCombination('减脂搭配', '🔥 减脂燃脂', '低热量高蛋白，适合控制体脂', mealMap, {
        sortKey: (d) => d.calories > 0 ? -(d.protein / d.calories) : 0,
        maxCal: { '早餐': 350, '午餐': 450, '晚餐': 350 },
      }),
      generateCombination('增肌搭配', '💪 增肌塑形', '高蛋白高能量，适合力量训练', mealMap, {
        sortKey: (d) => -(d.protein + d.carbs * 0.5),
        maxCal: { '早餐': 500, '午餐': 700, '晚餐': 500 },
      }),
      generateCombination('控糖搭配', '🍃 控糖管理', '低碳水低脂肪，适合血糖管理', mealMap, {
        sortKey: (d) => d.carbs + d.fat * 2,
        pickBest: false,
        maxCal: { '早餐': 300, '午餐': 400, '晚餐': 300 },
      }),
      generateCombination('普通健康搭配', '🥗 均衡营养', '营养全面均衡，适合日常饮食', mealMap, {
        sortKey: (d) => -(d.protein + d.carbs),
        maxCal: { '早餐': 400, '午餐': 600, '晚餐': 400 },
      }),
    ];

    return {
      code: 0,
      data: { date, combinations, totalDishes: items.length },
    };
  } catch (e) {
    return { code: -1, message: '推荐失败: ' + e.message };
  }
};

/**
 * 生成一种搭配方案
 */
function generateCombination(name, label, desc, mealMap, opts) {
  const { sortKey, pickBest = true, maxCal } = opts;
  const meals = [];

  for (const mealType of MEAL_ORDER) {
    const mealData = mealMap[mealType];
    if (!mealData || !mealData.dishes.length) continue;

    const sorted = [...mealData.dishes].sort((a, b) => {
      return pickBest ? sortKey(b) - sortKey(a) : sortKey(a) - sortKey(b);
    });

    const max = maxCal[mealType] || 500;
    const selected = [];
    let calSoFar = 0;

    for (const d of sorted) {
      if (calSoFar + d.calories > max && selected.length >= 1) continue;
      selected.push(d);
      calSoFar += d.calories;
      if (selected.length >= 3) break;
    }

    if (selected.length === 0 && sorted.length > 0) {
      selected.push(sorted.reduce((a, b) => a.calories < b.calories ? a : b));
    }

    if (selected.length > 0) {
      meals.push({ mealType, dishes: selected });
    }
  }

  // 总营养
  const nutrition = { calories: 0, protein: 0, fat: 0, carbs: 0 };
  for (const meal of meals) {
    for (const d of meal.dishes) {
      nutrition.calories += d.calories;
      nutrition.protein += d.protein;
      nutrition.fat += d.fat;
      nutrition.carbs += d.carbs;
    }
  }

  return { name, label, desc, meals, nutrition };
}
