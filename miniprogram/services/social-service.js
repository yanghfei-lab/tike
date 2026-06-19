const app = getApp();

module.exports = {
  /** 获取健身圈动态 */
  getFeed: async (page = 1, openId) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({ name: 'getFeed', data: { page } });
      return { data: r.result.data?.list || [] };
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/social/feed?page=${page}&size=20&openId=${openId}` });
  },

  /** 发布动态 */
  createPost: async (data) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({ name: 'createPost', data });
      return { data: r.result.data };
    }
    const { request } = require('../utils/request');
    return request({ url: '/api/social/posts', method: 'POST', data });
  },

  /** 点赞 */
  toggleLike: async (postId, openId) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({ name: 'toggleLike', data: { postId } });
      return { data: r.result.data };
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/social/posts/${postId}/like`, method: 'POST', data: { openId } });
  },

  getPost: (id) => {
    const { request } = require('../utils/request');
    return request({ url: `/api/social/posts/${id}` });
  },
  comment: (postId, openId, nickname, content) => {
    const { request } = require('../utils/request');
    return request({ url: `/api/social/posts/${postId}/comment`, method: 'POST', data: { openId, nickname, content } });
  },
  getTodayCheckin: (openId) => {
    const { request } = require('../utils/request');
    return request({ url: `/api/social/checkin/${openId}/today` });
  },
  getCheckinHistory: (openId) => {
    const { request } = require('../utils/request');
    return request({ url: `/api/social/checkin/${openId}/history` });
  },
  deletePost: (id, openId) => {
    const { request } = require('../utils/request');
    return request({ url: `/api/social/posts/${id}`, method: 'DELETE', data: { openId } });
  },
};
