import Dexie, { type Table } from "dexie";

// 1. 先定义每个表的接口
export interface Department {
  id?: number;
  name: string;
}

export interface Employee {
  id?: number;
  name: string;
  deptId: number;
}

export interface Rule {
  id?: number;
  deptId?: number;
  employeeId?: number;
}

export interface Schedule {
  id?: number;
  employeeId: number;
  name: string;
  startTime: string;
  endTime: string;
  deduct: number;
  isRemark: boolean;
  remarkTime: string;
  remarkDeduct: number;
}

// 2. 定义数据库类
export class MyDatabase extends Dexie {
  // 明确声明每一张表及其类型
  departments!: Table<Department>;
  employees!: Table<Employee>;
  rules!: Table<Rule>;
  schedules!: Table<Schedule>;
  records!: Table<any>; // 确保声明了 records 表

  constructor() {
    super("AttendanceDB");
    this.version(1).stores({
      departments: "++id, name",
      employees: "++id, name, deptId, [name+deptId]",
      rules: "++id, deptId, employeeId",
      schedules: "++id, employeeId, name, startTime, endTime, deduct, isRemark, remarkTime, remarkDeduct",
      // records: 自增ID, 员工ID, 日期(2024-03-20), 对应班次ID, 上班时间, 下班时间, 实际工时
      records: "++id, employeeId, date,[employeeId+date], shiftId, checkIn, checkOut, workHours",
    });
  }
}

// 3. 导出数据库实例
export const db = new MyDatabase();
