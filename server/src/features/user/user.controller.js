const userService = require('./user.service');

function userRoutes(app) {
  /** 登录/自动注册 */
  app.post('/api/user/login', async (req, res, next) => {
    try {
      const { openId, wxUserInfo } = req.body;
      if (!openId) return res.status(400).json({ error: { code: 'NO_OPENID', message: '缺少openId' } });
      const user = await userService.autoLogin(openId, wxUserInfo);
      res.json({ data: user });
    } catch (err) { next(err); }
  });

  /** 获取用户资料 */
  app.get('/api/user/profile/:openId', async (req, res, next) => {
    try {
      const user = await userService.getProfile(req.params.openId);
      if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: '用户不存在' } });
      res.json({ data: user });
    } catch (err) { next(err); }
  });

  /** 更新用户资料 */
  app.put('/api/user/profile/:openId', async (req, res, next) => {
    try {
      const user = await userService.updateProfile(req.params.openId, req.body);
      res.json({ data: user });
    } catch (err) { next(err); }
  });

  /** 健身圈成员列表 */
  app.get('/api/user/members', async (_req, res, next) => {
    try {
      const users = await userService.listUsers();
      res.json({ data: users });
    } catch (err) { next(err); }
  });
}

module.exports = { userRoutes };
