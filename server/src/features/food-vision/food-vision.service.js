const { PrismaClient } = require('@prisma/client');
const config = require('../../config');
const prisma = new PrismaClient();

/** 调用 DeepSeek 识别菜品图片 (支持 base64) */
async function recognizeDish(imageBase64) {
  if (!config.deepseekApiKey) {
    return { success: false, dishes: [], message: 'AI 服务未配置' };
  }

  try {
    const body = {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是一个菜品识别助手。用户提供一张食堂菜品的照片，请识别照片中的所有菜品。返回JSON格式：{"dishes":[{"name":"菜品名","confidence":0.9}]}。只输出JSON，不要其他内容。如果无法识别，返回{"dishes":[]}。',
        },
        {
          role: 'user',
          content: [{ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }],
        },
      ],
      max_tokens: 300,
    };

    const resp = await fetch(`${config.deepseekBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.deepseekApiKey}` },
      body: JSON.stringify(body),
    });
    const data = await resp.json();
    const content = data.choices?.[0]?.message?.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { success: false, dishes: [], message: '识别结果解析失败' };

    const result = JSON.parse(jsonMatch[0]);
    return { success: true, dishes: result.dishes || [] };
  } catch (e) {
    return { success: false, dishes: [], message: e.message };
  }
}

/** AI 饮食建议 */
async function getAdvice(totalCal, protein, fat, carbs) {
  if (!config.deepseekApiKey) {
    return getDefaultAdvice(totalCal);
  }

  try {
    const body = {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: '你是营养师。根据用户今日摄入的营养数据，给出一句话的健康饮食建议（20字以内），语气亲切。',
        },
        {
          role: 'user',
          content: `今日摄入：热量${totalCal}kcal，蛋白质${protein}g，脂肪${fat}g，碳水${carbs}g`,
        },
      ],
      temperature: 0.7,
      max_tokens: 50,
    };

    const resp = await fetch(`${config.deepseekBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.deepseekApiKey}` },
      body: JSON.stringify(body),
    });
    const data = await resp.json();
    return (data.choices?.[0]?.message?.content || '').trim();
  } catch (e) {
    return getDefaultAdvice(totalCal);
  }
}

function getDefaultAdvice(totalCal) {
  if (totalCal > 2500) return '今日摄入偏高，建议晚餐减量并增加运动';
  if (totalCal > 2000) return '摄入适中，注意均衡蛋白质和蔬菜';
  if (totalCal > 1500) return '摄入合理，继续保持！';
  return '今日摄入偏少，可以适当加餐补充能量';
}

module.exports = { recognizeDish, getAdvice };
