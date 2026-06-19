const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { parseMenuExcel } = require('./menu-parser');
const menuService = require('./menu.service');
const { getNutritionBatch } = require('../nutrition/nutrition.service');

// 确保 uploads 目录存在
const uploadsDir = path.join(__dirname, '..', '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  dest: uploadsDir,
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.xls', '.xlsx'].includes(ext)) return cb(null, true);
    cb(new Error('仅支持 .xls / .xlsx 文件'));
  },
  limits: { fileSize: 50 * 1024 * 1024 },  // 50MB 真机安全上限
});

// 增加 express 请求体限制
const express = require('express');
// (limit 在 app.js 已设置 10mb for JSON, multer 单独控制文件)

function menuRoutes(app) {
  /** 上传菜谱 Excel */
  app.post('/api/menus/upload', upload.single('file'), async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: { code: 'NO_FILE', message: '请上传文件' } });

      const parsed = parseMenuExcel(req.file.path);
      const menu = await menuService.importFromParsed(parsed);

      res.json({ data: menu });
    } catch (err) {
      next(err);
    }
  });

  /** 菜单列表（含营养汇总） */
  app.get('/api/menus', async (_req, res, next) => {
    try {
      const menus = await menuService.list();
      res.json({ data: menus });
    } catch (err) {
      next(err);
    }
  });

  /** 菜单详情 */
  app.get('/api/menus/:id', async (req, res, next) => {
    try {
      const menu = await menuService.getById(req.params.id);
      if (!menu) return res.status(404).json({ error: { code: 'NOT_FOUND', message: '菜单不存在' } });
      res.json({ data: menu });
    } catch (err) {
      next(err);
    }
  });

  /** 某天菜单 + 营养分析 */
  app.get('/api/menus/day/:date', async (req, res, next) => {
    try {
      const day = await menuService.getDay(req.params.date);
      if (!day) return res.status(404).json({ error: { code: 'NOT_FOUND', message: '当日无菜谱' } });

      // 附加营养数据
      const dishNames = day.items.map(i => i.name);
      const nutrition = await getNutritionBatch(dishNames);

      const itemsWithNutrition = day.items.map((item, idx) => ({
        ...item,
        nutrition: nutrition.items[idx] || null,
      }));

      // 按餐别汇总
      const summary = { breakfast: { cal: 0, protein: 0, fat: 0, carbs: 0 }, lunch: { cal: 0, protein: 0, fat: 0, carbs: 0 } };
      day.items.forEach((item, idx) => {
        const n = nutrition.items[idx];
        if (!n) return;
        const cat = item.category === 'lunch' || item.category === 'staple' || item.category === 'soup' || item.category === 'fruit' || item.category === 'drink' ? 'lunch' : 'breakfast';
        summary[cat].cal += n.calories || 0;
        summary[cat].protein += n.protein || 0;
        summary[cat].fat += n.fat || 0;
        summary[cat].carbs += n.carbs || 0;
      });

      // 全天合计
      const dailyTotal = {
        cal: summary.breakfast.cal + summary.lunch.cal,
        protein: summary.breakfast.protein + summary.lunch.protein,
        fat: summary.breakfast.fat + summary.lunch.fat,
        carbs: summary.breakfast.carbs + summary.lunch.carbs,
      };

      res.json({
        data: {
          ...day,
          items: itemsWithNutrition,
          nutritionSummary: summary,
          dailyTotal,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  /** 删除菜单 */
  app.delete('/api/menus/:id', async (req, res, next) => {
    try {
      await menuService.delete(req.params.id);
      res.json({ data: null });
    } catch (err) {
      next(err);
    }
  });
}

module.exports = { menuRoutes };
