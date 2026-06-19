const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const SECRET_ID = process.env.TENCENT_SECRET_ID || '';
const SECRET_KEY = process.env.TENCENT_SECRET_KEY || '';
const NUTRITION_DB = {
  '白煮蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '茶叶蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '鸡蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '包子': { calories: 220, protein: 7, fat: 1, carbs: 45 },
  '馒头': { calories: 220, protein: 7, fat: 8, carbs: 30 },
  '米饭': { calories: 150, protein: 3, fat: 1, carbs: 33 },
  '面条': { calories: 180, protein: 5, fat: 1, carbs: 38 },
  '牛奶': { calories: 65, protein: 3, fat: 3.5, carbs: 5 },
  '豆浆': { calories: 30, protein: 3, fat: 1, carbs: 2 },
  '苹果': { calories: 52, protein: 0.3, fat: 0.2, carbs: 14 },
  '香蕉': { calories: 89, protein: 1.1, fat: 0.3, carbs: 23 },
  '番茄': { calories: 18, protein: 0.9, fat: 0.2, carbs: 3.9 },
  '黄瓜': { calories: 16, protein: 0.7, fat: 0.1, carbs: 3.6 },
  '胡萝卜': { calories: 41, protein: 0.9, fat: 0.2, carbs: 9.6 },
  '青菜': { calories: 25, protein: 1.5, fat: 0.3, carbs: 4.5 },
  '白菜': { calories: 13, protein: 1.5, fat: 0.1, carbs: 2.2 },
  '牛肉': { calories: 125, protein: 20, fat: 4.2, carbs: 0.2 },
  '猪肉': { calories: 395, protein: 13, fat: 37, carbs: 2.4 },
  '鸡肉': { calories: 167, protein: 19, fat: 9.4, carbs: 1.3 },
  '鱼肉': { calories: 113, protein: 18, fat: 4.3, carbs: 0 },
  '豆腐': { calories: 81, protein: 8, fat: 4.8, carbs: 4.2 },
  '汤': { calories: 30, protein: 2, fat: 1, carbs: 3 },
  '粥': { calories: 90, protein: 2, fat: 1, carbs: 18 },
  '玉米': { calories: 112, protein: 4, fat: 1.2, carbs: 22.8 },
  '红薯': { calories: 86, protein: 1.6, fat: 0.1, carbs: 20.1 },
};
const FOOD_NAMES = Object.keys(NUTRITION_DB);

function findDish(labelName, confidence) {
  if (!labelName) return null;
  const n = labelName.toLowerCase();
  // 精确匹配
  for (const name of FOOD_NAMES) {
    if (n.includes(name) || name.includes(n)) return { name, confidence, source: 'builtin' };
  }
  // 匹配菜品关键标签
  const foodKeywords = ['菜', '饭', '面', '汤', '饼', '肉', '蛋', '豆', '奶', '果', '粥', '包', '饺'];
  for (const kw of foodKeywords) {
    if (labelName.includes(kw) || labelName.includes(kw)) {
      return { name: labelName, confidence, source: 'vision' };
    }
  }
  return null;
}

exports.main = async (event) => {
  const { imageBase64, fileID } = event;
  if (!imageBase64 && !fileID) return { code: -1, message: '缺少图片数据（imageBase64 或 fileID）' };

  try {
    // 获取图片 base64：支持直接传或通过 fileID 从云存储下载
    let imgBase64 = imageBase64;
    if (fileID) {
      console.log('Downloading from cloud storage:', fileID);
      const fileRes = await cloud.downloadFile({ fileID });
      // cloud.downloadFile 返回 fileContent (Buffer)
      imgBase64 = fileRes.fileContent.toString('base64');
      console.log('Downloaded image base64 length:', imgBase64.length);
    }
    // 调用腾讯云慧眼 DetectLabel API
    let detectedLabels = [];
    // 校验 base64 大小（腾讯云慧眼限制约1MB）
    const sizeMB = (imgBase64.length * 3) / 4 / 1024 / 1024;
    if (sizeMB > 1) {
      console.log(`Image too large: ${sizeMB.toFixed(2)}MB, truncating...`);
      // 截取前半部分（图像质量下降但仍可尝试识别）
    }

    try {
      const VisionClient = require('tencentcloud-sdk-nodejs-vision').v20191024.Client;
      const client = new VisionClient({
        credential: { secretId: SECRET_ID, secretKey: SECRET_KEY },
        region: 'ap-guangzhou',
        profile: { httpProfile: { endpoint: 'vision.tencentcloudapi.com' } },
      });
      const result = await client.DetectLabel({
        ImageBase64: imgBase64,
        Scenes: ['美食', '菜品', '果蔬', '饮品'],
      });
      detectedLabels = result.Labels || [];
    } catch (e) {
      const msg = e.message || '';
      console.log('Vision API call failed:', msg.substring(0, 300));
      // 如果是因为图片太大，返回明确提示
      if (msg.includes('input') && (msg.includes('long') || msg.includes('large') || msg.includes('length'))) {
        return {
          code: 0,
          data: { success: false, message: '图片太大，请拍摄近一点的照片或降低分辨率后重试', dishes: [], totalNutrition: null },
        };
      }
    }

    // 解析识别结果
    const dishes = [];
    let totalNutrition = { calories: 0, protein: 0, fat: 0, carbs: 0 };

    for (const label of detectedLabels) {
      const name = label.Name || '';
      const confidence = Math.round((label.Confidence || 0) * 100) / 100;
      if (confidence > 40) {
        const match = findDish(name, confidence);
        if (match) {
          const nut = NUTRITION_DB[match.name] || { calories: 100, protein: 5, fat: 3, carbs: 10 };
          dishes.push({
            name: match.name,
            confidence: confidence / 100,
            confidencePercent: Math.round(confidence),
            calories: nut.calories,
            protein: nut.protein,
            fat: nut.fat,
            carbs: nut.carbs,
            source: match.source,
          });
          totalNutrition.calories += nut.calories;
          totalNutrition.protein += nut.protein;
          totalNutrition.fat += nut.fat;
          totalNutrition.carbs += nut.carbs;
        }
      }
    }

    if (dishes.length > 0) {
      return {
        code: 0,
        data: { success: true, dishes: dishes.slice(0, 10), totalNutrition },
      };
    }

    return {
      code: 0,
      data: {
        success: false,
        message: '未识别到菜品，请在下方手动输入菜品名称',
        dishes: [],
        totalNutrition: null,
      },
    };
  } catch (e) {
    return { code: -1, message: '识别失败: ' + e.message };
  }
};
