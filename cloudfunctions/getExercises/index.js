const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// 完整动作库（含文字介绍和视频）
const EXERCISE_LIBRARY = [
  // === 胸部 ===
  { name: '标准俯卧撑', category: '胸', difficulty: 2, sets: '3x12', 
    description: '双手撑地与肩同宽，身体保持直线，下降至胸部接近地面后推起。锻炼胸大肌、三角肌前束和三头肌。',
    tips: '核心收紧，避免塌腰。肘部与身体呈45度，不要过度外展。',
    targetMuscles: '胸大肌、三角肌前束、肱三头肌',
    commonMistakes: '塌腰、肘部过度外展、耸肩',
    videoUrl: '' },
  { name: '上斜俯卧撑', category: '胸', difficulty: 2, sets: '3x12',
    description: '双手撑在凳子或台阶上，身体呈斜线，下降至胸部接近支撑面。对上胸刺激更明显。',
    tips: '支撑面越高难度越低，可从高到低渐进。',
    targetMuscles: '胸大肌上部、三角肌前束',
    commonMistakes: '臀部过高、肘部外展过大',
    videoUrl: '' },
  { name: '哑铃卧推', category: '胸', difficulty: 3, sets: '3x12',
    description: '仰卧在平凳上，双手持哑铃于胸侧，向上推至手臂伸直，缓慢下降。全面刺激胸大肌。',
    tips: '下降时肘部低于肩部水平线，感受胸肌拉伸。',
    targetMuscles: '胸大肌、三角肌前束、肱三头肌',
    commonMistakes: '肩胛骨未收紧、推举路径不一致',
    videoUrl: '' },
  { name: '弹力带扩胸', category: '胸', difficulty: 1, sets: '3x15',
    description: '双手持弹力带于胸前，向两侧拉开至手臂完全伸展，感受胸部挤压感。适合热身和居家训练。',
    tips: '保持肘部微屈，专注于胸肌收缩。',
    targetMuscles: '胸大肌、三角肌前束',
    commonMistakes: '肘部锁定、动作过快',
    videoUrl: '' },

  // === 背部 ===
  { name: '引体向上', category: '背', difficulty: 4, sets: '3x8',
    description: '正手握杠，握距略宽于肩，身体悬垂。背阔肌发力将身体拉至下巴过杠，缓慢下降。',
    tips: '初学者可先用弹力带辅助或做负重下拉。启动时肩胛骨先收紧。',
    targetMuscles: '背阔肌、大圆肌、肱二头肌',
    commonMistakes: '借力摆荡、不完全下放、耸肩',
    videoUrl: '' },
  { name: '哑铃划船', category: '背', difficulty: 3, sets: '3x12',
    description: '单腿跪在凳上，同侧手支撑。另一手持哑铃，背部发力将哑铃拉至髋部，肘部贴身体。',
    tips: '不要靠手臂力量拉，感受背部挤压。顶峰收缩1秒。',
    targetMuscles: '背阔肌、斜方肌中束、菱形肌',
    commonMistakes: '身体旋转借力、肘部外展',
    videoUrl: '' },
  { name: '弹力带划船', category: '背', difficulty: 1, sets: '3x15',
    description: '坐姿或站姿，双手持弹力带，肩胛后缩将弹力带拉向腹部。模拟划船动作。',
    tips: '适合家庭训练，注意髋部微屈保持稳定。',
    targetMuscles: '背阔肌、斜方肌、三角肌后束',
    commonMistakes: '含胸驼背、手臂代偿过多',
    videoUrl: '' },
  { name: '超人式', category: '背', difficulty: 1, sets: '3x10',
    description: '俯卧在垫子上，双臂前伸。同时抬起手臂和腿部，形成超人飞行姿势，感受下背部发力。',
    tips: '保持颈部中立，不要过度抬头。上下各停留1秒。',
    targetMuscles: '竖脊肌、臀大肌、斜方肌',
    commonMistakes: '头部后仰、动作幅度过小',
    videoUrl: '' },

  // === 腿部 ===
  { name: '深蹲', category: '腿', difficulty: 2, sets: '3x15',
    description: '双脚与肩同宽，脚尖微外展。屈髋屈膝下蹲至大腿与地面平行，站起时膝盖不完全锁定。',
    tips: '膝盖与脚尖方向一致，重心在脚掌中部。背部挺直。',
    targetMuscles: '股四头肌、臀大肌、腘绳肌',
    commonMistakes: '膝盖内扣、重心前移、弯腰',
    videoUrl: '' },
  { name: '弓步蹲', category: '腿', difficulty: 2, sets: '3x12',
    description: '向前跨一大步，屈膝下蹲至前侧大腿与地面平行，后侧膝盖接近地面。两腿交替进行。',
    tips: '躯干保持直立，前膝不超过脚尖。',
    targetMuscles: '股四头肌、臀大肌、腘绳肌',
    commonMistakes: '身体前倾、步幅过小',
    videoUrl: '' },
  { name: '臀桥', category: '腿', difficulty: 1, sets: '3x15',
    description: '仰卧屈膝，双脚踩地。臀大肌发力将髋部向上顶起至躯干与大腿成直线，顶峰收缩2秒。',
    tips: '双脚距离臀部约一脚长。可在腹部放负重增加难度。',
    targetMuscles: '臀大肌、腘绳肌、核心肌群',
    commonMistakes: '过度挺腰而非用臀发力、脚跟抬起',
    videoUrl: '' },
  { name: '靠墙静蹲', category: '腿', difficulty: 2, sets: '3x30s',
    description: '背靠墙壁，双脚前伸约一脚距离。沿墙壁向下滑动至大腿与地面平行，保持不动。',
    tips: '老年人做浅蹲即可。可单手扶墙保持稳定。',
    targetMuscles: '股四头肌、臀大肌',
    commonMistakes: '膝盖超过脚尖、大腿未平行',
    videoUrl: '' },
  { name: '提踵', category: '腿', difficulty: 1, sets: '3x20',
    description: '站立位，双脚与肩同宽。缓慢抬起脚跟至最高点，感受小腿收缩，再缓慢放下。',
    tips: '可在台阶边做，增加下放幅度。单腿做增加难度。',
    targetMuscles: '腓肠肌、比目鱼肌',
    commonMistakes: '动作过快、不全幅运动',
    videoUrl: '' },

  // === 肩部 ===
  { name: '哑铃推举', category: '肩', difficulty: 3, sets: '3x12',
    description: '坐姿或站姿，双手持哑铃于肩上。向上推至手臂伸直，缓慢下降至肩部高度。',
    tips: '核心收紧避免腰部代偿。可在凳上做减少借力。',
    targetMuscles: '三角肌前中束、斜方肌',
    commonMistakes: '耸肩借力、腰部过度反弓',
    videoUrl: '' },
  { name: '侧平举', category: '肩', difficulty: 2, sets: '3x12',
    description: '站立，双手持哑铃于身体两侧。肘部微屈，三角肌中束发力将双臂向两侧抬起至肩高。',
    tips: '这是孤立动作，重量不用太大。感受肩部燃烧感。',
    targetMuscles: '三角肌中束',
    commonMistakes: '耸肩代偿、身体晃动、肘部锁定',
    videoUrl: '' },
  { name: '面拉', category: '肩', difficulty: 2, sets: '3x12',
    description: '双手持弹力带或绳索，水平拉向面部方向，肘部向两侧打开，感受肩后束和上背部收缩。',
    tips: '最佳肩部健康动作之一。每周做2-3次可改善圆肩驼背。',
    targetMuscles: '三角肌后束、斜方肌中束、菱形肌',
    commonMistakes: '肘部下垂、重量过大',
    videoUrl: '' },

  // === 核心 ===
  { name: '平板支撑', category: '核心', difficulty: 2, sets: '3x30s',
    description: '前臂和脚尖撑地，身体呈一条直线。核心收紧，保持髋部不塌不翘。',
    tips: '不要憋气，正常呼吸。可将膝盖落地降低难度。',
    targetMuscles: '腹横肌、腹直肌、竖脊肌',
    commonMistakes: '塌腰、臀部过高、抬头',
    videoUrl: '' },
  { name: '鸟狗式', category: '核心', difficulty: 2, sets: '3x12',
    description: '四足跪姿，同时抬起对侧手臂和腿至水平，保持躯干稳定不旋转，交替进行。',
    tips: '每一侧停留2秒再换边。核心始终保持收紧。',
    targetMuscles: '腹横肌、多裂肌、臀大肌',
    commonMistakes: '身体晃动、过度抬高、憋气',
    videoUrl: '' },
  { name: '俄罗斯转体', category: '核心', difficulty: 2, sets: '3x20',
    description: '坐姿屈膝，双脚离地。躯干后倾约45度，双手握拳左右旋转，感受腹斜肌发力。',
    tips: '保持下背部挺直，双脚可着地降低难度。',
    targetMuscles: '腹斜肌、腹直肌、髋屈肌',
    commonMistakes: '用惯性甩臂、含胸驼背',
    videoUrl: '' },
  { name: '仰卧举腿', category: '核心', difficulty: 3, sets: '3x15',
    description: '仰卧平躺，双手置于体侧。核心发力将双腿抬至垂直，缓慢下放至接近地面但不触碰。',
    tips: '下背部贴地。如果腰不舒服可屈膝做。',
    targetMuscles: '腹直肌下部、髋屈肌',
    commonMistakes: '腰部离地、速度太快、脖子紧张',
    videoUrl: '' },

  // === 有氧 ===
  { name: '慢跑', category: '有氧', difficulty: 1, sets: '30min',
    description: '保持匀速慢跑，心率控制在130-150次/分。建议每周3-5次。',
    tips: '前5分钟快走热身，后5分钟慢走冷身。选择软地面减少关节冲击。',
    targetMuscles: '全身主要肌群',
    commonMistakes: '步幅过大、脚跟着地过重、手臂横向摆动',
    videoUrl: '' },
  { name: '高抬腿', category: '有氧', difficulty: 2, sets: '5min',
    description: '原地跑动，大腿抬至与地面平行，双臂配合摆动。快速交替进行。',
    tips: '保持核心收紧，前脚掌着地。每组30秒，做5组。',
    targetMuscles: '髋屈肌、股四头肌、核心',
    commonMistakes: '身体后仰、膝盖锁死',
    videoUrl: '' },
  { name: '开合跳', category: '有氧', difficulty: 1, sets: '3min',
    description: '站立姿势跳起，双腿向外打开同时双手过头击掌，落地时双脚并拢双臂放下。',
    tips: '注意落地缓冲，前脚掌着地。可作为HIIT穿插动作。',
    targetMuscles: '全身协调、核心稳定肌群',
    commonMistakes: '落地过重、核心松散',
    videoUrl: '' },

  // === 拉伸 ===
  { name: '全身拉伸', category: '拉伸', difficulty: 1, sets: '15min',
    description: '依次拉伸颈部、肩部、背部、胸部、大腿前后侧、小腿。每个动作保持15-30秒。',
    tips: '拉伸时不要弹震，保持自然呼吸。训练后立即进行。',
    targetMuscles: '全身主要肌群',
    commonMistakes: '弹震式拉伸、憋气、过度拉伸',
    videoUrl: '' },
  { name: '猫牛式', category: '拉伸', difficulty: 1, sets: '10次',
    description: '四足跪姿，吸气时塌腰抬头（牛式），呼气时弓背低头（猫式）。缓慢交替。',
    tips: '配合呼吸节奏，感受脊柱逐节活动。改善脊柱灵活性。',
    targetMuscles: '脊柱周围深层肌群',
    commonMistakes: '动作过快、幅度不足',
    videoUrl: '' },
];

exports.main = async (event) => {
  const { category, id } = event;

  try {
    // 先尝试从数据库获取
    let query = {};
    if (id) query._id = id;
    else if (category) query.category = category;
    
    const res = await db.collection('exercises').where(query).limit(100).get();
    if (res.data && res.data.length > 0) {
      return { code: 0, data: res.data };
    }
  } catch (e) { /* 数据库没有则返回内置库 */ }

  // 返回内置动作库
  let exercises = EXERCISE_LIBRARY;
  if (category) {
    exercises = exercises.filter(e => e.category === category);
  }

  return { code: 0, data: exercises };
};
