const userMealService = require('./user-meal.service');

function userMealRoutes(app) {
  /** 选餐 + 营养计算 */
  app.post('/api/meals/select', async (req, res, next) => {
    try {
      const { openId, date, mealType, itemIds } = req.body;

      if (!openId || !date || !mealType || !itemIds?.length) {
        return res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: '缺少必填参数: openId, date, mealType, itemIds' },
        });
      }

      const result = await userMealService.selectMeal(openId, date, mealType, itemIds);
      res.json({ data: result });
    } catch (err) {
      next(err);
    }
  });

  /** 查询某日选餐 */
  app.get('/api/meals/:openId/:date', async (req, res, next) => {
    try {
      const meals = await userMealService.getByDate(req.params.openId, req.params.date);
      res.json({ data: meals });
    } catch (err) {
      next(err);
    }
  });

  /** 选餐历史 */
  app.get('/api/meals/:openId', async (req, res, next) => {
    try {
      const meals = await userMealService.getHistory(req.params.openId, parseInt(req.query.limit) || 30);
      res.json({ data: meals });
    } catch (err) {
      next(err);
    }
  });
}

module.exports = { userMealRoutes };
