const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 一周七天训练方案（按年龄组分）
const WEEKLY_PLANS = {
  '30岁以下': {
    1: { // 周一：胸部+核心
      focus: '胸部',
      warmup: [{name:'肩关节环绕', duration:'3min'},{name:'弹力带扩胸', duration:'3min'},{name:'开合跳', duration:'3min'}],
      cardio: [{name:'波比跳', duration:'5min', tips:'心率140-160'},{name:'开合跳', duration:'5min'},{name:'高抬腿', duration:'5min'}],
      strength: [{name:'标准俯卧撑', sets:4, reps:15, tips:'肩胛收紧'},{name:'上斜俯卧撑', sets:3, reps:12},{name:'哑铃飞鸟', sets:3, reps:12, tips:'练胸肌中缝'}],
      stretch: [{name:'胸部拉伸', duration:'3min'},{name:'三头肌拉伸', duration:'2min'},{name:'全身放松', duration:'5min'}],
      tips: '配合高蛋白饮食，训练后30分钟内补充蛋白质效果最佳',
    },
    2: { // 周二：背部+二头
      focus: '背部',
      warmup: [{name:'体转运动', duration:'3min'},{name:'弹力带划船', duration:'3min'},{name:'小跑', duration:'3min'}],
      cardio: [{name:'划船机模拟', duration:'15min', tips:'注意背部发力'}],
      strength: [{name:'引体向上', sets:3, reps:8, tips:'宽握'},{name:'哑铃划船', sets:3, reps:12},{name:'坐姿划船模拟', sets:3, reps:12},{name:'哑铃弯举', sets:3, reps:12, tips:'练二头肌'}],
      stretch: [{name:'背部拉伸', duration:'3min'},{name:'二头肌拉伸', duration:'2min'},{name:'全身放松', duration:'5min'}],
      tips: '背阔肌是大肌群，训练消耗大，建议适当增加碳水摄入',
    },
    3: { // 周三：腿部
      focus: '腿部',
      warmup: [{name:'弓步压腿', duration:'3min'},{name:'深蹲空手', duration:'3min'},{name:'原地小跑', duration:'3min'}],
      cardio: [{name:'深蹲跳', duration:'5min', tips:'落地要轻'},{name:'箭步蹲跳', duration:'5min'},{name:'高抬腿', duration:'5min'}],
      strength: [{name:'深蹲', sets:4, reps:15, tips:'膝盖不过脚尖'},{name:'箭步蹲', sets:3, reps:12},{name:'臀桥', sets:3, reps:15},{name:'提踵', sets:3, reps:20}],
      stretch: [{name:'股四头肌拉伸', duration:'3min'},{name:'小腿拉伸', duration:'2min'},{name:'全身放松', duration:'5min'}],
      tips: '腿部训练消耗大，建议每日热量摄入不低于2000kcal',
    },
    4: { // 周四：肩部+有氧
      focus: '肩部',
      warmup: [{name:'肩关节环绕', duration:'3min'},{name:'招财猫绕肩', duration:'2min'},{name:'慢跑', duration:'4min'}],
      cardio: [{name:'跑步', duration:'20min', tips:'心率维持在140-160之间'}],
      strength: [{name:'阿诺德推举', sets:3, reps:12},{name:'侧平举', sets:3, reps:12, tips:'不要耸肩'},{name:'前平举', sets:3, reps:12},{name:'面拉', sets:3, reps:12}],
      stretch: [{name:'肩部拉伸', duration:'3min'},{name:'三角肌拉伸', duration:'2min'},{name:'全身放松', duration:'5min'}],
      tips: '肩关节是易受伤部位，训练前一定要充分热身',
    },
    5: { // 周五：全身综合
      focus: '全身',
      warmup: [{name:'全身关节激活', duration:'5min'},{name:'动态拉伸', duration:'3min'},{name:'开合跳', duration:'2min'}],
      cardio: [{name:'战绳模拟', duration:'10min', tips:'全身爆发力'},{name:'高抬腿', duration:'5min'}],
      strength: [{name:'波比跳', sets:3, reps:10},{name:'深蹲推举', sets:3, reps:12},{name:'登山者', sets:3, reps:30},{name:'平板支撑', sets:3, reps:'45s'}],
      stretch: [{name:'全身拉伸', duration:'10min'},{name:'泡沫轴放松', duration:'5min'}],
      tips: '周末恢复日：建议做轻度有氧和充分拉伸',
    },
    6: { // 周六：有氧+核心
      focus: '核心',
      warmup: [{name:'核心激活', duration:'5min'},{name:'猫驼式', duration:'3min'}],
      cardio: [{name:'跑步', duration:'30min', tips:'推荐LSD慢跑'},{name:'跳绳', duration:'5min'}],
      strength: [{name:'平板支撑', sets:4, reps:'45s', tips:'身体一条直线'},{name:'俄罗斯转体', sets:3, reps:20},{name:'仰卧举腿', sets:3, reps:15},{name:'鸟狗式', sets:3, reps:12}],
      stretch: [{name:'核心拉伸', duration:'5min'},{name:'脊柱扭转', duration:'5min'}],
      tips: '减脂人群：今日卡路里消耗较大，注意补充水分和电解质',
    },
    7: { // 周日：主动恢复
      focus: '恢复',
      warmup: [{name:'关节活动', duration:'5min'}],
      cardio: [{name:'散步或慢跑', duration:'20min', tips:'心率控制在110-130'}],
      strength: [{name:'瑜伽拜日式', sets:3, reps:5},{name:'猫牛式', duration:'5min'},{name:'婴儿式放松', duration:'3min'}],
      stretch: [{name:'全身深度拉伸', duration:'15min'},{name:'呼吸冥想', duration:'5min'}],
      tips: '主动恢复日：保证7-8小时睡眠，建议补充维生素和矿物质',
    },
  },
  '30-40岁': {
    1: { focus:'胸部+三头', warmup:[{name:'肩关节环绕', duration:'3min'},{name:'弹力带扩胸', duration:'3min'},{name:'快走', duration:'3min'}], cardio:[{name:'慢跑', duration:'20min', tips:'心率130-150'}], strength:[{name:'宽距俯卧撑', sets:3, reps:12},{name:'哑铃卧推', sets:3, reps:12},{name:'臂屈伸', sets:3, reps:10},{name:'三头下压', sets:3, reps:12}], stretch:[{name:'胸部拉伸', duration:'3min'},{name:'三头拉伸', duration:'2min'},{name:'全身放松', duration:'5min'}], tips:'30岁后肌肉每年流失1%，坚持力量训练至关重要' },
    2: { focus:'背部+二头', warmup:[{name:'体转运动', duration:'3min'},{name:'弹力带划船', duration:'3min'},{name:'快走', duration:'3min'}], cardio:[{name:'椭圆机', duration:'20min', tips:'保持稳定配速'}], strength:[{name:'弹力带划船', sets:3, reps:15},{name:'哑铃划船', sets:3, reps:12},{name:'俯身飞鸟', sets:3, reps:12},{name:'哑铃弯举', sets:3, reps:12}], stretch:[{name:'背部拉伸', duration:'3min'},{name:'二头拉伸', duration:'2min'},{name:'全身放松', duration:'5min'}], tips:'多摄入优质蛋白（鸡胸肉、鱼、豆制品），每公斤体重1.2-1.5g/天' },
    3: { focus:'腿部', warmup:[{name:'弓步压腿', duration:'3min'},{name:'空手深蹲', duration:'3min'},{name:'快走', duration:'3min'}], cardio:[{name:'爬楼梯', duration:'15min', tips:'一步两级'},{name:'快走', duration:'10min'}], strength:[{name:'深蹲', sets:3, reps:15, tips:'膝盖与脚尖方向一致'},{name:'弓步蹲', sets:3, reps:12},{name:'臀桥', sets:3, reps:15},{name:'提踵', sets:3, reps:15}], stretch:[{name:'股四头拉伸', duration:'3min'},{name:'小腿拉伸', duration:'2min'},{name:'全身放松', duration:'5min'}], tips:'《中国居民膳食指南》建议成人每日蔬菜300-500g，水果200-350g' },
    4: { focus:'肩部+有氧', warmup:[{name:'肩关节环绕', duration:'3min'},{name:'慢跑', duration:'5min'}], cardio:[{name:'跑步', duration:'25min', tips:'有氧心率区间'}], strength:[{name:'哑铃推举', sets:3, reps:12},{name:'侧平举', sets:3, reps:12},{name:'前平举', sets:3, reps:12},{name:'面拉', sets:3, reps:12}], stretch:[{name:'肩部拉伸', duration:'3min'},{name:'三角肌拉伸', duration:'2min'},{name:'全身放松', duration:'5min'}], tips:'保持每周3-5次运动，每次30-60分钟' },
    5: { focus:'核心+综合', warmup:[{name:'全身激活', duration:'5min'},{name:'开合跳', duration:'3min'}], cardio:[{name:'跳绳', duration:'10min', tips:'每分钟120-140次'},{name:'高抬腿', duration:'5min'}], strength:[{name:'平板支撑', sets:3, reps:'40s', tips:'不要塌腰'},{name:'鸟狗式', sets:3, reps:12},{name:'死虫式', sets:3, reps:10},{name:'臀桥', sets:3, reps:15}], stretch:[{name:'核心拉伸', duration:'5min'},{name:'全身放松', duration:'5min'}], tips:'饮酒适量：男性每日酒精摄入不超过25g，女性不超过15g' },
    6: { focus:'有氧日', warmup:[{name:'关节活动', duration:'5min'},{name:'动态拉伸', duration:'3min'}], cardio:[{name:'慢跑', duration:'30min', tips:'可以尝试变速跑'},{name:'快走', duration:'10min'}], strength:[{name:'自重训练循环', sets:3, reps:'12-15', tips:'俯卧撑-深蹲-平板支撑循环'}], stretch:[{name:'全身拉伸', duration:'10min'},{name:'筋膜放松', duration:'5min'}], tips:'《中国居民膳食指南》推荐每天主动运动6000步' },
    7: { focus:'拉伸恢复', warmup:[{name:'深呼吸', duration:'3min'},{name:'关节活动', duration:'5min'}], cardio:[{name:'散步', duration:'25min', tips:'放松走即可'}], strength:[{name:'瑜伽拉伸序列', duration:'15min'},{name:'太极八段锦', duration:'10min'}], stretch:[{name:'全身深度拉伸', duration:'15min'},{name:'冥想放松', duration:'5min'}], tips:'每周至少测一次体脂和体重，追踪变化趋势' },
  },
  '40-50岁': {
    1: { focus:'胸部', warmup:[{name:'肩环绕', duration:'3min'},{name:'手臂绕环', duration:'2min'},{name:'原地踏步', duration:'3min'}], cardio:[{name:'快走', duration:'25min', tips:'心率120-140'}], strength:[{name:'跪姿俯卧撑', sets:3, reps:10},{name:'弹力带卧推', sets:3, reps:12},{name:'靠墙俯卧撑', sets:3, reps:12}], stretch:[{name:'胸部拉伸', duration:'3min'},{name:'肩部拉伸', duration:'3min'},{name:'全身放松', duration:'4min'}], tips:'40岁后建议每年体检一次，关注血压血脂' },
    2: { focus:'背部', warmup:[{name:'体转', duration:'3min'},{name:'弹力带热身', duration:'3min'},{name:'原地踏步', duration:'3min'}], cardio:[{name:'快走', duration:'25min', tips:'步频加快'}], strength:[{name:'弹力带划船', sets:3, reps:12},{name:'哑铃划船（轻量）', sets:3, reps:12},{name:'超人式', sets:3, reps:10, tips:'强化下背部'}], stretch:[{name:'背部拉伸', duration:'3min'},{name:'腰部放松', duration:'3min'},{name:'全身放松', duration:'4min'}], tips:'增加钙质摄入，预防骨质疏松，每日钙摄入建议800-1000mg' },
    3: { focus:'腿部', warmup:[{name:'弓步压腿', duration:'3min'},{name:'膝部环绕', duration:'2min'},{name:'原地踏步', duration:'3min'}], cardio:[{name:'快走', duration:'25min', tips:'可加入坡度'},{name:'原地踏步', duration:'5min'}], strength:[{name:'靠墙静蹲', sets:3, reps:'30s', tips:'膝盖90度'},{name:'坐姿抬腿', sets:3, reps:12},{name:'臀桥', sets:3, reps:12},{name:'提踵', sets:3, reps:15}], stretch:[{name:'大腿拉伸', duration:'3min'},{name:'小腿拉伸', duration:'3min'},{name:'全身放松', duration:'4min'}], tips:'控制体重在健康BMI范围(18.5-24)，每半年测一次体成分' },
    4: { focus:'核心', warmup:[{name:'核心激活', duration:'5min'},{name:'猫驼式', duration:'3min'}], cardio:[{name:'快走', duration:'30min', tips:'可带上坡路'}], strength:[{name:'平板支撑', sets:3, reps:'30s'},{name:'鸟狗式', sets:3, reps:10},{name:'臀桥', sets:3, reps:12},{name:'死虫式', sets:3, reps:8}], stretch:[{name:'核心拉伸', duration:'5min'},{name:'脊柱放松', duration:'5min'}], tips:'食用油推荐每天25-30g，多用植物油' },
    5: { focus:'上肢综合', warmup:[{name:'肩肘腕活动', duration:'5min'},{name:'弹力带', duration:'3min'}], cardio:[{name:'椭圆机', duration:'25min', tips:'阻力适中'}], strength:[{name:'弹力带推胸', sets:3, reps:12},{name:'弹力带划船', sets:3, reps:12},{name:'弹力带弯举', sets:3, reps:12},{name:'弹力带推举', sets:3, reps:10}], stretch:[{name:'上肢拉伸', duration:'5min'},{name:'肩颈放松', duration:'5min'}], tips:'久坐人群：每45分钟起来活动5分钟' },
    6: { focus:'有氧', warmup:[{name:'快走', duration:'5min'},{name:'关节活动', duration:'3min'}], cardio:[{name:'跑步或快走', duration:'35min', tips:'建议全程有氧心率'}], strength:[{name:'自重训练循环', sets:3, reps:10}], stretch:[{name:'全身拉伸', duration:'10min'},{name:'筋膜放松', duration:'5min'}], tips:'每日盐摄入不超过5g（约一啤酒瓶盖），预防高血压' },
    7: { focus:'恢复', warmup:[{name:'深呼吸', duration:'3min'},{name:'关节活动', duration:'5min'}], cardio:[{name:'散步', duration:'30min', tips:'公园或自然环境为佳'}], strength:[{name:'太极', duration:'15min'},{name:'缓慢拉伸', duration:'10min'}], stretch:[{name:'全身深度拉伸', duration:'10min'},{name:'冥想', duration:'5min'}], tips:'充足睡眠比补剂更重要，建议每晚7-8小时' },
  },
  '50-60岁': {
    1: { focus:'上肢+平衡', warmup:[{name:'深呼吸', duration:'3min'},{name:'肩肘活动', duration:'3min'},{name:'原地踏步', duration:'3min'}], cardio:[{name:'散步', duration:'20min', tips:'心率110-130，以能说话为准'}], strength:[{name:'坐姿弹力带推胸', sets:3, reps:10},{name:'弹力带划船', sets:3, reps:10},{name:'坐姿肩推', sets:3, reps:10}], stretch:[{name:'上肢拉伸', duration:'5min'},{name:'肩颈放松', duration:'5min'}], tips:'平衡训练很重要，每周至少做2次单腿站立练习' },
    2: { focus:'腿部+平衡', warmup:[{name:'关节活动', duration:'5min'},{name:'扶墙站立', duration:'3min'}], cardio:[{name:'散步', duration:'25min', tips:'步幅适中'}], strength:[{name:'坐姿抬腿', sets:3, reps:10},{name:'靠墙静蹲（浅）', sets:3, reps:'20s'},{name:'提踵', sets:3, reps:10},{name:'单腿站立', sets:3, reps:'15s', tips:'扶墙辅助'}], stretch:[{name:'下肢拉伸', duration:'5min'},{name:'腰部放松', duration:'5min'}], tips:'《中国老年人膳食指南》建议每日饮水量1500-1700ml' },
    3: { focus:'核心+平衡', warmup:[{name:'深呼吸', duration:'3min'},{name:'转腰运动', duration:'3min'},{name:'原地踏步', duration:'3min'}], cardio:[{name:'散步', duration:'25min', tips:'可拄手杖增加稳定性'}], strength:[{name:'坐姿核心收紧', sets:3, reps:10},{name:'仰卧抬腿（屈膝）', sets:3, reps:8},{name:'臀桥', sets:3, reps:10},{name:'靠墙站立', duration:'5min'}], stretch:[{name:'核心拉伸', duration:'5min'},{name:'脊柱放松', duration:'5min'}], tips:'补充优质蛋白：鱼、禽、蛋、奶，每日一个鸡蛋' },
    4: { focus:'上肢+呼吸', warmup:[{name:'深呼吸', duration:'5min'},{name:'肩肘活动', duration:'3min'}], cardio:[{name:'散步', duration:'30min', tips:'可分段完成，每次10分钟'}], strength:[{name:'弹力带扩胸', sets:3, reps:10},{name:'坐姿肩外旋', sets:3, reps:10},{name:'手腕活动', duration:'3min'}], stretch:[{name:'上肢拉伸', duration:'5min'},{name:'呼吸放松', duration:'5min'}], tips:'每周至少测量血压1次，控制在140/90以下' },
    5: { focus:'全身活动', warmup:[{name:'关节操', duration:'5min'},{name:'原地踏步', duration:'3min'}], cardio:[{name:'散步', duration:'30min', tips:'走跑结合'}], strength:[{name:'坐姿划船', sets:3, reps:10},{name:'坐姿推胸', sets:3, reps:10},{name:'坐姿腿部伸展', sets:3, reps:10}], stretch:[{name:'全身拉伸', duration:'5min'},{name:'肩颈放松', duration:'5min'}], tips:'保持社交活动，与朋友一起锻炼效果更好' },
    6: { focus:'有氧', warmup:[{name:'关节活动', duration:'5min'},{name:'快走', duration:'5min'}], cardio:[{name:'快走或慢跑', duration:'30min', tips:'以身体舒适为准'}], strength:[{name:'自重大腿强化', sets:3, reps:8}], stretch:[{name:'全身拉伸', duration:'10min'}], tips:'《中国膳食指南》推荐每日食物种类不少于12种' },
    7: { focus:'放松恢复', warmup:[{name:'深呼吸冥想', duration:'5min'},{name:'关节活动', duration:'5min'}], cardio:[{name:'散步', duration:'20min', tips:'公园环境为佳'}], strength:[{name:'八段锦', duration:'15min'},{name:'太极拳', duration:'10min'}], stretch:[{name:'全身拉伸', duration:'10min'},{name:'冥想放松', duration:'5min'}], tips:'定期体检：重点关注骨密度、心血管和血糖指标' },
  },
};

exports.main = async (event) => {
  const { date, ageGroup } = event;

  // 计算星期几（1=周一...7=周日）
  const d = date ? new Date(date) : new Date();
  const dayOfWeek = d.getDay() || 7; // JS: 0=周日, 1=周一... 转成1-7
  
  // 获取营养数据（按餐别去重）
  let nutritionTotal = { cal: 0, protein: 0, fat: 0, carbs: 0 };
  try {
    if (date) {
      const res = await db.collection('menu_items').where({ date }).get();
      let items = res.data || [];
      // 同餐别同菜名去重
      const catSeen = {};
      items = items.filter(i => {
        const cat = i.category || 'other';
        if (!catSeen[cat]) catSeen[cat] = new Set();
        const key = i.name;
        if (catSeen[cat].has(key)) return false;
        catSeen[cat].add(key);
        return true;
      });
      if (items.length > 0) {
        nutritionTotal = {
          cal: Math.round(items.reduce((s, i) => s + (i.calories || 0), 0)),
          protein: Math.round(items.reduce((s, i) => s + (i.protein || 0), 0) * 100) / 100,
          fat: Math.round(items.reduce((s, i) => s + (i.fat || 0), 0) * 100) / 100,
          carbs: Math.round(items.reduce((s, i) => s + (i.carbs || 0), 0) * 100) / 100,
        };
      }
    }
  } catch (e) { /* 无营养数据时不报错 */ }

  // 选择年龄组计划
  const agePlans = WEEKLY_PLANS[ageGroup] || WEEKLY_PLANS['30-40岁'];
  const todayPlan = agePlans[dayOfWeek] || agePlans[1];
  
  // 强度评估
  const cal = nutritionTotal.cal || 2000;
  let intensity = '中';
  if (cal > 2500) intensity = '高';
  else if (cal < 1500) intensity = '低';

  // 根据营养数据微调建议
  let analysis = `今日摄入${cal}kcal，${intensity}强度训练`;
  if (nutritionTotal.protein < 50) analysis += '。建议增加蛋白质摄入（鱼、禽、蛋、奶）';
  else if (nutritionTotal.protein > 120) analysis += '。蛋白质充足，注意适量';

  return {
    code: 0,
    data: {
      nutritionTotal,
      plan: {
        intensity,
        duration: 45,
        analysis,
        focus: todayPlan.focus,
        ...todayPlan,
      },
      message: '',
    },
  };
};
