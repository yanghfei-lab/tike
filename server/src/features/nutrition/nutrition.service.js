const { PrismaClient } = require('@prisma/client');
const config = require('../../config');
const prisma = new PrismaClient();

/**
 * 内置常见食堂菜品营养数据 (每份约150g)
 * 热量: kcal, 蛋白质/脂肪/碳水: g
 */
const BUILTIN_NUTRITION = {
  // ===== 早点主食 =====
  '包子': { calories: 220, protein: 7, fat: 8, carbs: 30 },
  '肉包': { calories: 250, protein: 10, fat: 10, carbs: 28 },
  '素包': { calories: 180, protein: 5, fat: 5, carbs: 30 },
  '发糕': { calories: 230, protein: 4, fat: 2, carbs: 50 },
  '葱花饼': { calories: 260, protein: 6, fat: 12, carbs: 32 },
  '麻酱卷': { calories: 280, protein: 7, fat: 14, carbs: 30 },
  '烧麦': { calories: 210, protein: 8, fat: 10, carbs: 22 },
  '玉米饼': { calories: 180, protein: 4, fat: 3, carbs: 36 },
  '火腿卷': { calories: 240, protein: 8, fat: 10, carbs: 28 },
  '炒饼': { calories: 300, protein: 7, fat: 15, carbs: 35 },
  '油条': { calories: 290, protein: 5, fat: 18, carbs: 28 },
  '蔬菜饼': { calories: 190, protein: 5, fat: 8, carbs: 25 },
  '酥饼': { calories: 250, protein: 5, fat: 14, carbs: 28 },
  '肉卷': { calories: 250, protein: 9, fat: 10, carbs: 28 },
  '豆包': { calories: 200, protein: 6, fat: 3, carbs: 38 },
  '窝头': { calories: 190, protein: 5, fat: 2, carbs: 40 },
  '蒸饺': { calories: 210, protein: 8, fat: 8, carbs: 26 },
  '酱香饼': { calories: 270, protein: 6, fat: 14, carbs: 30 },
  '肉饼': { calories: 300, protein: 12, fat: 16, carbs: 26 },
  '糖三角': { calories: 240, protein: 4, fat: 6, carbs: 42 },
  '肉夹馍': { calories: 350, protein: 15, fat: 18, carbs: 30 },
  '韭菜盒子': { calories: 260, protein: 8, fat: 14, carbs: 26 },
  '花卷': { calories: 200, protein: 5, fat: 3, carbs: 38 },
  '黑芝麻卷': { calories: 230, protein: 5, fat: 8, carbs: 36 },
  '枣卷': { calories: 220, protein: 5, fat: 3, carbs: 42 },
  '南瓜饼': { calories: 180, protein: 3, fat: 5, carbs: 32 },
  '土豆丝饼': { calories: 220, protein: 4, fat: 10, carbs: 28 },
  '馅饼': { calories: 280, protein: 10, fat: 14, carbs: 28 },
  '红豆卷': { calories: 210, protein: 5, fat: 4, carbs: 38 },
  '胡萝卜卷': { calories: 200, protein: 5, fat: 5, carbs: 34 },
  '葱油饼': { calories: 270, protein: 5, fat: 14, carbs: 30 },
  '蔬菜卷': { calories: 170, protein: 4, fat: 5, carbs: 28 },
  '大饼': { calories: 250, protein: 6, fat: 4, carbs: 48 },
  '葱香饼': { calories: 260, protein: 5, fat: 12, carbs: 32 },
  '牛肉蒸饺': { calories: 230, protein: 12, fat: 8, carbs: 26 },

  // ===== 蛋类 =====
  '茶鸡蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '煮鸡蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '煎蛋': { calories: 100, protein: 6, fat: 8, carbs: 1 },
  '煎鸡蛋': { calories: 100, protein: 6, fat: 8, carbs: 1 },
  '咸鸭蛋': { calories: 90, protein: 7, fat: 7, carbs: 1 },

  // ===== 粥 =====
  '小米粥': { calories: 80, protein: 2, fat: 1, carbs: 16 },
  '玉米粥': { calories: 70, protein: 1, fat: 0.5, carbs: 16 },
  '豆浆': { calories: 30, protein: 3, fat: 1.5, carbs: 1 },
  '红豆粥': { calories: 90, protein: 3, fat: 0.5, carbs: 18 },
  '馄饨': { calories: 180, protein: 8, fat: 6, carbs: 22 },
  '牛奶': { calories: 120, protein: 6, fat: 6, carbs: 10 },
  '玉米渣': { calories: 70, protein: 1, fat: 0.5, carbs: 16 },
  '大米粥': { calories: 65, protein: 1, fat: 0.2, carbs: 15 },
  '云吞': { calories: 180, protein: 8, fat: 6, carbs: 22 },
  '碴子粥': { calories: 75, protein: 1.5, fat: 0.5, carbs: 16 },

  // ===== 凉菜 / 咸菜 =====
  '拌圆白菜丝': { calories: 30, protein: 1, fat: 1, carbs: 5 },
  '八宝酱菜': { calories: 25, protein: 1, fat: 0.5, carbs: 5 },
  '拌黄瓜条': { calories: 20, protein: 0.5, fat: 1, carbs: 3 },
  '拌芽菜': { calories: 20, protein: 1, fat: 0.5, carbs: 3 },
  '拌菜花': { calories: 30, protein: 1, fat: 1, carbs: 4 },
  '拌芹菜果仁': { calories: 60, protein: 2, fat: 4, carbs: 3 },
  '八宝菜': { calories: 25, protein: 1, fat: 0.5, carbs: 5 },
  '拌笋丝': { calories: 20, protein: 1, fat: 0.5, carbs: 3 },
  '芥菜丝': { calories: 15, protein: 0.5, fat: 0.2, carbs: 3 },
  '咸菜丝': { calories: 15, protein: 0.5, fat: 0.2, carbs: 3 },
  '拌黄瓜': { calories: 20, protein: 0.5, fat: 1, carbs: 3 },
  '葱拌豆丝': { calories: 50, protein: 3, fat: 3, carbs: 3 },
  '拌老虎菜': { calories: 25, protein: 1, fat: 1, carbs: 4 },
  '拌菠菜': { calories: 25, protein: 1, fat: 1, carbs: 3 },
  '拌生菜': { calories: 20, protein: 0.5, fat: 0.5, carbs: 3 },
  '拌苦瓜': { calories: 15, protein: 0.5, fat: 0.2, carbs: 3 },
  '凉拌绿豆芽': { calories: 20, protein: 1, fat: 0.5, carbs: 3 },
  '四川泡菜': { calories: 15, protein: 0.5, fat: 0.2, carbs: 3 },
  '拌土豆丝': { calories: 50, protein: 1, fat: 2, carbs: 8 },
  '老醋果仁': { calories: 80, protein: 3, fat: 6, carbs: 4 },
  '拌藕片': { calories: 35, protein: 1, fat: 1, carbs: 6 },
  '拌西芹': { calories: 20, protein: 0.5, fat: 0.5, carbs: 3 },
  '洋葱木耳': { calories: 30, protein: 1, fat: 1, carbs: 5 },
  '拍黄瓜': { calories: 18, protein: 0.5, fat: 0.5, carbs: 3 },
  '拌辣椒圈': { calories: 20, protein: 0.5, fat: 1, carbs: 3 },
  '大拌菜': { calories: 30, protein: 1, fat: 1, carbs: 5 },
  '咸菜': { calories: 15, protein: 0.5, fat: 0.2, carbs: 3 },
  '拌芹菜': { calories: 20, protein: 0.5, fat: 1, carbs: 3 },
  '拌花菜': { calories: 25, protein: 1, fat: 1, carbs: 4 },
  '萝卜片': { calories: 15, protein: 0.5, fat: 0.2, carbs: 3 },
  '拌藕丁': { calories: 30, protein: 1, fat: 1, carbs: 5 },

  // ===== 午餐: 凉菜 =====
  '口水鸡': { calories: 220, protein: 18, fat: 15, carbs: 3 },
  '拌西兰花': { calories: 45, protein: 3, fat: 2, carbs: 5 },
  '凉拌西红柿': { calories: 30, protein: 0.5, fat: 0.2, carbs: 7 },
  '凉拌鸡胗': { calories: 120, protein: 16, fat: 4, carbs: 2 },
  '拌牛肉': { calories: 160, protein: 20, fat: 8, carbs: 2 },
  '蘸酱菜': { calories: 40, protein: 2, fat: 1, carbs: 6 },
  '拌猪耳': { calories: 180, protein: 14, fat: 14, carbs: 1 },
  '拌苦菊豆丝': { calories: 55, protein: 4, fat: 3, carbs: 4 },
  '素什锦': { calories: 60, protein: 3, fat: 3, carbs: 6 },
  '拌皮冻': { calories: 80, protein: 15, fat: 2, carbs: 1 },
  '拌洋葱木耳': { calories: 35, protein: 1, fat: 1, carbs: 5 },
  '拌苦菊': { calories: 25, protein: 1, fat: 1, carbs: 4 },
  '芥末拌木耳': { calories: 35, protein: 1.5, fat: 1, carbs: 5 },
  '拌素什锦': { calories: 55, protein: 3, fat: 3, carbs: 5 },

  // ===== 午餐: 热菜 (荤) =====
  '红烧肉鹌鹑蛋': { calories: 380, protein: 18, fat: 32, carbs: 6 },
  '蒜台炒肉': { calories: 180, protein: 10, fat: 12, carbs: 8 },
  '干锅土豆片': { calories: 200, protein: 4, fat: 14, carbs: 16 },
  '红烧肉炖土豆': { calories: 360, protein: 16, fat: 28, carbs: 14 },
  '腐竹炒肉片': { calories: 200, protein: 12, fat: 13, carbs: 8 },
  '蒜台炒鸡蛋': { calories: 140, protein: 8, fat: 8, carbs: 8 },
  '炸骨肉相连': { calories: 280, protein: 15, fat: 20, carbs: 10 },
  '肉丝拉皮': { calories: 190, protein: 9, fat: 10, carbs: 16 },
  '大盘鸡': { calories: 260, protein: 20, fat: 16, carbs: 8 },
  '水煮肉片': { calories: 300, protein: 16, fat: 24, carbs: 6 },
  '鱼香肉丝': { calories: 220, protein: 12, fat: 14, carbs: 10 },
  '红烧带鱼': { calories: 200, protein: 18, fat: 12, carbs: 4 },
  '肉沫豆角': { calories: 170, protein: 9, fat: 12, carbs: 8 },
  '小酥肉': { calories: 300, protein: 14, fat: 22, carbs: 12 },
  '辣椒炒肉': { calories: 220, protein: 12, fat: 16, carbs: 6 },
  '酥肉': { calories: 280, protein: 13, fat: 20, carbs: 12 },
  '黄焖牛肉': { calories: 250, protein: 22, fat: 14, carbs: 4 },
  '魔芋豆瓣鸭': { calories: 220, protein: 16, fat: 14, carbs: 6 },
  '红烧排骨': { calories: 280, protein: 18, fat: 22, carbs: 4 },
  '酸菜肉丝': { calories: 150, protein: 10, fat: 10, carbs: 6 },
  '红烧排骨炖土豆': { calories: 320, protein: 18, fat: 22, carbs: 14 },
  '回锅肉': { calories: 300, protein: 14, fat: 24, carbs: 6 },
  '黄焖鸡块': { calories: 250, protein: 18, fat: 16, carbs: 6 },
  '重庆辣子鸡': { calories: 260, protein: 20, fat: 18, carbs: 4 },
  '洋葱肉片': { calories: 180, protein: 12, fat: 12, carbs: 6 },
  '京酱肉丝': { calories: 210, protein: 14, fat: 12, carbs: 10 },
  '青椒肉片': { calories: 180, protein: 10, fat: 12, carbs: 6 },
  '西红柿牛腩': { calories: 240, protein: 18, fat: 14, carbs: 10 },
  '木须肉': { calories: 190, protein: 12, fat: 12, carbs: 8 },
  '糖醋排骨': { calories: 300, protein: 16, fat: 22, carbs: 10 },
  '沂蒙炒鸡': { calories: 240, protein: 20, fat: 16, carbs: 4 },
  '清蒸小蝶鱼': { calories: 140, protein: 18, fat: 6, carbs: 2 },
  '胡萝卜炒肉片': { calories: 170, protein: 9, fat: 11, carbs: 8 },

  // ===== 午餐: 热菜 (素/半荤) =====
  '白菜豆腐': { calories: 80, protein: 5, fat: 4, carbs: 6 },
  '木耳西兰花': { calories: 45, protein: 3, fat: 1, carbs: 6 },
  '五彩笋片': { calories: 50, protein: 2, fat: 3, carbs: 5 },
  '木须虾仁': { calories: 150, protein: 14, fat: 8, carbs: 4 },
  '干锅杏鲍菇': { calories: 120, protein: 4, fat: 8, carbs: 8 },
  '西红柿鸡蛋': { calories: 120, protein: 6, fat: 7, carbs: 6 },
  '苦瓜山药': { calories: 60, protein: 2, fat: 1, carbs: 12 },
  '地三鲜': { calories: 160, protein: 4, fat: 10, carbs: 14 },
  '拍蒜快菜': { calories: 40, protein: 2, fat: 2, carbs: 4 },
  '麻婆豆腐': { calories: 130, protein: 8, fat: 8, carbs: 6 },
  '清炒奶白菜': { calories: 35, protein: 2, fat: 1, carbs: 4 },
  '虾皮小白菜': { calories: 50, protein: 3, fat: 2, carbs: 5 },
  '蒜蓉油麦菜': { calories: 30, protein: 1, fat: 2, carbs: 3 },
  '酱爆圆白菜': { calories: 60, protein: 2, fat: 4, carbs: 6 },
  '菠菜粉丝': { calories: 80, protein: 3, fat: 3, carbs: 10 },
  '鸡蛋羹': { calories: 80, protein: 6, fat: 5, carbs: 2 },
  '醋溜白菜': { calories: 45, protein: 1, fat: 3, carbs: 5 },
  '虾皮冬瓜': { calories: 50, protein: 3, fat: 2, carbs: 5 },
  '青椒土豆片': { calories: 90, protein: 2, fat: 4, carbs: 12 },
  '蒜蓉快菜': { calories: 30, protein: 1, fat: 1, carbs: 4 },
  '白灼生菜': { calories: 20, protein: 1, fat: 0.5, carbs: 3 },
  '素炒菠菜': { calories: 30, protein: 2, fat: 1, carbs: 4 },
  '菠菜果仁': { calories: 90, protein: 4, fat: 6, carbs: 5 },
  '酸辣藕片': { calories: 60, protein: 2, fat: 3, carbs: 8 },
  '葱爆木耳': { calories: 50, protein: 2, fat: 3, carbs: 5 },
  '蒜蓉茼蒿': { calories: 25, protein: 1, fat: 1, carbs: 3 },
  '油焖油豆': { calories: 80, protein: 4, fat: 5, carbs: 5 },
  '西红柿鸡蛋': { calories: 120, protein: 6, fat: 7, carbs: 6 },

  // ===== 主食 =====
  '米饭': { calories: 170, protein: 3, fat: 0.5, carbs: 38 },
  '地瓜': { calories: 100, protein: 1, fat: 0.2, carbs: 24 },
  '面食': { calories: 200, protein: 6, fat: 2, carbs: 40 },
  '糕点': { calories: 200, protein: 4, fat: 6, carbs: 34 },
  '水饺': { calories: 280, protein: 12, fat: 10, carbs: 34 },
  '面条': { calories: 220, protein: 7, fat: 3, carbs: 42 },
  '炒面': { calories: 320, protein: 8, fat: 12, carbs: 44 },
  '玉米': { calories: 100, protein: 3, fat: 1, carbs: 22 },
  '南瓜': { calories: 30, protein: 1, fat: 0.1, carbs: 7 },
  '胡萝卜': { calories: 35, protein: 1, fat: 0.2, carbs: 8 },
  '山药': { calories: 55, protein: 1.5, fat: 0.2, carbs: 12 },

  // ===== 水果 =====
  '苹果': { calories: 55, protein: 0.2, fat: 0.2, carbs: 14 },
  '香蕉': { calories: 90, protein: 1.5, fat: 0.3, carbs: 22 },
  '哈密瓜': { calories: 35, protein: 0.5, fat: 0.1, carbs: 8 },
  '小柿子': { calories: 45, protein: 0.5, fat: 0.2, carbs: 10 },
  '西瓜': { calories: 30, protein: 0.5, fat: 0.1, carbs: 7 },
  '火龙果': { calories: 55, protein: 1, fat: 0.3, carbs: 12 },
  '橘子': { calories: 45, protein: 0.8, fat: 0.2, carbs: 10 },

  // ===== 汤 =====
  '蔬菜蛋汤': { calories: 40, protein: 2, fat: 2, carbs: 3 },
  '紫菜汤': { calories: 15, protein: 1, fat: 0.2, carbs: 2 },
  '番茄鸡蛋汤': { calories: 45, protein: 2, fat: 2, carbs: 4 },
  '绿豆汤': { calories: 50, protein: 2, fat: 0.2, carbs: 10 },
  '番茄蛋汤': { calories: 45, protein: 2, fat: 2, carbs: 4 },
  '红豆汤': { calories: 55, protein: 2, fat: 0.3, carbs: 12 },
  '银耳羹': { calories: 60, protein: 1, fat: 0.5, carbs: 14 },
  '瓜片蛋汤': { calories: 40, protein: 2, fat: 2, carbs: 3 },
  '酸辣汤': { calories: 35, protein: 2, fat: 1, carbs: 4 },
  '菠菜鸡蛋汤': { calories: 35, protein: 2, fat: 1.5, carbs: 3 },
  '薏米汤': { calories: 45, protein: 1, fat: 0.3, carbs: 10 },
  '莲藕汤': { calories: 40, protein: 1, fat: 0.5, carbs: 8 },

  // ===== 饮品 =====
  '酸奶': { calories: 90, protein: 3, fat: 3, carbs: 12 },
  '牛奶': { calories: 120, protein: 6, fat: 6, carbs: 10 },

  // ===== 面条类 (整碗) =====
  '打卤面': { calories: 450, protein: 12, fat: 14, carbs: 68 },
  '牛肉面': { calories: 500, protein: 20, fat: 16, carbs: 68 },

  // ===== 咸菜/佐餐 =====
  '八宝酱菜': { calories: 20, protein: 0.5, fat: 0.3, carbs: 4 },
};

/**
 * 查找菜品营养数据
 * 1. 精确匹配 → 内置数据库
 * 2. 模糊匹配 → 内置数据库
 * 3. 未命中 → 数据库已有记录
 * 4. 都没有 → LLM 兜底
 */
async function getNutrition(dishName) {
  const cleaned = dishName.replace(/\s+/g, '').trim();

  // 1. 精确匹配
  if (BUILTIN_NUTRITION[cleaned]) {
    return { ...BUILTIN_NUTRITION[cleaned], source: 'builtin', dishName: cleaned };
  }

  // 2. 模糊匹配 (去掉前后缀)
  for (const [key, val] of Object.entries(BUILTIN_NUTRITION)) {
    if (cleaned.includes(key) || key.includes(cleaned)) {
      return { ...val, source: 'builtin-fuzzy', dishName: cleaned };
    }
  }

  // 3. 数据库已有
  const existing = await prisma.dishNutrition.findUnique({ where: { dishName: cleaned } });
  if (existing) {
    return {
      calories: existing.calories,
      protein: existing.protein,
      fat: existing.fat,
      carbs: existing.carbs,
      fiber: existing.fiber,
      servingSize: existing.servingSize,
      source: existing.source,
      dishName: cleaned,
    };
  }

  // 4. LLM 兜底
  if (config.deepseekApiKey) {
    try {
      const result = await queryLLM(cleaned);
      await prisma.dishNutrition.create({
        data: { dishName: cleaned, ...result, source: 'llm' },
      });
      return { ...result, source: 'llm', dishName: cleaned };
    } catch (e) {
      console.warn(`[LLM] 营养查询失败: ${cleaned}`, e.message);
    }
  }

  // 5. 默认兜底
  return { calories: 150, protein: 5, fat: 8, carbs: 12, source: 'default', dishName: cleaned };
}

/**
 * 批量查询多道菜的营养
 */
async function getNutritionBatch(dishNames) {
  const results = await Promise.all(dishNames.map(name => getNutrition(name)));

  const total = results.reduce(
    (acc, n) => ({
      calories: acc.calories + (n.calories || 0),
      protein: acc.protein + (n.protein || 0),
      fat: acc.fat + (n.fat || 0),
      carbs: acc.carbs + (n.carbs || 0),
    }),
    { calories: 0, protein: 0, fat: 0, carbs: 0 },
  );

  // 所有数值保留 2 位小数
  const round2 = (v) => Math.round(v * 100) / 100;
  total.calories = round2(total.calories);
  total.protein = round2(total.protein);
  total.fat = round2(total.fat);
  total.carbs = round2(total.carbs);

  const items = results.map(r => ({
    ...r,
    calories: round2(r.calories),
    protein: round2(r.protein),
    fat: round2(r.fat),
    carbs: round2(r.carbs),
  }));

  return { items, total };
}

/** LLM 查询单道菜营养 */
async function queryLLM(dishName) {
  const body = {
    model: 'deepseek-chat',
    messages: [
      {
        role: 'system',
        content:
          '你是营养师。用户给一道中式食堂菜名，你返回该菜一份(约150g)的营养数据。只返回JSON，格式: {"calories":数字,"protein":数字,"fat":数字,"carbs":数字}。单位: kcal/g。不要解释。',
      },
      { role: 'user', content: dishName },
    ],
    temperature: 0.1,
    max_tokens: 100,
  };

  const res = await fetch(`${config.deepseekBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.deepseekApiKey}` },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '';
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('LLM返回格式异常');
  return JSON.parse(jsonMatch[0]);
}

/** 获取所有已有营养数据 */
async function listAll() {
  return prisma.dishNutrition.findMany();
}

module.exports = { getNutrition, getNutritionBatch, listAll, BUILTIN_NUTRITION };
