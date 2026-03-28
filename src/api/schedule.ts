import { db, type Schedule } from '../db';

/** 获取所有员工及其对应的排班列表（分组查询） */
export async function getGroupedSchedules() {
  const [schs, emps, depts] = await Promise.all([
    db.schedules.toArray(),
    db.employees.toArray(),
    db.departments.toArray()
  ]);

  const deptMap = new Map(depts.map(d => [d.id, d.name]));

  // 按员工 ID 进行分组
  return emps.map(emp => {
    const myShifts = schs.filter(s => s.employeeId === emp.id);
    return {
      employeeId: emp.id!,
      name: emp.name,
      deptName: deptMap.get(emp.deptId) || '未知部门',
      shifts: myShifts // 该员工的所有班次数组
    };
  }).filter(item => item.shifts.length > 0 || true); // 显示所有员工，即使没排班
}

/** 覆盖式保存某个员工的所有班次 */
export async function saveEmployeeSchedules(employeeId: number, shifts: Omit<Schedule, 'id' | 'employeeId'>[]) {
  return await db.transaction('rw', db.schedules, async () => {
    // 1. 先删除该员工现有的所有班次
    await db.schedules.where('employeeId').equals(employeeId).delete();
    
    // 2. 如果有新班次，则批量添加
    if (shifts.length > 0) {
      const dataToSave = shifts.map(s => ({ ...s, employeeId }));
      await db.schedules.bulkAdd(dataToSave);
    }
  });
}

/** 获取所有排班 */
export async function getAllSchedules() {
  const [schs, emps, depts] = await Promise.all([
    db.schedules.toArray(),
    db.employees.toArray(),
    db.departments.toArray()
  ]);

  const empMap = new Map(emps.map(e => [e.id, e]));
  const deptMap = new Map(depts.map(d => [d.id, d.name]));

  return schs.map(s => {
    const emp = empMap.get(s.employeeId);
    return {
      ...s,
      empName: emp?.name || '未知员工',
      deptName: deptMap.get(emp?.deptId || 0) || '未知部门',
      // 生成一个易读的标签用于下拉选择
      displayLabel: `${s.name} (${s.startTime}-${s.endTime})`
    };
  });
}

/** 根据员工ID获取该员工的所有班次 */
export async function getSchedulesByEmployee(employeeId: number) {
  return await db.schedules.where('employeeId').equals(employeeId).toArray();
}

/** 新增排班 */
export async function addSchedule(data: Omit<Schedule, 'id'>) {
  return await db.schedules.add(data);
}

/** 修改排班 */
export async function updateSchedule(id: number, data: Omit<Schedule, 'id'>) {
  return await db.schedules.update(id, data);
}

/** 删除排班 */
export async function deleteSchedule(id: number) {
  return await db.schedules.delete(id);
}