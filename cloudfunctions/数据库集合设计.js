// 云数据库集合设计 — 在DevTools云开发控制台中创建以下7个集合

/**
 * 1. users - 用户表
 * openId: string (索引)
 * nickname: string
 * avatarUrl: string
 * phone: string
 * signature: string
 * createdAt: date
 * updatedAt: date
 */

/**
 * 2. menus - 菜谱表
 * title: string
 * days: number (总天数)
 * dayList: string[] (日期列表)
 * createdAt: date
 */

/**
 * 3. menu_items - 菜品明细表
 * menuId: string (关联menus._id, 索引)
 * date: string (2026-05-25, 索引)
 * dayOfWeek: string
 * name: string
 * category: string (breakfast/lunch/staple/soup/fruit)
 * calories: number
 * protein: number
 * fat: number
 * carbs: number
 * createdAt: date
 */

/**
 * 4. body_records - 体脂/身体记录表
 * openId: string (索引)
 * height: number
 * weight: number
 * bmi: number
 * bodyFat: number (可选)
 * bmr: number (可选, 基础代谢)
 * muscleMass: number (可选)
 * boneMass: number (可选)
 * bodyWater: number (可选)
 * visceralFat: number (可选)
 * recordedAt: string (日期)
 * note: string
 * createdAt: date
 */

/**
 * 5. fitness_posts - 健身圈帖子表
 * openId: string (索引)
 * nickname: string
 * avatarUrl: string
 * content: string
 * images: string[]
 * type: string (post/checkin)
 * likeCount: number
 * commentCount: number
 * createdAt: date
 */

/**
 * 6. likes - 点赞表
 * postId: string (索引)
 * userId: string
 * createdAt: date
 */

/**
 * 7. comments - 评论表
 * postId: string (索引)
 * openId: string
 * nickname: string
 * avatarUrl: string
 * content: string
 * createdAt: date
 */

// 索引建议:
// menu_items: { date: 1 }, { menuId: 1 }
// body_records: { openId: 1, recordedAt: -1 }
// fitness_posts: { createdAt: -1 }
// likes: { postId: 1, userId: 1 } (唯一复合索引)
