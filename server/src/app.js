const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const { errorHandler } = require('./shared/middleware/error-handler');
const { menuRoutes } = require('./features/menu/menu.controller');
const { userMealRoutes } = require('./features/user-meal/user-meal.controller');

const { bodyRoutes } = require('./features/body-metrics/body.controller');
const { fitnessRoutes } = require('./features/fitness/fitness.controller');
const { socialRoutes } = require('./features/social/social.controller');
const { userRoutes } = require('./features/user/user.controller');
const { foodVisionRoutes } = require('./features/food-vision/food-vision.controller');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// 静态文件: 上传的菜谱图片等
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// 路由
menuRoutes(app);
userMealRoutes(app);
bodyRoutes(app);
fitnessRoutes(app);
socialRoutes(app);
userRoutes(app);
foodVisionRoutes(app);

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 全局错误处理
app.use(errorHandler);

const port = config.port;
app.listen(port, () => {
  console.log(`[体刻] 服务启动 http://localhost:${port}`);
  console.log(`[体刻] 菜单上传 POST /api/menus/upload`);
  console.log(`[体刻] 选餐计算 POST /api/meals/select`);
  console.log(`[体刻] 体脂OCR   POST /api/body/ocr-save`);
});
