/**
 * 体刻小程序 - 环境配置
 * useCloud = true: 使用微信云开发（云函数）
 * useCloud = false: 使用本地后端服务器
 */
const useCloud = true;   // true = 云函数模式
const CLOUD_ENV = 'tike-d6g2kb17ee5697213';
const BASE_URL = 'http://localhost:3001';

module.exports = { useCloud, CLOUD_ENV, BASE_URL };
