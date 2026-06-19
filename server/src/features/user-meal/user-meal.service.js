const { PrismaClient } = require('@prisma/client');
const { getNutritionBatch } = require('../nutrition/nutrition.service');
const prisma = new PrismaClient();

const userMealService = {
  /** 用户选餐: 从当日菜单选菜，自动计算营养 */
  async selectMeal(openId, date, mealType, itemIds) {
    // 查菜品名称
    const items = await prisma.menuItem.findMany({
      where: { id: { in: itemIds } },
      include: {
        day: { select: { date: true } },
      },
    });

    if (items.length === 0) {
      throw new Error('未找到菜品');
    }

    const dishNames = items.map(i => i.name);
    const { items: nutritionItems, total } = await getNutritionBatch(dishNames);

    // 删除旧记录
    await prisma.userMeal.deleteMany({
      where: { openId, date, mealType },
    });

    // 创建新记录
    const meal = await prisma.userMeal.create({
      data: {
        openId,
        date,
        mealType,
        totalCal: Math.round(total.calories),
        totalProtein: Math.round(total.protein * 10) / 10,
        totalFat: Math.round(total.fat * 10) / 10,
        totalCarbs: Math.round(total.carbs * 10) / 10,
        itemNames: JSON.stringify(dishNames),
        itemIds: JSON.stringify(itemIds),
      },
    });

    return {
      ...meal,
      itemNames: dishNames,
      itemIds,
      nutritionItems: nutritionItems.map(n => ({
        dishName: n.dishName,
        calories: n.calories,
        protein: n.protein,
        fat: n.fat,
        carbs: n.carbs,
        source: n.source,
      })),
      total,
    };
  },

  /** 获取用户某天选餐记录 */
  async getByDate(openId, date) {
    return prisma.userMeal.findMany({
      where: { openId, date },
    });
  },

  /** 获取用户选餐历史 */
  async getHistory(openId, limit = 30) {
    return prisma.userMeal.findMany({
      where: { openId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },
};

module.exports = userMealService;
