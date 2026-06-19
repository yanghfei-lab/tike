const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const { openId, date, mealType, itemIds } = event;
  const { OPENID } = cloud.getWXContext();
  const uid = openId || OPENID;

  try {
    // 过滤无效 ID
    const validIds = (itemIds || []).filter(id => id && typeof id === 'string' && id.length > 5);
    if (!validIds.length) {
      return { code: -1, message: '没有选中有效菜品' };
    }
    
    // 获取选中的菜品
    const itemsRes = await db.collection('menu_items')
      .where({ _id: _.in(validIds) })
      .get();
    const items = itemsRes.data;
    
    if (!items.length) {
      return { code: -1, message: '未找到选中的菜品' };
    }

    // 计算营养
    const total = {
      calories: Math.round(items.reduce((s, i) => s + (i.calories || 0), 0)),
      protein: Math.round(items.reduce((s, i) => s + (i.protein || 0), 0) * 100) / 100,
      fat: Math.round(items.reduce((s, i) => s + (i.fat || 0), 0) * 100) / 100,
      carbs: Math.round(items.reduce((s, i) => s + (i.carbs || 0), 0) * 100) / 100,
    };

    const nutritionItems = items.map(i => ({
      id: i._id,
      dishName: i.name,
      name: i.name,
      category: i.category,
      calories: i.calories || 0,
      protein: i.protein || 0,
      fat: i.fat || 0,
      carbs: i.carbs || 0,
      source: i.nutritionSource || 'builtin',
    }));

    // 保存选餐记录到数据库
    const saveRes = await db.collection('meal_selections').add({
      data: {
        openId: uid,
        date,
        mealType: mealType || 'meal',
        itemIds: validIds,
        total,
        selectedAt: db.serverDate(),
      },
    });
    console.log('selectMeal saved, id:', saveRes._id, 'date:', date, 'uid:', uid);

    return {
      code: 0,
      data: {
        nutritionItems,
        total,
        itemsCount: items.length,
      },
    };
  } catch (e) {
    return { code: -1, message: e.message };
  }
};