const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  const { height, weight, bmi, bodyFat, bmr, muscleMass, boneMass, bodyWater, visceralFat, recordedAt, note } = event;

  try {
    const data = {
      openId: OPENID, height: parseFloat(height) || 0,
      weight: parseFloat(weight) || 0, bmi: parseFloat(bmi) || 0,
      bodyFat: parseFloat(bodyFat) || null, bmr: parseFloat(bmr) || null,
      muscleMass: parseFloat(muscleMass) || null, boneMass: parseFloat(boneMass) || null,
      bodyWater: parseFloat(bodyWater) || null, visceralFat: parseFloat(visceralFat) || null,
      recordedAt: recordedAt || new Date().toISOString().slice(0, 10),
      note: note || '',
      createdAt: db.serverDate(),
    };

    const res = await db.collection('body_records').add({ data });

    return { code: 0, data: { id: res._id, ...data }, message: '保存成功' };
  } catch (e) {
    return { code: -1, message: e.message };
  }
};
