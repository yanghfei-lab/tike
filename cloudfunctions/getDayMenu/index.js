const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const { date } = event;

  if (!date) return { code: -1, message: '缺少日期参数' };

  try {
    const res = await db.collection('menu_items')
      .where({ date }).orderBy('createdAt', 'asc').get();
    let items = res.data;

    if (!items.length) return { code: 0, data: null, message: '当天没有菜谱' };

    // 按餐别去重：同餐别同菜名只保留一条
    const catSeen = {};
    items = items.filter(i => {
      const cat = i.category || 'other';
      if (!catSeen[cat]) catSeen[cat] = new Set();
      const key = i.name;
      if (catSeen[cat].has(key)) return false;
      catSeen[cat].add(key);
      return true;
    });

    // 按餐别分组
    const breakfast = items.filter(i => i.category === 'breakfast');
    const lunch = items.filter(i => i.category === 'lunch' || !i.category);
    const dinner = items.filter(i => i.category === 'dinner');
    const staple = items.filter(i => i.category === 'staple');
    const soup = items.filter(i => i.category === 'soup');
    const fruit = items.filter(i => i.category === 'fruit');

    const totalCal = items.reduce((s, i) => s + (i.calories || 0), 0);
    const totalProtein = Math.round(items.reduce((s, i) => s + (i.protein || 0), 0) * 100) / 100;
    const totalFat = Math.round(items.reduce((s, i) => s + (i.fat || 0), 0) * 100) / 100;
    const totalCarbs = Math.round(items.reduce((s, i) => s + (i.carbs || 0), 0) * 100) / 100;

    // 将 flat 字段转为前端需要的 nutrition 对象
    const transformedItems = items.map(i => ({
      ...i,
      id: i._id,
      nutrition: { calories: i.calories, protein: i.protein, fat: i.fat, carbs: i.carbs }
    }));

    return {
      code: 0,
      data: {
        date,
        items: transformedItems,
        dailyTotal: { cal: totalCal, protein: totalProtein, fat: totalFat, carbs: totalCarbs },
        groups: {
          breakfast: breakfast.map(i => ({ ...i, id: i._id, nutrition: { calories: i.calories, protein: i.protein, fat: i.fat, carbs: i.carbs } })),
          lunch: lunch.map(i => ({ ...i, id: i._id, nutrition: { calories: i.calories, protein: i.protein, fat: i.fat, carbs: i.carbs } })),
          dinner: dinner.map(i => ({ ...i, id: i._id, nutrition: { calories: i.calories, protein: i.protein, fat: i.fat, carbs: i.carbs } })),
          staple: staple.map(i => ({ ...i, id: i._id, nutrition: { calories: i.calories, protein: i.protein, fat: i.fat, carbs: i.carbs } })),
          soup: soup.map(i => ({ ...i, id: i._id, nutrition: { calories: i.calories, protein: i.protein, fat: i.fat, carbs: i.carbs } })),
          fruit: fruit.map(i => ({ ...i, id: i._id, nutrition: { calories: i.calories, protein: i.protein, fat: i.fat, carbs: i.carbs } })),
        },
      },
    };
  } catch (e) {
    return { code: -1, message: e.message };
  }
};
