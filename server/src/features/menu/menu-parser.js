const XLSX = require('xlsx');
const path = require('path');

/**
 * 解析赵东菜谱 Excel
 * 支持 4 天 (8列) 和 5 天 (10列) 两种格式
 * 
 * Excel 结构（每两列一组 = 一天）:
 *   R0: 标题
 *   R1: 星期
 *   R2: 日期序列号 (Excel serial)
 *   R3-R6:  早点主食
 *   R7:     粥
 *   R8-R11: 早点咸菜
 *   R12-R17: 午餐
 *   R18:    主食
 *   R19:    水果
 *   R20:    汤
 *   R21:    奶/饮品
 */
function parseMenuExcel(filePath) {
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  const numCols = (rows[1] || []).length;
  const numDays = Math.floor(numCols / 2); // 每两列一天

  if (numDays < 3 || numDays > 7) {
    throw new Error(`无法识别菜谱格式: ${numCols}列, 预期偶数列`);
  }

  const days = [];
  for (let d = 0; d < numDays; d++) {
    const colLabel = d * 2;
    const colValue = d * 2 + 1;

    // 解析星期
    const dayOfWeek = String(rows[1][colLabel] || '').trim();

    // 解析日期 (Excel serial number → Date)
    const serial = Number(rows[2][colLabel]);
    const dateStr = excelSerialToDate(serial);

    // 解析各餐别
    const breakfastItems = extractColumnItems(rows, colValue, 3, 6);  // R3-R6
    const porridge = extractColumnItems(rows, colValue, 7, 7);       // R7
    const pickles = extractColumnItems(rows, colValue, 8, 11);       // R8-R11
    const lunchItems = extractColumnItems(rows, colValue, 12, 17);   // R12-R17
    const staples = extractColumnItems(rows, colValue, 18, 18);      // R18
    const fruits = extractColumnItems(rows, colValue, 19, 19);       // R19
    const soups = extractColumnItems(rows, colValue, 20, 20);        // R20
    const drinks = extractColumnItems(rows, colValue, 21, 21);       // R21

    // 合并早点类: 主食 + 粥 + 咸菜
    const allBreakfast = [
      ...breakfastItems.map(name => ({ name: cleanDishName(name), category: 'breakfast', subCategory: '主食' })),
      ...porridge.map(name => ({ name: cleanDishName(name), category: 'breakfast', subCategory: '粥' })),
      ...pickles.map(name => ({ name: cleanDishName(name), category: 'breakfast', subCategory: '咸菜' })),
    ];

    // 午餐
    const allLunch = lunchItems.map(name => ({
      name: cleanDishName(name),
      category: 'lunch',
      subCategory: '菜品',
    }));

    // 主食
    const allStaples = staples.flatMap(name => {
      return cleanDishName(name).split(/[,，、]/).filter(Boolean).map(s => ({
        name: s.trim(),
        category: 'staple',
        subCategory: '主食',
      }));
    });

    // 水果
    const allFruits = fruits.flatMap(name => {
      return cleanDishName(name).split(/[,，、]/).filter(Boolean).map(s => ({
        name: s.trim(),
        category: 'fruit',
        subCategory: '水果',
      }));
    });

    // 汤
    const allSoups = soups.flatMap(name => {
      const cleaned = cleanDishName(name).replace(/^汤\s*/, '').trim();
      return cleaned.split(/[,，、\n]/).filter(Boolean).map(s => ({
        name: s.trim(),
        category: 'soup',
        subCategory: '汤',
      }));
    });

    // 饮品
    const allDrinks = drinks.flatMap(name => {
      const cleaned = cleanDishName(name).replace(/^奶\s*/, '').trim();
      return cleaned.split(/[,，、]/).filter(Boolean).map(s => ({
        name: s.trim(),
        category: 'drink',
        subCategory: '饮品',
      }));
    });

    days.push({
      date: dateStr,
      dayOfWeek,
      dayIndex: d,
      items: [
        ...allBreakfast,
        ...allLunch,
        ...allStaples,
        ...allFruits,
        ...allSoups,
        ...allDrinks,
      ],
    });
  }

  return {
    title: String(rows[0][0] || '').trim(),
    startDate: days[0]?.date || '',
    endDate: days[days.length - 1]?.date || '',
    weekNum: getWeekNum(days[0]?.date || ''),
    days,
  };
}

/**
 * 从指定列范围提取非空菜品名
 */
function extractColumnItems(rows, colIdx, startRow, endRow) {
  const items = [];
  const maxRow = Math.min(rows.length - 1, endRow);
  for (let r = startRow; r <= maxRow; r++) {
    const val = String(rows[r]?.[colIdx] || '').trim();
    if (val && val !== 'undefined' && val !== 'NaN') {
      items.push(val);
    }
  }
  return items;
}

/**
 * 清理菜品名称: 去首尾空格、多余的空白
 */
function cleanDishName(name) {
  return String(name || '').replace(/\s+/g, '').trim();
}

/**
 * Excel 日期序列号 → YYYY-MM-DD
 */
function excelSerialToDate(serial) {
  if (!serial || serial <= 0) return '';
  const utcDays = Math.floor(serial - 25569);
  const date = new Date(utcDays * 86400 * 1000);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekNum(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const start = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d - start) / 86400000 + start.getDay() + 1) / 7);
}

module.exports = { parseMenuExcel };
