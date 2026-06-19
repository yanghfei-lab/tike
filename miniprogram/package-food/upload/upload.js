const foodService = require('../../services/food-service');

Page({
  data: { result: null, uploading: false, errorMsg: '' },

  /** 从聊天选择Excel文件上传 */
  async chooseExcel() {
    this.setData({ errorMsg: '', result: null });

    // 方案A: wx.chooseMessageFile (真机可用)
    try {
      const res = await new Promise((resolve, reject) => {
        wx.chooseMessageFile({ count: 1, type: 'file', extension: ['xls', 'xlsx'], success: resolve, fail: reject });
      });
      await this.uploadFile(res.tempFiles[0].path);
      return;
    } catch (e) {
      console.log('chooseMessageFile 不支持，尝试其他方式');
    }

    // 方案B: 开发工具中提示从后端已上传的文件导入
    this.showDevImportOptions();
  },

  /** 开发环境导入选项 */
  showDevImportOptions() {
    wx.showActionSheet({
      itemList: ['从微信聊天选择文件', '从服务器已有文件导入（测试）'],
      success: async (res) => {
        if (res.tapIndex === 0) {
          // 再次尝试 chooseMessageFile
          try {
            const r = await new Promise((resolve, reject) => {
              wx.chooseMessageFile({ count: 1, type: 'file', extension: ['xls', 'xlsx'], success: resolve, fail: reject });
            });
            await this.uploadFile(r.tempFiles[0].path);
          } catch (e2) {
            wx.showToast({ title: '请从微信聊天选择.xls文件', icon: 'none', duration: 2500 });
          }
        } else if (res.tapIndex === 1) {
          // 从服务器已有文件导入
          this.importFromServer();
        }
      },
    });
  },

  /** 从服务器已存在的上传目录中导入（测试用） */
  importFromServer() {
    wx.showActionSheet({
      itemList: ['导入 5.25 菜谱（测试）', '查看所有已导入菜单'],
      success: async (res) => {
        if (res.tapIndex === 0) {
          this.importDay('2026-05-25');
        } else {
          wx.navigateBack();
          const pages = getCurrentPages();
          const foodPage = pages[pages.length - 2];
          if (foodPage) foodPage.loadMenus?.();
        }
      },
    });
  },

  async importDay(date) {
    try {
      wx.showLoading({ title: '加载中...' });
      const res = await foodService.getDay(date);
      wx.hideLoading();
      if (res.data) {
        this.setData({
          result: { title: `菜单 ${date}`, startDate: date, endDate: date, days: [res.data] },
        });
        wx.showToast({ title: '已加载当日菜单' });
      }
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '加载失败，请确认菜谱已入库', icon: 'none' });
    }
  },

  /** 上传文件 */
  async uploadFile(filePath) {
    this.setData({ uploading: true, errorMsg: '' });
    wx.showLoading({ title: '解析中...' });

    try {
      const result = await foodService.uploadMenu(filePath);
      wx.hideLoading();
      this.setData({ result: result?.data || null, uploading: false });
      wx.showToast({ title: '解析成功' });
    } catch (e) {
      wx.hideLoading();
      let msg = '上传失败，请重试';
      if (typeof e === 'string') msg = e;
      else if (e.message) {
        if (e.message.includes('large') || e.message.includes('10M')) msg = '文件过大(上限50M)，请检查文件';
        else if (e.message.includes('网络')) msg = '网络连接失败，请检查后端服务';
        else msg = e.message;
      }
      this.setData({ uploading: false, errorMsg: msg });
      wx.showToast({ title: msg, icon: 'none', duration: 3000 });
    }
  },

  goNutrition() {
    const result = this.data.result;
    const date = result?.startDate || '';
    if (date) {
      wx.navigateTo({ url: `/package-food/menu-day/menu-day?date=${date}` });
    } else {
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      wx.navigateTo({ url: `/package-food/menu-day/menu-day?date=${today}` });
    }
  },

  goAdvice() { wx.navigateTo({ url: '/package-food/advice/advice' }); },

  /** 下载 Excel 模板 */
  async downloadTemplate() {
    wx.showLoading({ title: '下载模板中...' });
    try {
      const res = await wx.cloud.downloadFile({
        fileID: 'cloud://tike-d6g2kb17ee5697213/templates/caipu-moban.xls',
      });
      wx.hideLoading();
      
      // 保存到本地
      const saved = await new Promise((resolve, reject) => {
        wx.saveFile({
          tempFilePath: res.tempFilePath,
          success: resolve,
          fail: reject,
        });
      });
      
      wx.showModal({
        title: '模板已下载',
        content: '菜谱模板已保存到手机，请参照模板格式填写菜谱后上传。\n\n模板格式说明：\n• 每两列=一天（周一~周五）\n• 偶数列=餐类标签（早点/午餐/主食等）\n• 奇数列=菜品名称\n• 第2行为日期（自动识别）',
        confirmText: '知道了',
        showCancel: false,
      });
    } catch (e) {
      wx.hideLoading();
      wx.showModal({
        title: '下载失败',
        content: '请检查网络后重试，或手动复制已有Excel作为模板',
        showCancel: false,
      });
    }
  },
});
