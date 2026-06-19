const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || '';

// 中国居民膳食指南参考摄入量（每日）
const DIETARY_GUIDELINES = {
  jianzhi: { cal: [1500, 1800], protein: [60, 80], fat: [40, 55], carbs: [180, 230], desc: '减脂餐'},
  zengji: { cal: [2500, 3000], protein: [120, 160], fat: [60, 80], carbs: [300, 380], desc: '增肌餐'},
  junheng: { cal: [2000, 2400], protein: [75, 90], fat: [55, 65], carbs: [250, 300], desc: '均衡餐'},
};

// 餐别配比建议
const MEAL_RATIOS = {
  jianzhi: { breakfast: '30%', lunch: '40%', dinner: '30%', tips: '少油少盐，晚餐减少碳水，增加蔬菜摄入' },
  zengji: { breakfast: '25%', lunch: '40%', dinner: '35%', tips: '多餐制，上午下午加餐，训练后补充蛋白粉' },
  junheng: { breakfast: '30%', lunch: '35%', dinner: '35%', tips: '三餐规律，荤素搭配，粗细粮搭配' },
};

exports.main = async (event) => {
  const { totalCal, protein, fat, carbs, mealMode = 'junheng', ageGroup = '30-40岁', bmi = 22 } = event;
  if (!totalCal) return { code: -1, message: '参数不足' };

  const guide = DIETARY_GUIDELINES[mealMode] || DIETARY_GUIDELINES.junheng;
  const meals = MEAL_RATIOS[mealMode] || MEAL_RATIOS.junheng;
  const bmiVal = parseFloat(bmi);

  // 营养评估
  const calPct = Math.round((totalCal / guide.cal[1]) * 100);
  const proteinPct = guide.protein[1] > 0 ? Math.round((protein / guide.protein[1]) * 100) : 0;
  const fatPct = guide.fat[1] > 0 ? Math.round((fat / guide.fat[1]) * 100) : 0;
  const carbsPct = guide.carbs[1] > 0 ? Math.round((carbs / guide.carbs[1]) * 100) : 0;

  // 分析建议
  const issues = [];
  if (totalCal < guide.cal[0]) issues.push('热量摄入偏低');
  if (totalCal > guide.cal[1]) issues.push('热量摄入偏高');
  if (protein < guide.protein[0]) issues.push('蛋白质不足');
  if (protein > guide.protein[1] * 1.3) issues.push('蛋白质过多');
  if (fat < guide.fat[0]) issues.push('脂肪偏低');
  if (fat > guide.fat[1]) issues.push('脂肪偏高');
  if (carbs < guide.carbs[0]) issues.push('碳水不足');
  if (carbs > guide.carbs[1]) issues.push('碳水偏高');

  // 分项建议
  let calAdvice = calPct < 60 ? `热量(${totalCal}kcal)偏低，建议增加${guide.cal[0]-totalCal}kcal` :
                  calPct > 110 ? `热量(${totalCal}kcal)偏高，建议减少${totalCal-guide.cal[1]}kcal` :
                  `热量(${totalCal}kcal)适宜，继续保持`;
  
  let proteinAdvice = protein < guide.protein[0] ? `蛋白质(${protein}g)不足，建议增加至${guide.protein[0]}-${guide.protein[1]}g` :
                      protein > guide.protein[1]*1.3 ? `蛋白质(${protein}g)偏高，注意控制` :
                      `蛋白质(${protein}g)达标`;
  
  let fatAdvice = fat < guide.fat[0] ? `脂肪偏低，可用坚果/牛油果补充优质脂肪` :
                  fat > guide.fat[1] ? `脂肪偏高，减少油炸和肥肉` :
                  `脂肪摄入适中`;
  
  let carbsAdvice = carbs < guide.carbs[0] ? `碳水摄入偏低，增加全谷物摄入` :
                    carbs > guide.carbs[1] ? `碳水偏高，减少精制米面` :
                    `碳水摄入合理`;

  // 综合建议
  let dietAdvice = '';
  if (mealMode === 'jianzhi') {
    dietAdvice = `【减脂餐】今日${issues.length > 0 ? issues.join('、') : '各项指标达标'}`;
    dietAdvice += `。${calAdvice}。${proteinAdvice}。${fatAdvice}。建议少油少盐，多吃绿叶蔬菜，晚餐减少碳水。`;
    if (bmiVal > 28) dietAdvice += 'BMI偏高，建议每周4-5次有氧运动+力量训练。';
    else dietAdvice += '保持每天30分钟以上有氧运动。';
  } else if (mealMode === 'zengji') {
    dietAdvice = `【增肌餐】今日${issues.length > 0 ? issues.join('、') : '营养充足'}`;
    dietAdvice += `。${calAdvice}。${proteinAdvice}。蛋白质建议每公斤体重1.6-2.2g。训练后30分钟内补充20-30g蛋白质效果最佳。`;
    if (bmiVal < 18.5) dietAdvice += '体型偏瘦，建议增加进餐频率，每日5-6餐。';
  } else {
    dietAdvice = `【均衡餐】今日${issues.length > 0 ? issues.join('、') : '营养均衡'}`;
    dietAdvice += `。${calAdvice}。${proteinAdvice}。${fatAdvice}。${carbsAdvice}。《中国居民膳食指南》建议每日食物种类不少于12种，每周不少于25种。`;
  }

  dietAdvice += `三餐参考配比：早${meals.breakfast}、午${meals.lunch}、晚${meals.dinner}。${meals.tips}`;

  // 健身建议
  let fitnessAdvice = '';
  if (bmiVal > 28) fitnessAdvice = 'BMI≥28(肥胖)，建议每周5次有氧(快走/游泳/单车)每次40分钟+2次力量训练。饮食控制每日500kcal缺口。';
  else if (bmiVal > 24) fitnessAdvice = '超重，建议每周3-4次有氧+2次力量训练。久坐人群注意增加日常活动量，每日步行8000步。';
  else if (bmiVal < 18.5) fitnessAdvice = '偏瘦，建议以力量训练为主，每周3-4次，每组8-12次。训练后补充碳水+蛋白质。';
  else fitnessAdvice = 'BMI正常，建议每周3-5次运动，有氧+力量结合。根据《全民健身指南》每周累计150分钟中等强度运动。';

  return {
    code: 0,
    data: {
      dietAdvice,
      fitnessAdvice,
      evaluation: {
        cal: { value: totalCal, target: `${guide.cal[0]}-${guide.cal[1]}`, pct: calPct, status: calPct > 110 ? '偏高' : calPct < 60 ? '偏低' : '正常' },
        protein: { value: protein, target: `${guide.protein[0]}-${guide.protein[1]}`, pct: proteinPct, status: protein < guide.protein[0] ? '偏低' : protein > guide.protein[1]*1.3 ? '偏高' : '正常' },
        fat: { value: fat, target: `${guide.fat[0]}-${guide.fat[1]}`, pct: fatPct, status: fat < guide.fat[0] ? '偏低' : fat > guide.fat[1] ? '偏高' : '正常' },
        carbs: { value: carbs, target: `${guide.carbs[0]}-${guide.carbs[1]}`, pct: carbsPct, status: carbs < guide.carbs[0] ? '偏低' : carbs > guide.carbs[1] ? '偏高' : '正常' },
      },
      mealPlan: `早餐${meals.breakfast} | 午餐${meals.lunch} | 晚餐${meals.dinner}`,
      tips: meals.tips,
    },
  };
};
