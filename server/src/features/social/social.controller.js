const socialService = require('./social.service');

function socialRoutes(app) {
  /** 健身圈动态流 - 朋友圈式 */
  app.get('/api/social/feed', async (req, res, next) => {
    try {
      const openId = req.query.openId;
      const feed = await socialService.feed(parseInt(req.query.page) || 1, parseInt(req.query.size) || 20, openId);
      res.json({ data: feed });
    } catch (err) { next(err); }
  });

  /** 发布动态/打卡 */
  app.post('/api/social/posts', async (req, res, next) => {
    try {
      const { openId, nickname, avatarUrl, content, images, type } = req.body;
      const post = await socialService.create(openId, nickname || '健身达人', avatarUrl, content, images, type || 'post');
      res.json({ data: post });
    } catch (err) { next(err); }
  });

  /** 今日打卡状态 */
  app.get('/api/social/checkin/:openId/today', async (req, res, next) => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const checkin = await socialService.getTodayCheckin(req.params.openId, today);
      res.json({ data: { checkedIn: !!checkin, checkin } });
    } catch (err) { next(err); }
  });

  /** 打卡记录 */
  app.get('/api/social/checkin/:openId/history', async (req, res, next) => {
    try {
      const history = await socialService.getCheckinHistory(req.params.openId, parseInt(req.query.limit) || 30);
      res.json({ data: history });
    } catch (err) { next(err); }
  });

  /** 动态详情 */
  app.get('/api/social/posts/:id', async (req, res, next) => {
    try {
      const post = await socialService.getById(req.params.id);
      if (!post) return res.status(404).json({ error: { code: 'NOT_FOUND', message: '动态不存在' } });
      res.json({ data: post });
    } catch (err) { next(err); }
  });

  /** 点赞/取消 */
  app.post('/api/social/posts/:id/like', async (req, res, next) => {
    try {
      const result = await socialService.toggleLike(req.params.id, req.body.openId);
      res.json({ data: result });
    } catch (err) { next(err); }
  });

  /** 评论 */
  app.post('/api/social/posts/:id/comment', async (req, res, next) => {
    try {
      const { openId, nickname, content } = req.body;
      const comment = await socialService.comment(req.params.id, openId, nickname || '用户', content);
      res.json({ data: comment });
    } catch (err) { next(err); }
  });

  /** 删除动态 */
  app.delete('/api/social/posts/:id', async (req, res, next) => {
    try {
      await socialService.delete(req.params.id, req.body.openId);
      res.json({ data: null });
    } catch (err) { next(err); }
  });
}

module.exports = { socialRoutes };
