const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const { date } = event;
  try {
    // Query total items across all dates
    const total = await db.collection('menu_items').count();
    
    // If a date is provided, query that specific date
    if (date) {
      const dateCount = await db.collection('menu_items').where({ date }).count();
      const sample = await db.collection('menu_items').where({ date }).limit(3).get();
      return {
        code: 0,
        data: {
          totalCount: total.total,
          dateCount: dateCount.total,
          date,
          samples: sample.data,
        }
      };
    }
    
    // Query distinct dates
    const dates = await db.collection('menu_items')
      .field({ date: true })
      .limit(100)
      .get();
    
    const uniqueDates = [...new Set(dates.data.map(d => d.date))];
    
    return {
      code: 0,
      data: {
        totalCount: total.total,
        distinctDates: uniqueDates,
        sampleItems: dates.data.slice(0, 5),
      }
    };
  } catch (e) {
    return { code: -1, message: e.message };
  }
};
