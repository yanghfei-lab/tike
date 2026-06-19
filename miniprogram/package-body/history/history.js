const bodyService = require('../../services/body-service');
const app = getApp();

Page({
  data: {
    trendData: [],
    records: [],
    chartType: 'weight',
    loading: true,
  },

  onLoad() { this.loadData(); },

  async loadData() {
    try {
      const [trendRes, listRes] = await Promise.all([
        bodyService.trend(app.getOpenId(), 'month'),
        bodyService.list(app.getOpenId(), 30),
      ]);
      this.setData({ trendData: trendRes.data || [], records: listRes.data || [], loading: false });
      this.drawChart();
    } catch (e) {
      this.setData({ loading: false });
    }
  },

  switchChart(e) {
    this.setData({ chartType: e.currentTarget.dataset.type });
    this.drawChart();
  },

  drawChart() {
    const { trendData, chartType } = this.data;
    if (!trendData.length) return;

    const query = wx.createSelectorQuery();
    query.select('#trendChart').fields({ node: true, size: true }).exec((res) => {
      if (!res[0]) return;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getSystemInfoSync().pixelRatio;
      const w = res[0].width;
      const h = res[0].height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.scale(dpr, dpr);

      const pad = { top: 20, right: 16, bottom: 30, left: 40 };
      const plotW = w - pad.left - pad.right;
      const plotH = h - pad.top - pad.bottom;

      const vals = trendData.map(d => d[chartType] || 0).filter(v => v > 0);
      if (!vals.length) return;
      const min = Math.floor(Math.min(...vals) * 0.95);
      const max = Math.ceil(Math.max(...vals) * 1.05);
      const range = max - min || 1;
      const n = trendData.length;

      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = '#eee';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = pad.top + (plotH / 4) * i;
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
        ctx.fillStyle = '#999'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(String(Math.round(max - (range / 4) * i)), pad.left - 6, y + 3);
      }

      const points = vals.map((v, i) => ({
        x: pad.left + (plotW / (n - 1 || 1)) * i,
        y: pad.top + plotH - ((v - min) / range) * plotH,
      }));

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.strokeStyle = '#667eea';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.lineTo(points[points.length - 1].x, h - pad.bottom);
      ctx.lineTo(points[0].x, h - pad.bottom);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, pad.top, 0, h - pad.bottom);
      grad.addColorStop(0, 'rgba(102,126,234,0.3)');
      grad.addColorStop(1, 'rgba(102,126,234,0.02)');
      ctx.fillStyle = grad;
      ctx.fill();

      points.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fillStyle = '#667eea'; ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(102,126,234,0.3)'; ctx.fill();
      });

      ctx.fillStyle = '#999'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
      const step = Math.max(1, Math.floor(n / 6));
      for (let i = 0; i < n; i += step) {
        const label = (trendData[i].recordedAt || '').slice(5);
        ctx.fillText(label, points[i].x, h - pad.bottom + 14);
      }
    });
  },

  async deleteRecord(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({ title: '确认删除', content: '删除后不可恢复', success: async (res) => {
      if (!res.confirm) return;
      try { await bodyService.deleteRecord(id); wx.showToast({ title: '已删除' }); this.loadData(); } catch (e) { wx.showToast({ title: '失败', icon: 'none' }); }
    }});
  },

  goAdd() { wx.navigateTo({ url: '/package-body/scan/scan' }); },
});
