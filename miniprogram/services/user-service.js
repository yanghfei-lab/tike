const app = getApp();

module.exports = {
  login: async (openId, wxUserInfo) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({ name: 'login', data: { action: 'login', data: wxUserInfo } });
      return { data: r.result.data };
    }
    const { request } = require('../utils/request');
    return request({ url: '/api/user/login', method: 'POST', data: { openId, wxUserInfo } });
  },

  getProfile: async (openId) => {
    if (app.globalData.cloudEnv) {
      const db = wx.cloud.database();
      const r = await db.collection('users').where({ openId }).get();
      return { data: r.data[0] || null };
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/user/profile/${openId}` });
  },

  updateProfile: async (openId, data) => {
    if (app.globalData.cloudEnv) {
      await wx.cloud.callFunction({ name: 'login', data: { action: 'updateProfile', data } });
      return { data: null };
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/user/profile/${openId}`, method: 'PUT', data });
  },

  getMembers: async () => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({ name: 'login', data: { action: 'getMembers' } });
      return { data: r.result.data };
    }
    const { request } = require('../utils/request');
    return request({ url: '/api/user/members' });
  },
};
