import { db ,type Department} from '../db';

/** 检查部门名称是否存在 */
async function isNameExists(name: string, excludeId?: number): Promise<boolean> {
  const query = db.departments.where('name').equals(name.trim());
  // 如果是编辑，要排除当前正在编辑的 ID
  if (excludeId !== undefined) {
    return await query.and(item => item.id !== excludeId).count() > 0;
  }
  return await query.count() > 0;
}

export async function getAllDepts(): Promise<Department[]> {
  return await db.departments.toArray();
}

/** 新增部门 (增加重名校验) */
export async function addDept(name: string) {
  const trimmedName = name.trim();
  if (!trimmedName) throw new Error('部门名称不能为空');
  
  if (await isNameExists(trimmedName)) {
    throw new Error(`部门【${trimmedName}】已存在，请勿重复添加`);
  }
  
  return await db.departments.add({ name: trimmedName });
}

/** 修改部门 (增加重名校验) */
export async function updateDept(id: number, name: string) {
  const trimmedName = name.trim();
  if (!trimmedName) throw new Error('部门名称不能为空');

  if (await isNameExists(trimmedName, id)) {
    throw new Error(`部门【${trimmedName}】已存在`);
  }

  return await db.departments.update(id, { name: trimmedName });
}

/** 删除部门逻辑保持不变 */
export async function deleteDept(id: number) {
  const empCount = await db.employees.where('deptId').equals(id).count();
  if (empCount > 0) throw new Error(`无法删除：该部门下仍有 ${empCount} 名员工`);
  
  const ruleCount = await db.rules.where('deptId').equals(id).count();
  if (ruleCount > 0) throw new Error('无法删除：该部门已绑定考勤规则');

  return await db.departments.delete(id);
}