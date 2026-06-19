const fitnessService = require('../../services/fitness-service');
const app = getApp();

Page({
  data: {
    tab: 'daily',
    planDate: '',
    plan: null,
    loading: false,
    ageGroup: '30-40岁',
    ageGroups: ['30岁以下', '30-40岁', '40-50岁', '50-60岁'],
    categories: ['胸', '背', '腿', '肩', '手臂', '核心', '有氧', '拉伸'],
    selCat: '',
    exercises: [],
    filteredExercises: [],
  },

  onLoad() {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    this.setData({ planDate: today });
    this.loadPlan();
    this.loadExercises();
  },

  async loadPlan() {
    this.setData({ loading: true });
    try {
      const res = await fitnessService.getDailyPlan(this.data.planDate, this.data.ageGroup);
      this.setData({ plan: res.data, loading: false });
    } catch (e) {
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  async loadExercises() {
    try {
      const res = await fitnessService.getExercises();
      const list = res.data?.exercises || res.data || [];
      this.setData({ exercises: list, filteredExercises: list });
    } catch (e) { /* ignore */ }
  },

  switchTab(e) { this.setData({ tab: e.currentTarget.dataset.tab }); },
  
  filterCat(e) {
    const cat = e.currentTarget.dataset.cat;
    this.setData({
      selCat: cat,
      filteredExercises: cat ? this.data.exercises.filter(ex => ex.category === cat) : this.data.exercises,
    });
  },

  goCoach() { wx.navigateTo({ url: '/package-fitness/ai-coach/ai-coach' }); },

  watchVideo(e) {
    const url = e.currentTarget.dataset.url;
    if (url) {
      wx.setClipboardData({ data: url, success: () => wx.showToast({ title: '视频链接已复制', icon: 'none' }) });
    }
  },

  switchAge(e) {
    this.setData({ ageGroup: e.currentTarget.dataset.age });
    this.loadPlan();
  },

  prevDay() { this.shiftDay(-1); },
  nextDay() { this.shiftDay(1); },
  onDateChange(e) { this.setData({ planDate: e.detail.value }); this.loadPlan(); },

  shiftDay(delta) {
    const d = new Date(this.data.planDate);
    d.setDate(d.getDate() + delta);
    const newDate = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    this.setData({ planDate: newDate });
    this.loadPlan();
  },
});
