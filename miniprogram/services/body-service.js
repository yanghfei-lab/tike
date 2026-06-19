const app = getApp();

module.exports = {
  /** 保存体脂记录（云函数优先） */
  upsert: async (openId, data) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({ name: 'saveBodyRecord', data });
      return { data: r.result.data };
    }
    const { request } = require('../utils/request');
    return request({ url: '/api/body/metrics', method: 'POST', data: { openId, ...data } });
  },

  /** 记录列表 */
  list: async (openId, limit = 30) => {
    if (app.globalData.cloudEnv) {
      const db = wx.cloud.database();
      const r = await db.collection('body_records')
        .where({ openId })
        .orderBy('recordedAt', 'desc')
        .limit(limit).get();
      return { data: r.data };
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/body/metrics/${openId}?limit=${limit}` });
  },

  /** 趋势数据 */
  trend: async (openId, period = 'month') => {
    if (app.globalData.cloudEnv) {
      const db = wx.cloud.database();
      const r = await db.collection('body_records')
        .where({ openId })
        .orderBy('recordedAt', 'asc')
        .limit(30).get();
      return { data: r.data };
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/body/trend/${openId}?period=${period}` });
  },

  /** 删除记录 */
  deleteRecord: async (id) => {
    if (app.globalData.cloudEnv) {
      const db = wx.cloud.database();
      await db.collection('body_records').doc(id).remove();
      return {};
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/body/metrics/${id}`, method: 'DELETE' });
  },
};
