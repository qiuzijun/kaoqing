import { db } from '../db';
import dayjs from 'dayjs';

/** 获取某月的所有记录 */
export async function getMonthRecords(month: string) {
  // month 格式: "2024-03"
  return await db.records
    .filter(r => r.date.startsWith(month))
    .toArray();
}

/** 批量保存单日考勤 */
export async function saveDailyRecords(employeeId: number, date: string, items: any[]) {
  return await db.transaction('rw', db.records, async () => {
    // 使用复合索引进行精准删除
    // 注意：[employeeId+date] 必须和 db/index.ts 定义的完全一致（无空格）
    await db.records
      .where('[employeeId+date]')
      .equals([employeeId, date])
      .delete();

    // 插入新记录
    if (items.length > 0) {
      await db.records.bulkAdd(items.map(i => ({
        employeeId,
        date,
        ...i
      })));
    }
  });
}

/**
 * 计算单个班次的实际工时
 * @param checkIn 上班打卡 HH:mm
 * @param checkOut 下班打卡 HH:mm
 * @param rule 对应的排班规则
 */
export function calculateShiftHours(checkIn: string, checkOut: string, rule: any) {
  if (!checkIn || !checkOut) return 0;

  const start = dayjs(`2024-01-01 ${checkIn}`);
  let end = dayjs(`2024-01-01 ${checkOut}`);
  
  // 处理跨夜情况（如果下班时间小于上班时间，视为第二天）
  if (end.isBefore(start)) {
    end = end.add(1, 'day');
  }

  const totalMinutes = end.diff(start, 'minute');
  const totalHours = totalMinutes / 60;

  // 默认扣除点数
  let finalDeduct = rule.deduct || 0;

  // 判断备注触发逻辑
  if (rule.isRemark && rule.remarkTime) {
    // 将打卡时间和备注时间都转为分钟数进行比较
    const [outH, outM] = checkOut.split(':').map(Number);
    const [remH, remM] = rule.remarkTime.split(':').map(Number);
    const outVal = outH * 60 + outM;
    const remVal = remH * 60 + remM;

    if (outVal >= remVal) {
      finalDeduct = rule.remarkDeduct; // 使用备注点数覆盖基础点数
    }
  }

  const result = totalHours - finalDeduct;
  return result > 0 ? parseFloat(result.toFixed(2)) : 0;
}