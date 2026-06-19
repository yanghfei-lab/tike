const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const menuService = {
  /** 解析 Excel 并入库 */
  async importFromParsed(parsed) {
    const menu = await prisma.menu.create({
      data: {
        title: parsed.title,
        startDate: parsed.startDate,
        endDate: parsed.endDate,
        weekNum: parsed.weekNum,
        days: {
          create: parsed.days.map(day => ({
            date: day.date,
            dayOfWeek: day.dayOfWeek,
            dayIndex: day.dayIndex,
            items: {
              create: day.items.map((item, idx) => ({
                category: item.category,
                name: item.name,
                sortOrder: idx,
              })),
            },
          })),
        },
      },
      include: {
        days: {
          include: { items: true },
          orderBy: { dayIndex: 'asc' },
        },
      },
    });
    return menu;
  },

  /** 获取所有菜单列表 */
  async list() {
    return prisma.menu.findMany({
      include: {
        days: {
          include: { items: true },
          orderBy: { dayIndex: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  /** 获取单个菜单 */
  async getById(id) {
    return prisma.menu.findUnique({
      where: { id },
      include: {
        days: {
          include: { items: true },
          orderBy: { dayIndex: 'asc' },
        },
      },
    });
  },

  /** 获取某天菜单 */
  async getDay(date) {
    const day = await prisma.menuDay.findFirst({
      where: { date },
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
        menu: true,
      },
    });
    if (!day) return null;
    return day;
  },

  /** 删除菜单 */
  async delete(id) {
    return prisma.menu.delete({ where: { id } });
  },
};

module.exports = menuService;
