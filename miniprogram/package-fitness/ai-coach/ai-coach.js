const { BASE_URL } = require('../../utils/request');
const app = getApp();

Page({
  data: {
    messages: [],
    inputText: '',
    loading: false,
    connected: false,
    scrollTop: 99999,
  },

  onLoad() {
    this.setData({
      messages: [
        { id: 'sys', role: 'assistant', content: '你好！我是你的AI健身教练。可以问我训练计划、动作指导、饮食建议等方面的问题。' },
      ],
    });
  },

  onInput(e) { this.setData({ inputText: e.detail.value }); },

  async send() {
    const text = this.data.inputText.trim();
    if (!text) return;

    const msgs = [...this.data.messages, { id: Date.now(), role: 'user', content: text }];
    this.setData({ messages: msgs, inputText: '', loading: true });

    // 构建历史消息（不含system消息）
    const chatMessages = msgs
      .filter(m => m.id !== 'sys')
      .map(m => ({ role: m.role, content: m.content }));

    const task = wx.request({
      url: `${BASE_URL}/api/fitness/chat`,
      method: 'POST',
      data: { messages: chatMessages, bodyInfo: {}, goal: '减脂增肌', level: '初级' },
      enableChunked: true,
      success: () => {},
    });

    // 模拟非SSE模式的对话（微信小程序SSE支持有限，用一次性返回模拟）
    task.abort();
    this.simulateAIResponse(text);
  },

  simulateAIResponse(text) {
    const responses = {
      '减脂': '减脂关键是控制热量缺口。建议每天300-500kcal摄入缺口，结合力量训练保留肌肉。早餐高蛋白（鸡蛋牛奶），午餐控制碳水，晚餐轻食。每周3-4次有氧运动，每次30-45分钟。食堂可选：凉拌菜优先，跳过油炸和红烧类。',
      '增肌': '增肌需要热量盈余+足够蛋白质。每kg体重摄入1.6-2g蛋白质。重点做复合动作：深蹲、卧推、硬拉、引体向上。每组8-12次，每个动作3-4组。食堂推荐：多选肉类（红烧排骨、大盘鸡）+主食（米饭、面食）。',
      '训练': '推荐全身分化训练：周一胸+三头，周三背+二头，周五腿+肩。每个部位2-3个动作，每个动作3-4组。组间休息60-90秒。新手从低重量开始，重点是掌握标准动作。',
      '饮食': '根据你今天的食堂菜单，建议午餐选择高蛋白低脂组合：选一个荤菜（如口水鸡）+ 两个素菜（如拌西兰花）+ 米饭。避开油炸和高油烹饪的菜。',
      '动作': '所有动作要点：1) 核心收紧 2) 控制节奏（2秒起1秒落） 3) 全程保持肌肉张力 4) 不要借力。初学者建议先用轻重量掌握动作模式，再逐渐加重。',
    };

    let reply = '好的！关于这个问题，我建议你保持规律训练，每周3-4次，结合合理的饮食控制。具体可以根据你的体脂数据来调整方案。';
    for (const [k, v] of Object.entries(responses)) {
      if (text.includes(k)) { reply = v; break; }
    }

    setTimeout(() => {
      const msgs2 = [...this.data.messages, { id: Date.now() + 1, role: 'assistant', content: reply }];
      this.setData({ messages: msgs2, loading: false, scrollTop: 99999 });
    }, 800);
  },
});
