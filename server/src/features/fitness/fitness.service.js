const { PrismaClient } = require('@prisma/client');
const config = require('../../config');
const prisma = new PrismaClient();

/** 内置健身动作库 */
const BUILTIN_EXERCISES = [
  { name: '杠铃卧推', category: '胸', muscleGroup: '胸大肌', equipment: '杠铃', difficulty: 2, tips: '收紧肩胛骨,下落至胸口,推起不锁死肘关节' },
  { name: '哑铃飞鸟', category: '胸', muscleGroup: '胸大肌', equipment: '哑铃', difficulty: 2, tips: '保持微屈肘,感受胸肌拉伸和收缩' },
  { name: '俯卧撑', category: '胸', muscleGroup: '胸大肌/肱三头肌', equipment: '无', difficulty: 1, tips: '身体一条直线,下落至胸口触地' },
  { name: '引体向上', category: '背', muscleGroup: '背阔肌', equipment: '单杠', difficulty: 3, tips: '正握宽距,拉到下巴过杠' },
  { name: '哑铃划船', category: '背', muscleGroup: '背阔肌', equipment: '哑铃', difficulty: 2, tips: '单膝跪凳,背部发力拉向腹部' },
  { name: '杠铃深蹲', category: '腿', muscleGroup: '股四头肌/臀大肌', equipment: '杠铃', difficulty: 2, tips: '膝盖方向与脚尖一致,蹲至大腿平行地面' },
  { name: '哑铃箭步蹲', category: '腿', muscleGroup: '股四头肌/臀大肌', equipment: '哑铃', difficulty: 1, tips: '前后腿各90度,前膝不超过脚尖' },
  { name: '哑铃推举', category: '肩', muscleGroup: '三角肌', equipment: '哑铃', difficulty: 2, tips: '坐直,推起至头顶但不锁死' },
  { name: '侧平举', category: '肩', muscleGroup: '三角肌中束', equipment: '哑铃', difficulty: 1, tips: '微屈肘,抬至与肩同高,控制下落' },
  { name: '杠铃弯举', category: '手臂', muscleGroup: '肱二头肌', equipment: '杠铃', difficulty: 1, tips: '大臂固定,仅前臂活动' },
  { name: '窄距卧推', category: '手臂', muscleGroup: '肱三头肌', equipment: '杠铃', difficulty: 2, tips: '握距与肩同宽,下落到胸口' },
  { name: '平板支撑', category: '核心', muscleGroup: '腹横肌', equipment: '无', difficulty: 1, tips: '身体一条直线,收紧腹部,保持呼吸' },
  { name: '俄罗斯转体', category: '核心', muscleGroup: '腹斜肌', equipment: '无', difficulty: 1, tips: '坐姿后仰,双手左右转体触地' },
  { name: '跑步', category: '有氧', muscleGroup: '全身', equipment: '无', difficulty: 1, tips: '保持匀速,心率在最大心率60-80%' },
  { name: '跳绳', category: '有氧', muscleGroup: '全身', equipment: '跳绳', difficulty: 1, tips: '前脚掌落地,膝盖微屈缓冲' },
  { name: '开合跳', category: '有氧', muscleGroup: '全身', equipment: '无', difficulty: 1, tips: '手脚协调,保持节奏' },
];

/** 初始化动作库 */
async function seedExercises() {
  const count = await prisma.exercise.count();
  if (count > 0) return;
  await prisma.exercise.createMany({ data: BUILTIN_EXERCISES.map(e => ({ ...e, tips: JSON.stringify([e.tips]) })) });
}
seedExercises();

const fitnessService = {
  async listExercises(category) {
    const where = category ? { category } : {};
    return prisma.exercise.findMany({ where });
  },

  async getExercise(id) {
    return prisma.exercise.findUnique({ where: { id } });
  },

  /** AI 教练对话 (SSE) */
  async coachChat(messages, userContext, res) {
    const systemPrompt = `你是一个专业的健身教练。根据以下用户数据提供个性化的训练建议、动作指导和饮食建议。

用户身体数据: ${JSON.stringify(userContext.bodyInfo || '未知')}
用户目标: ${userContext.goal || '减脂增肌'}
训练水平: ${userContext.level || '初级'}

回复要求:
- 专业但不生硬，像真正教练一样交流
- 每次提供可操作的具体建议
- 如果用户问动作，描述具体步骤和注意事项
- 如果问饮食，结合之前食堂数据分析
- 保持回复简洁，200字以内`;

    try {
      const response = await fetch(`${config.deepseekBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.deepseekApiKey}` },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'system', content: systemPrompt }, ...messages],
          stream: true,
          temperature: 0.7,
          max_tokens: 500,
        }),
      });

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]') continue;
            try {
              const json = JSON.parse(data);
              const content = json.choices?.[0]?.delta?.content;
              if (content) {
                res.write(`data: ${JSON.stringify({ content })}\n\n`);
              }
            } catch (e) { /* skip parse errors */ }
          }
        }
      }
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (e) {
      res.write(`data: ${JSON.stringify({ error: 'AI服务暂时不可用' })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  },
};

module.exports = fitnessService;
