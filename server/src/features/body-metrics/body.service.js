const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * 从拍照文字中提取体脂数据
 * 模拟 OCR 结果，实际环境调用腾讯云 OCR
 */
function parseFromOCR(text) {
  const result = {};
  const t = String(text).replace(/\s+/g, ' ');

  // 体重: 紧跟前缀标签
  const wm = t.match(/体重[:\s]*(\d{2,3}(?:\.\d)?)\s*(?:kg|公斤|千克)?/i);
  if (wm) result.weight = parseFloat(wm[1]);

  // 身高
  const hm = t.match(/身高[:\s]*(\d{2,3}(?:\.\d)?)\s*(?:cm|厘米)?/i);
  if (hm) result.height = parseFloat(hm[1]);

  // BMI: 严格匹配 "BMI" 前缀
  const bm = t.match(/BMI[:\s]*(\d{1,2}(?:\.\d)?)/i);
  if (bm) result.bmi = parseFloat(bm[1]);

  // 体脂率: "体脂率" 或 "体脂" 后跟 %
  const fm = t.match(/体脂(?:率)?[:\s]*(\d{1,2}(?:\.\d)?)\s*%/);
  if (fm) result.bodyFat = parseFloat(fm[1]);

  // 肌肉量: 必须有"肌肉"前缀
  const mm = t.match(/肌肉(?:量)?[:\s]*(\d{1,3}(?:\.\d)?)\s*(?:kg|公斤)?/i);
  if (mm) result.muscle = parseFloat(mm[1]);

  // 水分: 必须有"水分"前缀
  const wam = t.match(/水分(?:率)?[:\s]*(\d{1,2}(?:\.\d)?)\s*%/);
  if (wam) result.water = parseFloat(wam[1]);

  // 骨量/骨重
  const bom = t.match(/骨(?:量|重)[:\s]*(\d{1,2}(?:\.\d)?)\s*(?:kg|公斤)?/i);
  if (bom) result.bone = parseFloat(bom[1]);

  // 基础代谢/BMR
  const bmrM = t.match(/(?:基础代谢|BMR)[:\s]*(\d{3,5})(?:\s*kcal)?/i);
  if (bmrM) result.bmr = parseFloat(bmrM[1]);

  // 内脏脂肪
  const vfM = t.match(/内脏脂肪(?:等级)?[:\s]*(\d{1,2})/);
  if (vfM) result.visceralFat = parseInt(vfM[1]);

  // 自动计算 BMI
  if (!result.bmi && result.weight && result.height) {
    const h = result.height / 100;
    result.bmi = Math.round((result.weight / (h * h)) * 10) / 10;
  }

  return {
    success: Object.keys(result).length >= 2,
    data: result,
  };
}

const bodyService = {
  /** OCR 识别 + 创建记录 */
  async createFromOCR(openId, photoUrl, ocrText) {
    const parsed = parseFromOCR(ocrText);
    if (!parsed.success) {
      return { success: false, data: null, message: '未能识别有效数据，请手动录入' };
    }

    const date = new Date().toISOString().slice(0, 10);
    const record = await prisma.bodyMetric.create({
      data: {
        openId,
        ...parsed.data,
        photoUrl,
        recordedAt: date,
      },
    });
    return { success: true, data: record };
  },

  /** OCR 预览（不保存） */
  previewOCR(ocrText) {
    return parseFromOCR(ocrText);
  },

  /** 创建/更新记录 */
  async upsert(openId, data) {
    const date = data.recordedAt || new Date().toISOString().slice(0, 10);

    // 查找当天是否已有
    const existing = await prisma.bodyMetric.findFirst({
      where: { openId, recordedAt: date },
    });

    const payload = {
      openId,
      weight: data.weight || null,
      height: data.height || null,
      bmi: data.bmi || (data.weight && data.height ? Math.round((data.weight / ((data.height / 100) ** 2)) * 10) / 10 : null),
      bodyFat: data.bodyFat || null,
      muscle: data.muscle || null,
      water: data.water || null,
      bone: data.bone || null,
      bmr: data.bmr || null,
      visceralFat: data.visceralFat || null,
      photoUrl: data.photoUrl || null,
      note: data.note || null,
      recordedAt: date,
    };

    if (existing) {
      return prisma.bodyMetric.update({ where: { id: existing.id }, data: payload });
    }
    return prisma.bodyMetric.create({ data: payload });
  },

  /** 获取列表 */
  async list(openId, limit = 30) {
    return prisma.bodyMetric.findMany({
      where: { openId },
      orderBy: { recordedAt: 'desc' },
      take: limit,
    });
  },

  /** 趋势数据（用于图表） */
  async trend(openId, period = 'month') {
    const days = period === 'week' ? 7 : period === 'quarter' ? 90 : 30;
    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceStr = since.toISOString().slice(0, 10);

    return prisma.bodyMetric.findMany({
      where: { openId, recordedAt: { gte: sinceStr } },
      orderBy: { recordedAt: 'asc' },
      select: {
        recordedAt: true,
        weight: true,
        bodyFat: true,
        bmi: true,
        muscle: true,
      },
    });
  },

  /** 删除 */
  async delete(id) {
    return prisma.bodyMetric.delete({ where: { id } });
  },
};

module.exports = { bodyService, parseFromOCR };
