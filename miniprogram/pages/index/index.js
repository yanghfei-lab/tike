Page({
  goFood() { wx.switchTab({ url: '/pages/food/food' }); },
  goRecord() { wx.switchTab({ url: '/pages/record/record' }); },
  goFitness() { wx.navigateTo({ url: '/package-fitness/guide/guide' }); },
  goSocial() { wx.navigateTo({ url: '/package-social/feed/feed' }); },
  goAIRecommend() { wx.navigateTo({ url: '/package-food/ai-recommend/ai-recommend' }); },
});
