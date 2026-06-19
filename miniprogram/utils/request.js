const config = require('./config');
const BASE_URL = config.BASE_URL;

function request(options) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}${options.url}`,
      method: options.method || 'GET',
      data: options.data,
      header: { 'Content-Type': 'application/json' },
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          reject(res.data);
        }
      },
      fail(err) {
        reject({ error: { code: 'NETWORK_ERROR', message: err.errMsg || '网络错误' } });
      },
    });
  });
}

module.exports = {
  BASE_URL,
  request,
  get: (url, data) => request({ url, method: 'GET', data }),
  post: (url, data) => request({ url, method: 'POST', data }),
  delete: (url) => request({ url, method: 'DELETE' }),
};
