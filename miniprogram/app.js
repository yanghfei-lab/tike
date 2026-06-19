const { request } = require('./utils/request');
const { useCloud, CLOUD_ENV } = require('./utils/config');

// 初始化云开发
if (useCloud && CLOUD_ENV) {
  wx.cloud.init({ env: CLOUD_ENV });
}

App({
  globalData: { user: null, openId: '', cloudEnv: useCloud ? CLOUD_ENV : '', privacyAgreed: false, privacyResolve: null },

  onLaunch() {
    // 隐私授权监听（微信小程序2023年新规）
    if (wx.onNeedPrivacyAuthorization) {
      wx.onNeedPrivacyAuthorization((resolve) => {
        if (wx.getStorageSync('privacyAgreed')) {
          this.globalData.privacyAgreed = true;
          resolve({ buttonId: 'agree-btn', event: 'agree' });
          return;
        }
        // 保存 resolve 供隐私页面调用
        this.globalData.privacyResolve = resolve;
        wx.navigateTo({ url: '/pages/privacy/privacy' });
      });
    }
    this.autoLogin();
  },
  getOpenId() { return this.globalData.openId || ''; },
  getUser() { return this.globalData.user; },

  /** 统一调用：优先云函数 */
  async call(name, data = {}) {
    if (useCloud && CLOUD_ENV) {
      try {
        const r = await wx.cloud.callFunction({ name, data });
        if (r.result && r.result.code === 0) return r.result;
        throw new Error(r.result?.message || '云函数调用失败');
      } catch (e) {
        // 降级到本地
        return this.localCall(name, data);
      }
    }
    return this.localCall(name, data);
  },

  /** 本地后端调用 */
  async localCall(name, data) {
    const endpoints = {
      login: ['POST', '/api/user/login'],
      getDayMenu: ['GET', '/api/menus/day'],
    };
    const ep = endpoints[name];
    if (!ep) return { code: -1, message: '不可用' };
    const config = require('./utils/config');
    const req = require('./utils/request');
    const url = ep[1] + (name === 'getDayMenu' ? '/' + data.date : '');
    try {
      const r = await req.request({ url, method: ep[0], data });
      return { code: 0, data: r.data };
    } catch (e) {
      return { code: -1, message: e.message || '请求失败' };
    }
  },

  async autoLogin() {
    if (!useCloud || !CLOUD_ENV) {
      // 本地模式：直接设置默认用户
      this.globalData.openId = 'test_001';
      this.globalData.user = { openId: 'test_001', nickName: '测试用户' };
      return;
    }
    try {
      // 云函数模式：云端自动获取 OPENID
      const r = await this.call('login', {});
      if (r.code === 0) {
        this.globalData.user = r.data.user || r.data;
        this.globalData.openId = r.data.openId || this.globalData.user?.openId || '';
      }
    } catch (e) {
      console.warn('自动登录失败', e);
    }
  },
});
