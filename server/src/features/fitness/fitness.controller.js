const fitnessService = require('./fitness.service');
const menuService = require('../menu/menu.service');
const { getNutritionBatch } = require('../nutrition/nutrition.service');
const config = require('../../config');

function fitnessRoutes(app) {
  app.get('/api/fitness/exercises', async (req, res, next) => {
    try {
      const exercises = await fitnessService.listExercises(req.query.category);
      res.json({ data: exercises });
    } catch (err) { next(err); }
  });

  app.get('/api/fitness/exercises/:id', async (req, res, next) => {
    try {
      const ex = await fitnessService.getExercise(req.params.id);
      if (!ex) return res.status(404).json({ error: { code: 'NOT_FOUND', message: '动作不存在' } });
      res.json({ data: ex });
    } catch (err) { next(err); }
  });

  app.post('/api/fitness/chat', async (req, res, next) => {
    try {
      const { messages, bodyInfo, goal, level } = req.body;
      await fitnessService.coachChat(messages, { bodyInfo, goal, level }, res);
    } catch (err) { next(err); }
  });

  /** 根据当日菜谱生成训练计划 */
  app.get('/api/fitness/daily-plan/:date', async (req, res, next) => {
    try {
      const date = req.params.date;
      const day = await menuService.getDay(date);

      if (!day) {
        return res.json({
          data: {
            date,
            hasMenu: false,
            message: '当日无菜谱数据，请先上传菜谱',
            plan: null,
          },
        });
      }

      // 获取当日营养数据
      const dishNames = day.items.map(i => i.name);
      const nutrition = await getNutritionBatch(dishNames);

      // 按餐别汇总
      const mealSummary = { breakfast: [], lunch: [] };
      day.items.forEach((item, idx) => {
        const n = nutrition.items[idx];
        const cat = item.category === 'lunch' || item.category === 'staple' || item.category === 'soup' || item.category === 'fruit' || item.category === 'drink' ? 'lunch' : 'breakfast';
        mealSummary[cat].push({ name: item.name, cal: n.calories || 0, protein: n.protein || 0, fat: n.fat || 0, carbs: n.carbs || 0 });
      });

      const dailyCal = nutrition.total.calories;
      const dailyProtein = nutrition.total.protein;
      const dailyFat = nutrition.total.fat;
      const dailyCarbs = nutrition.total.carbs;

      // 调用 LLM 生成训练计划（传入年龄段）
      const ageGroup = req.query.ageGroup || '30-40岁';
      const plan = await generateTrainingPlan(dailyCal, dailyProtein, dailyFat, dailyCarbs, mealSummary, ageGroup, date);

      res.json({
        data: {
          date,
          hasMenu: true,
          nutritionTotal: { cal: dailyCal, protein: dailyProtein, fat: dailyFat, carbs: dailyCarbs },
          mealSummary,
          plan,
        },
      });
    } catch (err) {
      next(err);
    }
  });
}

/** 调用 DeepSeek 生成基于营养的训练计划 */
async function generateTrainingPlan(dailyCal, protein, fat, carbs, mealSummary, ageGroup, date) {
  if (!config.deepseekApiKey) {
    return getDefaultPlan(dailyCal, ageGroup, date);
  }

  const breakfastDesc = mealSummary.breakfast.map(m => `${m.name}(${m.cal}kcal)`).join('、') || '无';
  const lunchDesc = mealSummary.lunch.map(m => `${m.name}(${m.cal}kcal)`).join('、') || '无';

  try {
    const body = {
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: `你是专业健身教练。严格参考《中国居民膳食指南(2022)》和《中国成人身体活动指南》，根据用户年龄、当日营养数据制定科学训练计划。

【中国居民膳食指南】核心原则:
- 成年人每日热量: 男性1800-2250kcal, 女性1500-1800kcal
- 宏量营养素比例: 碳水化合物50-65%, 脂肪20-30%, 蛋白质10-20%
- BMI健康范围(中国标准): 18.5-23.9

【中国成人身体活动指南】年龄段运动建议:
- 18-30岁: 每周≥5天中等/高强度有氧, 每次≥30分钟, 可进行大重量力量训练(60-80%1RM), HIIT训练每周2-3次
- 30-40岁: 每周≥5天运动中强度, 每次30-40分钟, 力量60-70%1RM, 预防肩颈腰椎问题
- 40-50岁: 每周≥5天中等强度有氧, 每次30-40分钟, 力量50-65%1RM, 加关节稳定训练
- 50-60岁: 每周≥5天中等强度有氧, 每次30分钟, 力量40-50%1RM, 侧重柔韧和平衡训练

【蛋白质按体重】: 一般成人1.0g/kg/天, 运动人群1.2-1.7g/kg/天, 中老年人1.0-1.2g/kg/天

返回JSON格式：
{
  "analysis": "参考中国指南分析(1-2句)",
  "intensity": "低/中/高",
  "duration": "建议训练时长(分钟)",
  "warmup": [{"name":"动作","duration":"时间"}],
  "cardio": [{"name":"动作","duration":"时间","tips":"要点"}],
  "strength": [{"name":"动作","sets":"组数","reps":"次数","tips":"要点"}],
  "stretch": [{"name":"动作","duration":"时间"}],
  "tips": "中国指南建议"
}`,
        },
        {
          role: 'user',
          content: `年龄段: ${ageGroup}
今日摄入: 总热量${dailyCal}kcal, 蛋白质${protein}g, 脂肪${fat}g, 碳水${carbs}g。
早餐: ${breakfastDesc}
午餐: ${lunchDesc}
请制定训练计划。`,
        },
      ],
      temperature: 0.7,
      max_tokens: 800,
    };

    const resp = await fetch(`${config.deepseekBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.deepseekApiKey}` },
      body: JSON.stringify(body),
    });

    const data = await resp.json();
    const content = data.choices?.[0]?.message?.content || '';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch (e) {
    console.warn('[AI计划] 生成失败:', e.message);
  }

  return getDefaultPlan(dailyCal, ageGroup, date);
}

/** 默认训练计划（参照中国运动营养指南，每天不一样） */
function getDefaultPlan(dailyCal, ageGroup = '30-40岁', date = '') {
  const seed = date.split('-').reduce((a, v) => a * 31 + parseInt(v), 0) || Date.now();
  function rand(n) { return seed % n; }
  const dayIdx = rand(4);

  const cfg = {
    '30岁以下': { paMin: 300, intensity: '高', duration: 45, focus: '增肌塑形·高强度', rmPct: '60-80%' },
    '30-40岁': { paMin: 250, intensity: '中', duration: 45, focus: '均衡训练·中等偏高', rmPct: '60-70%' },
    '40-50岁': { paMin: 200, intensity: '中', duration: 40, focus: '体重控制·中等强度', rmPct: '50-65%' },
    '50-60岁': { paMin: 150, intensity: '低', duration: 35, focus: '柔韧核心·中等偏低', rmPct: '40-50%' },
  }[ageGroup] || { paMin: 250, intensity: '中', duration: 45, focus: '均衡训练', rmPct: '60-70%' };

  const calCmt = dailyCal > 2500 ? '超过成年男性参考值，建议控制'
    : dailyCal > 2000 ? '接近指南推荐上限，均衡搭配即可'
    : dailyCal > 1500 ? '符合指南推荐范围，继续保持'
    : '低于指南推荐，建议适当加餐';

  const warmups = [
    [{ name: '肩部环绕', duration: '1分钟' }, { name: '踝腕关节', duration: '30秒' }, { name: '开合跳', duration: '30次' }],
    [{ name: '手臂绕环', duration: '30秒/侧' }, { name: '体转运动', duration: '1分钟' }, { name: '高抬腿', duration: '30秒' }],
    [{ name: '颈部拉伸', duration: '15秒/侧' }, { name: '弓步压腿', duration: '30秒/侧' }, { name: '胯下击掌', duration: '30次' }],
    [{ name: '深呼吸伸展', duration: '5次' }, { name: '髋部绕环', duration: '30秒' }, { name: '原地小跑', duration: '30秒' }],
  ][dayIdx];

  const cardio = {
    '30岁以下': [
      { name: '跑步', duration: '20分钟', tips: '心率140-160' },
      { name: '跳绳', duration: '15分钟', tips: '分组跳·每组1分钟' },
      { name: 'HIIT', duration: '12分钟', tips: '20秒冲刺+10秒休息' },
      { name: '爬坡', duration: '20分钟', tips: '坡度8-10' },
    ],
    '30-40岁': [
      { name: '慢跑', duration: '20分钟', tips: '配速6分/公里·心率130-150' },
      { name: '椭圆机', duration: '20分钟', tips: '阻力6-8' },
      { name: '动感单车', duration: '20分钟', tips: '跟随节奏·心率130-150' },
      { name: '爬坡走', duration: '25分钟', tips: '坡度8·心率130-150' },
    ],
    '40-50岁': [
      { name: '快走', duration: '25分钟', tips: '步频120步/分·膝盖微屈' },
      { name: '骑行', duration: '25分钟', tips: '平路·心率120-140' },
      { name: '游泳', duration: '20分钟', tips: '蛙泳/自由泳交替' },
      { name: '快走+慢走', duration: '30分钟', tips: '3分钟快走+1分钟慢走' },
    ],
    '50-60岁': [
      { name: '快走', duration: '15分钟', tips: '步频100步/分·保持呼吸' },
      { name: '游泳', duration: '15分钟', tips: '蛙泳为主·避免憋气' },
      { name: '太极拳', duration: '15分钟', tips: '24式简化·动作舒展' },
      { name: '原地踏步', duration: '20分钟', tips: '配合摆臂·心率110-130' },
    ],
  }[ageGroup][dayIdx] || { name: '慢跑', duration: '20分钟', tips: '心率130-150' };

  const strength = {
    '30岁以下': [
      [{ name: '杠铃深蹲', sets: '4组', reps: '10次', tips: '核心收紧' }, { name: '卧推', sets: '4组', reps: '10次', tips: '肩胛收紧' }, { name: '杠铃划船', sets: '3组', reps: '12次', tips: '腰背挺直' }, { name: '平板支撑', sets: '3组', reps: '45秒', tips: '核心收紧' }],
      [{ name: '硬拉', sets: '4组', reps: '10次', tips: '腰背收紧' }, { name: '哑铃推举', sets: '4组', reps: '10次', tips: '不塌腰' }, { name: '引体向上', sets: '3组', reps: '8次', tips: '宽握背阔肌' }, { name: '卷腹', sets: '3组', reps: '20次', tips: '腹肌发力' }],
      [{ name: '双杠臂屈伸', sets: '3组', reps: '12次', tips: '胸大肌发力' }, { name: '深蹲跳', sets: '4组', reps: '10次', tips: '落地缓冲' }, { name: '哑铃侧平举', sets: '4组', reps: '12次', tips: '三角肌中束' }, { name: '臀桥', sets: '3组', reps: '15次', tips: '顶峰收缩' }],
      [{ name: '俯卧撑(宽距)', sets: '4组', reps: '15次', tips: '胸大肌发力' }, { name: '自重深蹲', sets: '4组', reps: '15次', tips: '大腿平行地面' }, { name: '哑铃弯举', sets: '3组', reps: '12次', tips: '二头收缩' }, { name: '仰卧举腿', sets: '3组', reps: '15次', tips: '下腹部发力' }],
    ],
    '50-60岁': [
      [{ name: '椅式半蹲', sets: '3组', reps: '15次', tips: '扶椅·慢速' }, { name: '墙壁俯卧撑', sets: '3组', reps: '15次', tips: '距离越近越轻松' }, { name: '坐姿划船(弹力带)', sets: '3组', reps: '15次', tips: '肩胛夹紧' }, { name: '臀桥', sets: '3组', reps: '15次', tips: '顶峰收缩2秒' }],
      [{ name: '靠墙静蹲', sets: '3组', reps: '30秒', tips: '膝盖不超脚尖' }, { name: '弹力带推胸', sets: '3组', reps: '15次', tips: '胸部发力' }, { name: '弹力带划船', sets: '3组', reps: '15次', tips: '背部收紧' }, { name: '仰卧抬腿', sets: '3组', reps: '12次', tips: '下背部贴地' }],
      [{ name: '坐姿起立', sets: '3组', reps: '12次', tips: '不借手力' }, { name: '弹力带二头弯举', sets: '3组', reps: '15次', tips: '控制下落' }, { name: '肩部推举(弹力带)', sets: '3组', reps: '12次', tips: '不耸肩' }, { name: '鸟狗式', sets: '3组', reps: '10次/侧', tips: '核心稳定' }],
      [{ name: '蚌式开合', sets: '3组', reps: '15次/侧', tips: '臀中肌发力' }, { name: '弹力带推胸', sets: '3组', reps: '12次', tips: '肩胛稳定' }, { name: '站姿提踵', sets: '3组', reps: '15次', tips: '扶墙平衡' }, { name: '仰卧蹬腿', sets: '3组', reps: '12次', tips: '大腿发力' }],
    ],
  };

  function pickStrength(age) {
    if (age.includes('50')) return strength['50-60岁'][dayIdx];
    return strength['30岁以下'][dayIdx];
  }

  const stretches = [
    [{ name: '大腿前侧拉伸', duration: '30秒/侧' }, { name: '腘绳肌拉伸', duration: '30秒/侧' }, { name: '蝴蝶式', duration: '30秒' }],
    [{ name: '婴儿式', duration: '30秒' }, { name: '脊柱扭转', duration: '30秒/侧' }, { name: '小腿拉伸', duration: '30秒/侧' }],
    [{ name: '站姿体前屈', duration: '30秒' }, { name: '三头肌拉伸', duration: '20秒/侧' }, { name: '猫牛式', duration: '10次' }],
    [{ name: '肩颈拉伸', duration: '20秒/侧' }, { name: '臀部拉伸', duration: '30秒/侧' }, { name: '骆驼式', duration: '30秒' }],
  ][dayIdx];

  return {
    analysis: `${ageGroup}·${cfg.focus}\n《中国居民膳食指南(2022)》：${calCmt}\n《中国成人身体活动指南》：每周${cfg.paMin}分钟`,
    intensity: cfg.intensity,
    duration: cfg.duration,
    warmup: warmups,
    cardio: [cardio],
    strength: pickStrength(ageGroup),
    stretch: stretches,
    tips: `【中国指南】${ageGroup}每周${cfg.paMin}分钟中强度运动。${calCmt}。热身充分再训练。`,
  };
}

module.exports = { fitnessRoutes };
