import { db } from '../db';

/** 获取所有员工（带部门名称） */
export async function getAllEmployees() {
  const emps = await db.employees.toArray();
  const depts = await db.departments.toArray();
  
  // 建立部门映射表提升性能
  const deptMap = new Map(depts.map(d => [d.id, d.name]));
  
  return emps.map(e => ({
    ...e,
    deptName: deptMap.get(e.deptId) || '未知部门'
  }));
}

/** 检查同部门下是否有重名员工 */
async function isEmpNameExists(name: string, deptId: number, excludeId?: number) {
  // 使用复合索引 [name+deptId] 进行查询
  const query = db.employees.where('[name+deptId]').equals([name.trim(), deptId]);
  
  if (excludeId !== undefined) {
    return await query.and(item => item.id !== excludeId).count() > 0;
  }
  return await query.count() > 0;
}

/** 新增员工 */
export async function addEmployee(data: { name: string, deptId: number }) {
  if (!data.name.trim()) throw new Error('员工姓名不能为空');
  if (!data.deptId) throw new Error('请选择所属部门');
  
  if (await isEmpNameExists(data.name, data.deptId)) {
    throw new Error(`该部门下已存在员工【${data.name}】`);
  }
  
  return await db.employees.add({ ...data, name: data.name.trim() });
}

/** 修改员工 */
export async function updateEmployee(id: number, data: { name: string, deptId: number }) {
  if (await isEmpNameExists(data.name, data.deptId, id)) {
    throw new Error(`该部门下已存在员工【${data.name}】`);
  }
  return await db.employees.update(id, data);
}

/** 删除员工 (关联校验) */
export async function deleteEmployee(id: number) {
  // 检查是否有排班记录关联
  const scheduleCount = await db.schedules.where('employeeId').equals(id).count();
  if (scheduleCount > 0) throw new Error('无法删除：该员工已存在排班数据');

  // 检查规则关联
  const ruleCount = await db.rules.where('employeeId').equals(id).count();
  if (ruleCount > 0) throw new Error('无法删除：该员工已绑定独立考勤规则');

  return await db.employees.delete(id);
}