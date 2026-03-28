import dayjs from 'dayjs';

/**
 * 计算单个班次的工时
 * 逻辑：(下班 - 上班) - 扣除点数
 * 如果触发备注时间，则使用备注扣除点数
 */
export function calculateShiftHours(checkIn: string, checkOut: string, rule: any) {
  if (!checkIn || !checkOut || !rule) return 0;

  const start = dayjs(`2024-01-01 ${checkIn}`);
  let end = dayjs(`2024-01-01 ${checkOut}`);
  
  // 处理跨年/跨天
  if (end.isBefore(start)) end = end.add(1, 'day');

  const totalHrs = end.diff(start, 'minute') / 60;
  let deduct = rule.deduct || 0;

  // 备注触发判定逻辑
  if (rule.isRemark && rule.remarkTime && rule.remarkDeduct !== undefined) {
    const [outH, outM] = checkOut.split(':').map(Number);
    const [remH, remM] = rule.remarkTime.split(':').map(Number);
    if ((outH * 60 + outM) >= (remH * 60 + remM)) {
      deduct = rule.remarkDeduct; // 触发条件，覆盖常规扣除
    }
  }

  const res = totalHrs - deduct;
  return res > 0 ? parseFloat(res.toFixed(2)) : 0;
}