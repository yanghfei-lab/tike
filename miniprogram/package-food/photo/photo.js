const foodService = require('../../services/food-service');

Page({
  data: {
    mode: 'photo',
    photoPath: '',
    photoUrl: '',
    dishes: [],
    totalNutrition: null,
    recognizing: false,
    errorMsg: '',
  },

  onLoad(options) {
    if (options.mode) this.setData({ mode: options.mode });
  },

  /** 拍照/选图 */
  takePhoto() {
    this.setData({ errorMsg: '' });
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['camera', 'album'],
      success: (res) => {
        const path = res.tempFilePaths[0];
        this.setData({ photoPath: path, photoUrl: '', dishes: [], totalNutrition: null });
      },
      fail: (err) => {
        this.setData({ errorMsg: '拍照失败: ' + (err.errMsg || '未知错误') });
      },
    });
  },

  /** 上传照片到服务器（获取URL用于显示，可选） */
  uploadPhotoToServer() {
    // 云模式下不上传，本地模式需要时调用
  },

  /** 压缩图片到合适大小 */
  compressImage(src) {
    return new Promise((resolve) => {
      // 先查看图片信息
      wx.getImageInfo({
        src,
        success: (info) => {
          // 根据原始尺寸决定压缩质量
          let quality = 60;
          if (info.width > 1200 || info.height > 1200) quality = 40;
          if (info.width > 2000 || info.height > 2000) quality = 20;

          wx.compressImage({
            src,
            quality,
            success: (res) => resolve(res.tempFilePath),
            fail: () => resolve(src), // 压缩失败则使用原图
          });
        },
        fail: () => resolve(src),
      });
    });
  },

  /** 上传图片到云存储并返回 fileID */
  uploadToCloud(filePath) {
    return new Promise((resolve, reject) => {
      const cloudPath = `food-photos/${Date.now()}_${Math.random().toString(36).slice(-6)}.jpg`;
      wx.cloud.uploadFile({
        cloudPath,
        filePath,
        success: (res) => resolve(res.fileID),
        fail: reject,
      });
    });
  },

  /** AI识别菜品 —— 压缩图片后识别，过大则走云存储 */
  async startRecognize() {
    const path = this.data.photoPath;
    if (!path) {
      wx.showToast({ title: '请先拍照或选图', icon: 'none' });
      return;
    }

    this.setData({ recognizing: true, dishes: [], errorMsg: '' });

    try {
      // Step 1: 压缩图片
      const compressedPath = await this.compressImage(path);

      // Step 2: 读取压缩后的文件为 base64
      const imageBase64 = await this.readFileAsBase64(compressedPath);
      const sizeKB = Math.ceil(imageBase64.length / 1024);

      let result;
      if (sizeKB > 800) {
        // Step 3a: 图片仍然过大，走云存储方案（绕过云函数payload限制）
        wx.showLoading({ title: '上传图片中...' });
        const fileID = await this.uploadToCloud(compressedPath);
        wx.hideLoading();
        result = await foodService.recognizeByFileId(fileID);
      } else {
        // Step 3b: base64直接传（更快）
        result = await foodService.recognize(imageBase64);
      }
      if (result.success && result.dishes?.length) {
        const dishes = result.dishes.map(d => ({
          ...d,
          confidencePercent: Math.round((d.confidence || 0) * 100),
        }));
        this.setData({
          recognizing: false,
          dishes,
          totalNutrition: result.totalNutrition || null,
        });
      } else {
        this.setData({
          recognizing: false,
          errorMsg: result.message || '未能识别菜品，请尝试更清晰的照片',
        });
      }
    } catch (e) {
      this.setData({
        recognizing: false,
        errorMsg: '识别失败: ' + (e.errMsg || e.message || '网络错误'),
      });
    }
  },

  /** 将临时文件读取为 base64 */
  readFileAsBase64(filePath) {
    return new Promise((resolve, reject) => {
      const fs = wx.getFileSystemManager();
      fs.readFile({
        filePath,
        encoding: 'base64',
        success: (res) => resolve(res.data),
        fail: reject,
      });
    });
  },

  copyUrl() {
    if (this.data.photoUrl) {
      wx.setClipboardData({ data: this.data.photoUrl });
      wx.showToast({ title: '已复制' });
    }
  },

  reset() {
    this.setData({ photoPath: '', photoUrl: '', dishes: [], totalNutrition: null, errorMsg: '' });
  },
});
