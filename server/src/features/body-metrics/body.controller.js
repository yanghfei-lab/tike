const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { bodyService } = require('./body.service');
const config = require('../../config');

const uploadsDir = path.join(__dirname, '..', '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({ dest: uploadsDir, limits: { fileSize: 10 * 1024 * 1024 } });

function bodyRoutes(app) {
  /** 拍照OCR识别体脂数据 */
  app.post('/api/body/ocr-image', upload.single('image'), async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: { code: 'NO_FILE', message: '请上传照片' } });

      let ocrText = '';
      // 尝试 DeepSeek Vision 识别
      if (config.deepseekApiKey) {
        try {
          const imageBase64 = fs.readFileSync(req.file.path).toString('base64');
          const resp = await fetch(`${config.deepseekBaseUrl}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.deepseekApiKey}` },
            body: JSON.stringify({
              model: 'deepseek-chat',
              messages: [
                { role: 'system', content: '你是一个OCR助手。用户上传的是体脂秤屏幕照片。请提取照片上显示的所有身体数据，包括体重(kg)、身高(cm)、BMI、体脂率(%)、肌肉量(kg)、水分(%)、骨量(kg)、基础代谢(kcal)、内脏脂肪等级。只输出提取到的数据文本，格式如：体重:70.5kg 身高:170cm BMI:24.4 体脂率:22.5% 肌肉量:52.3kg 水分:55.2% 骨量:3.2kg 基础代谢:1680kcal 内脏脂肪等级:8。如果某个数据看不清就不要输出。' },
                { role: 'user', content: [{ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }] },
              ],
              max_tokens: 300,
            }),
          });
          const data = await resp.json();
          ocrText = data.choices?.[0]?.message?.content || '';
        } catch (e) {
          console.warn('[OCR Vision] 识别失败:', e.message);
        }
      }

      if (!ocrText) {
        return res.json({ data: { success: false, message: '未识别到数据，请手动录入或重拍', data: {} } });
      }

      const parsed = bodyService.previewOCR(ocrText);
      res.json({ data: { success: parsed.success, data: parsed.data, rawText: ocrText } });
    } catch (err) {
      next(err);
    }
  });

  /** OCR 文字预览 */
  app.post('/api/body/ocr-preview', async (req, res, next) => {
    try {
      const { ocrText } = req.body;
      if (!ocrText) return res.status(400).json({ error: { code: 'NO_TEXT', message: '请提供OCR文字' } });
      const result = bodyService.previewOCR(ocrText);
      res.json({ data: result });
    } catch (err) { next(err); }
  });

  /** OCR 保存 */
  app.post('/api/body/ocr-save', async (req, res, next) => {
    try {
      const { openId, photoUrl, ocrText } = req.body;
      const result = await bodyService.createFromOCR(openId, photoUrl, ocrText);
      res.json({ data: result });
    } catch (err) { next(err); }
  });

  /** 手动录入 */
  app.post('/api/body/metrics', async (req, res, next) => {
    try {
      const record = await bodyService.upsert(req.body.openId, req.body);
      res.json({ data: record });
    } catch (err) { next(err); }
  });

  /** 记录列表 */
  app.get('/api/body/metrics/:openId', async (req, res, next) => {
    try {
      const records = await bodyService.list(req.params.openId, parseInt(req.query.limit) || 30);
      res.json({ data: records });
    } catch (err) { next(err); }
  });

  /** 趋势数据 */
  app.get('/api/body/trend/:openId', async (req, res, next) => {
    try {
      const trend = await bodyService.trend(req.params.openId, req.query.period || 'month');
      res.json({ data: trend });
    } catch (err) { next(err); }
  });

  /** 删除记录 */
  app.delete('/api/body/metrics/:id', async (req, res, next) => {
    try {
      await bodyService.delete(req.params.id);
      res.json({ data: null });
    } catch (err) { next(err); }
  });
}

module.exports = { bodyRoutes };
