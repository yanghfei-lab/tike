const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { recognizeDish, getAdvice } = require('./food-vision.service');
const { getNutritionBatch } = require('../nutrition/nutrition.service');
const menuService = require('../menu/menu.service');

const config = require('../../config');
const uploadsDir = path.join(__dirname, '..', '..', '..', 'uploads', 'food');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({ dest: uploadsDir, limits: { fileSize: 50 * 1024 * 1024 } });

function foodVisionRoutes(app) {
  // ====== 模块1: 上传Excel菜谱 (已有, 在menu.controller) ======

  // ====== 模块2: 上传菜品照片 ======
  app.post('/api/food/upload-photo', upload.single('photo'), async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: { code: 'NO_FILE', message: '请选择照片' } });

      // 生成可访问URL
      const filename = req.file.filename + path.extname(req.file.originalname || '.jpg');
      const newPath = path.join(uploadsDir, filename);
      fs.renameSync(req.file.path, newPath);

      const photoUrl = `http://localhost:${config.port}/uploads/food/${filename}`;
      res.json({ data: { photoUrl, filename } });
    } catch (err) { next(err); }
  });

  // ====== 模块3: AI识别菜品 (支持base64图片) ======
  app.post('/api/food/recognize', async (req, res, next) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) return res.status(400).json({ error: { code: 'NO_IMAGE', message: '请提供图片base64数据' } });

      const result = await recognizeDish(imageBase64);

      // 如果识别到菜品，附加营养数据
      if (result.success && result.dishes.length > 0) {
        const dishNames = result.dishes.map(d => d.name);
        const nutrition = await getNutritionBatch(dishNames);
        result.dishes = result.dishes.map((d, i) => ({
          ...d,
          nutrition: nutrition.items[i] || null,
        }));
        result.totalNutrition = nutrition.total;
      }

      res.json({ data: result });
    } catch (err) { next(err); }
  });

  // ====== 模块4: 营养计算 ======
  app.post('/api/food/nutrition', async (req, res, next) => {
    try {
      const { foods } = req.body;
      if (!foods || !foods.length) return res.status(400).json({ error: { code: 'NO_FOODS', message: '请提供食物列表' } });

      const result = await getNutritionBatch(foods);
      res.json({ data: result });
    } catch (err) { next(err); }
  });

  // ====== 模块5: AI建议 ======
  app.post('/api/food/advice', async (req, res, next) => {
    try {
      const { totalCal, protein, fat, carbs } = req.body;
      if (!totalCal) return res.status(400).json({ error: { code: 'NO_DATA', message: '请提供摄入数据' } });

      const advice = await getAdvice(totalCal, protein || 0, fat || 0, carbs || 0);
      res.json({ data: { advice } });
    } catch (err) { next(err); }
  });
}

module.exports = { foodVisionRoutes };
