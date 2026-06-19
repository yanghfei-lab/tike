const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

// 营养数据库（部分常见菜品）
const NUTRITION_DB = {
  '白煮蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '煮鸡蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '茶叶蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '茶鸡蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '卤蛋': { calories: 90, protein: 6, fat: 7, carbs: 1 },
  '煎鸡蛋': { calories: 180, protein: 7, fat: 14, carbs: 1 },
  '咸鸭蛋': { calories: 180, protein: 8, fat: 14, carbs: 2 },
  '包子': { calories: 220, protein: 7, fat: 1, carbs: 45 },
  '馒头': { calories: 220, protein: 7, fat: 8, carbs: 30 },
  '小米粥': { calories: 90, protein: 2, fat: 1, carbs: 18 },
  '大米粥': { calories: 90, protein: 2, fat: 1, carbs: 18 },
  '白粥': { calories: 70, protein: 1, fat: 0.5, carbs: 15 },
  '牛奶': { calories: 65, protein: 3, fat: 3.5, carbs: 5 },
  '酸奶': { calories: 65, protein: 3, fat: 3.5, carbs: 5 },
  '米饭': { calories: 150, protein: 3, fat: 1, carbs: 33 },
  '炒面': { calories: 280, protein: 7, fat: 10, carbs: 40 },
  '面条': { calories: 180, protein: 5, fat: 1, carbs: 38 },
  '水饺': { calories: 220, protein: 8, fat: 8, carbs: 30 },
  '油条': { calories: 380, protein: 6, fat: 17, carbs: 51 },
  '豆浆': { calories: 30, protein: 3, fat: 1, carbs: 2 },
  '鸡蛋': { calories: 70, protein: 6, fat: 5, carbs: 1 },
  '玉米': { calories: 110, protein: 4, fat: 1, carbs: 22 },
  '地瓜': { calories: 90, protein: 1, fat: 0, carbs: 21 },
  '南瓜': { calories: 26, protein: 1, fat: 0.1, carbs: 6 },
};

function getNutrition(dishName) {
  for (const [key, val] of Object.entries(NUTRITION_DB)) {
    if (dishName.includes(key) || key.includes(dishName)) return val;
  }
  return { calories: 150, protein: 5, fat: 8, carbs: 12 };
}

// 餐别分类
function categorizeLabel(label) {
  const l = (label || '').trim();
  if (/早点|早餐|早饭|粥|咸菜|煎饼/.test(l)) return 'breakfast';
  if (/午餐|午饭/.test(l)) return 'lunch';
  if (/晚餐|晚饭|晚点/.test(l)) return 'dinner';
  if (/主食|米饭|面食|饼/.test(l)) return 'staple';
  if (/汤|例汤/.test(l)) return 'soup';
  if (/水果/.test(l)) return 'fruit';
  if (/奶|酸奶|牛奶/.test(l)) return 'drink';
  return '';
}

/** Excel 序列号转日期 */
function excelSerialToDate(serial) {
  const epoch = new Date(1899, 11, 30);
  const d = new Date(epoch.getTime() + Math.floor(serial) * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 拆分带顿号的菜品 */
function splitDishes(cell) {
  if (!cell || typeof cell !== 'string') return [];
  return cell.split(/[、，,]/).map(s => s.trim()).filter(Boolean);
}

exports.main = async (event) => {
  const { fileID, title } = event;

  try {
    // 下载 Excel
    let XLSX;
    try { XLSX = require('xlsx'); }
    catch (e) { return { code: -1, message: 'xlsx 模块未安装' }; }

    let buffer;
    if (event.fileData) {
      // 直接从 base64 解析
      buffer = Buffer.from(event.fileData, 'base64');
    } else if (event.fileID) {
      // 备用方式：从云存储下载
      const res = await cloud.downloadFile({ fileID });
      if (!res || !res.fileContent) {
        return { code: -1, message: '文件下载失败' };
      }
      buffer = res.fileContent;
    } else {
      return { code: -1, message: '缺少文件数据或 fileID' };
    }

    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

    console.log('DEBUG: rows found:', rows.length);
    // Print raw first 3 rows
    for (let i = 0; i < 3 && i < rows.length; i++) {
      console.log('DEBUG row', i, ':', JSON.stringify(rows[i]));
    }
    if (!rows.length) return { code: -1, message: 'Excel 为空' };

    // 找日期行和星期行
    let dateRow = null;
    let dayRow = null;
    let titleRow = null;
    
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r || !Array.isArray(r)) continue;
      const cells = r.map(c => String(c || '').trim());
      
      // 检查是否有日期的数字（Excel 序列号）
      for (const c of r) {
        if (typeof c === 'number' && c > 45000 && c < 48000) {
          dateRow = i;
          break;
        }
      }
      if (dateRow !== null) break;
    }

    if (dateRow === null) return { code: -1, message: '未找到日期行' };

    // 找列对：偶数 col = 标签/类别，奇数 col = 菜品
    const days = [];
    
    // 获取日期和星期
    for (let col = 0; col < 10; col += 2) {
      const dateVal = rows[dateRow][col];
      if (typeof dateVal === 'number' && dateVal > 45000) {
        const dayName = rows[dateRow - 1] ? String(rows[dateRow - 1][col] || '').trim() : '';
        const dateStr = excelSerialToDate(dateVal);
        const dayMap = { '星期一': '周一', '星期二': '周二', '星期三': '周三', '星期四': '周四', '星期五': '周五' };
        days.push({
          date: dateStr,
          dayOfWeek: dayMap[dayName] || dayName,
          meals: []
        });
      }
    }

    console.log('DEBUG: dates found:', days.length, JSON.stringify(days.map(d => d.date)));
    if (!days.length) return { code: -1, message: '未找到有效日期' };

    // 按列对解析菜品
    let currentCategory = '';
    
    for (let rowIdx = dateRow + 1; rowIdx < rows.length; rowIdx++) {
      const row = rows[rowIdx];
      if (!row || !Array.isArray(row)) continue;

      for (let dayIdx = 0; dayIdx < days.length; dayIdx++) {
        const colEven = dayIdx * 2;   // 偶数列：标签
        const colOdd = dayIdx * 2 + 1; // 奇数列：菜品
        const day = days[dayIdx];
        
        // 检查偶数列是否有标签
        const labelVal = row[colEven];
        const label = typeof labelVal === 'string' ? labelVal.trim() : '';
        
        if (label && label.length > 0) {
          // 新标签 - 也可能是菜品名（如"早点咸菜"）
          const category = categorizeLabel(label);
          if (category) {
            currentCategory = category;
          } else {
            // 没有匹配到已知餐别，可能是菜品，用当前分类
          }
        }

        // 获取奇数列的菜品
        const dishVal = row[colOdd];
        if (dishVal && typeof dishVal === 'string' && dishVal.trim().length > 0) {
          const dishes = splitDishes(dishVal.trim());
          for (const name of dishes) {
            if (name.length >= 2) {
              day.meals.push({ name, category: currentCategory || 'other' });
            }
          }
        }
        // 如果是数字（日期序列号已处理过），跳过
        else if (typeof dishVal === 'number' && dishVal > 45000) {
          // ignore - already processed as date
        }
      }
    }

    // 统计
    let totalItems = 0;
    for (const d of days) totalItems += d.meals.length;

    // 去重：同一日期同一菜名只保留一条
    for (const day of days) {
      const seen = new Set();
      day.meals = day.meals.filter(m => {
        const key = m.name;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    totalItems = 0;
    for (const d of days) totalItems += d.meals.length;
    
    console.log('DEBUG: total items:', totalItems, 'days:', days.length);
    // Print first day's meals
    if (days.length > 0) {
      console.log('DEBUG: Day 0 meals:', days[0].meals.length, JSON.stringify(days[0].meals.slice(0, 3)));
    }
    if (!totalItems) return { code: -1, message: '解析到日期但没有菜品，请检查Excel格式' };

    // 存入数据库
    const menu = {
      title: title || days[0].date + ' ~ ' + days[days.length - 1].date,
      days: days.length,
      createdAt: db.serverDate(),
      dayList: days.map(d => d.date),
    };
    const menuRes = await db.collection('menus').add({ data: menu });

    for (const day of days) {
      for (const meal of day.meals) {
        const nut = getNutrition(meal.name);
        await db.collection('menu_items').add({
          data: {
            menuId: menuRes._id,
            date: day.date,
            dayOfWeek: day.dayOfWeek,
            name: meal.name,
            category: meal.category,
            calories: nut.calories, protein: nut.protein,
            fat: nut.fat, carbs: nut.carbs,
            createdAt: db.serverDate(),
          },
        });
      }
    }

    console.log('DEBUG: DB write OK, menuId:', menuRes._id);
    return {
      code: 0,
      data: {
        id: menuRes._id,
        title: menu.title,
        startDate: days[0].date,
        endDate: days[days.length - 1].date,
        days: days.length,
        totalItems,
      },
    };
  } catch (e) {
    console.log('Parse error:', e.message.substring(0, 200));
    return { code: -1, message: e.message };
  }
};
