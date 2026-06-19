const app = getApp();

module.exports = {
  getExercises: async (category) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({
        name: 'getExercises',
        data: { category: category || '' },
      });
      return r.result;
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/fitness/exercises${category ? '?category=' + category : ''}` });
  },
  getExercise: async (id) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({
        name: 'getExercises',
        data: { id },
      });
      return r.result;
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/fitness/exercises/${id}` });
  },
  coachChat: async (messages, bodyInfo, goal, level) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({
        name: 'generateAdvice',
        data: { messages, bodyInfo, goal, level },
      });
      return r.result;
    }
    const { request } = require('../utils/request');
    return request({ url: '/api/fitness/chat', method: 'POST', data: { messages, bodyInfo, goal, level } });
  },
  getDailyPlan: async (date, ageGroup) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({
        name: 'getDailyPlan',
        data: { date, ageGroup },
      });
      return r.result;
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/fitness/daily-plan/${date}${ageGroup ? '?ageGroup=' + encodeURIComponent(ageGroup) : ''}` });
  },
};