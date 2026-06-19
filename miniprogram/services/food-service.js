const { BASE_URL } = require('../utils/request');
const app = getApp();

/** 调用云函数或降级本地 */
async function cloud(name, data) {
  if (app.globalData.cloudEnv) {
    const r = await wx.cloud.callFunction({ name, data });
    return r.result;
  }
  return null;
}

module.exports = {
  /** 获取菜谱列表 */
  getMenus: async () => {
    const r = await cloud('getMenus');
    if (r) return r;
    const { request } = require('../utils/request');
    return request({ url: '/api/menus' });
  },

  /** 获取某日菜单 */
  getDay: async (date) => {
    const r = await cloud('getDayMenu', { date });
    if (r?.code === 0) return { data: r.data };
    const { request } = require('../utils/request');
    return request({ url: `/api/menus/day/${date}` });
  },

  /** 上传Excel菜谱（云开发优先） */
  uploadMenu: async (filePath) => {
    if (app.globalData.cloudEnv) {
      // 直接读文件内容 base64 传给云函数（跳过 uploadFile 避免超时）
      try {
        const fs = wx.getFileSystemManager();
        const base64Data = fs.readFileSync(filePath, 'base64');
        const r = await wx.cloud.callFunction({
          name: 'parseMenu',
          data: { fileData: base64Data },
        });
        return r.result;
      } catch (e) {
        console.error('Direct parse failed, fallback to upload:', e);
      }
      // 回退方案：云上传+下载
      const { fileID } = await wx.cloud.uploadFile({
        cloudPath: `menus/${Date.now()}.xls`,
        filePath,
      });
      const r = await wx.cloud.callFunction({
        name: 'parseMenu',
        data: { fileID },
      });
      return r.result;
    }
    // 本地降级
    const { request } = require('../utils/request');
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${BASE_URL}/api/menus/upload`, filePath, name: 'file',
        success(r) { try { resolve(JSON.parse(r.data)); } catch(e) { reject(e); } },
        fail: reject,
      });
    });
  },

  /** 选餐 */
  selectMeal: async (openId, date, mealType, itemIds) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({
        name: 'selectMeal',
        data: { openId, date, mealType, itemIds },
      });
      return r.result;
    }
    const { request } = require('../utils/request');
    return request({ url: '/api/meals/select', method: 'POST', data: { openId, date, mealType, itemIds } });
  },
  getDayMeals: async (openId, date) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({
        name: 'getDayMeals',
        data: { openId, date },
      });
      return r.result;
    }
    const { request } = require('../utils/request');
    return request({ url: `/api/meals/${openId}/${date}` });
  },

  /** 照片上传 */
  uploadPhoto: (filePath) => new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${BASE_URL}/api/food/upload-photo`, filePath, name: 'photo',
      success(r) { try { resolve(JSON.parse(r.data)); } catch(e) { reject(e); } },
      fail: reject,
    });
  }),

  /** AI识别（base64） */
  recognize: async (imageBase64) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({ name: 'recognizeFood', data: { imageBase64 } });
      if (r.result?.code === 0) return r.result.data; // 拍平：直接返回 { success, dishes, totalNutrition }
    }
    const { request } = require('../utils/request');
    return request({ url: '/api/food/recognize', method: 'POST', data: { imageBase64 } });
  },

  /** AI识别（云存储 fileID，适合大图） */
  recognizeByFileId: async (fileID) => {
    if (app.globalData.cloudEnv) {
      const r = await wx.cloud.callFunction({ name: 'recognizeFood', data: { fileID } });
      if (r.result?.code === 0) return r.result.data;
    }
    return { success: false, message: '云函数模式不可用' };
  },

  /** 营养计算 */
  calcNutrition: (foods) => {
    const { request } = require('../utils/request');
    return request({ url: '/api/food/nutrition', method: 'POST', data: { foods } });
  },

  /** AI建议（云函数优先） */
  getAdvice: async (data) => {
    const r = await cloud('generateAdvice', data);
    if (r?.code === 0) return { data: { advice: r.data.dietAdvice } };
    const { request } = require('../utils/request');
    return request({ url: '/api/food/advice', method: 'POST', data });
  },

  /** AI推荐今日搭配 */
  recommendMeals: async (date) => {
    const r = await cloud('recommendMeals', { date });
    return r;
  },
};
