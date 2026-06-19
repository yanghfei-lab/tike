const userService = require('../../services/user-service');
const app = getApp();

Page({
  data: {
    profile: null,
    editing: false,
    editForm: {
      nickname: '',
      phone: '',
      signature: '',
      avatarUrl: '',
    },
    saving: false,
  },

  onShow() {
    this.loadProfile();
  },

  /** 加载用户资料 */
  async loadProfile() {
    try {
      const res = await userService.getProfile(app.getOpenId());
      const data = res.data || res;
      if (data) {
        this.setData({
          profile: data,
          editForm: {
            nickname: data.nickname || '',
            phone: data.phone || '',
            signature: data.signature || '',
            avatarUrl: data.avatarUrl || '',
          },
        });
      }
    } catch (e) {
      // 无资料时使用默认值
      this.setData({
        profile: {},
        editForm: { nickname: '健身达人', phone: '', signature: '坚持就是胜利', avatarUrl: '' },
      });
    }
  },

  /** 进入编辑模式 */
  startEdit() {
    this.setData({ editing: true });
  },

  /** 取消编辑 */
  cancelEdit() {
    const p = this.data.profile || {};
    this.setData({
      editing: false,
      editForm: {
        nickname: p.nickname || '',
        phone: p.phone || '',
        signature: p.signature || '',
        avatarUrl: p.avatarUrl || '',
      },
    });
  },

  /** 选择头像 */
  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ 'editForm.avatarUrl': res.tempFilePaths[0] });
      },
    });
  },

  onNicknameInput(e) { this.setData({ 'editForm.nickname': e.detail.value }); },
  onPhoneInput(e) { this.setData({ 'editForm.phone': e.detail.value }); },
  onSignatureInput(e) { this.setData({ 'editForm.signature': e.detail.value }); },

  /** 保存资料 */
  async saveProfile() {
    const { editForm } = this.data;
    if (!editForm.nickname.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }

    this.setData({ saving: true });
    try {
      const res = await userService.updateProfile(app.getOpenId(), {
        nickname: editForm.nickname.trim(),
        phone: editForm.phone.trim(),
        signature: editForm.signature.trim(),
        avatarUrl: editForm.avatarUrl,
      });
      const newProfile = res.data || res;
      this.setData({
        profile: newProfile,
        editing: false,
        saving: false,
      });
      wx.showToast({ title: '保存成功', icon: 'success' });
    } catch (e) {
      this.setData({ saving: false });
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  goPrivacy() { wx.navigateTo({ url: '/pages/privacy/privacy' }); },
});
