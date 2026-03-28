<template>
  <div class="flex flex-col h-full space-y-4">
    <!-- 极简工具栏：无卡片 -->
    <div class="flex justify-between items-center gap-4">
      <div class="flex items-center gap-4 flex-1">
        <n-date-picker 
          v-model:value="selectedMonth" 
          type="month" 
          @update:value="loadData"
          class="w-48"
        />
        <div class="text-slate-400 text-xs font-bold uppercase tracking-widest bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
          月度全员考勤矩阵
        </div>
      </div>
      <n-space>
        <n-button strong secondary type="info" @click="loadData">同步数据</n-button>
        <n-button type="primary" class="rounded-xl px-8 font-bold shadow-lg" @click="handleOpenReport">
  生成汇总报表
</n-button>
      </n-space>
    </div>

    <!-- 表格区域：无卡片，全屏高度 -->
    <div class="flex-1 min-h-0">
      <vxe-table
        border
        height="auto"
        :loading="loading"
        :data="tableData"
        :column-config="{ resizable: true }"
        :row-config="{ isHover: true }" 
        class="h-175"
      >
        <!-- 固定列 -->
        <vxe-column field="name" title="姓名" width="100" fixed="left"></vxe-column>
        <vxe-column field="deptName" title="部门" width="100" fixed="left"></vxe-column>

        <!-- 1-31天 动态列 -->
        <vxe-column 
          v-for="day in daysInMonth" 
          :key="day" 
          :field="'day' + day" 
          :title="formatDateTitle(day)" 
          width="120"
          align="center"
        >
          <!-- 核心：使用 #default="{ row }" 必须确保组件已全局注册 -->
          <template #default="{ row }">
            <div 
              class="cursor-pointer hover:bg-indigo-50 transition-all p-1 rounded-lg min-h-[44px] flex flex-col justify-center gap-1 group/cell"
              @click="handleCellClick(row, day)"
            >
              <div v-if="row['day' + day] && row['day' + day].length > 0" class="space-y-1">
                <div v-for="(rec, idx) in row['day' + day]" :key="idx" class="bg-white border border-slate-100 rounded p-1 shadow-sm">
                  <div class="text-[10px] font-black text-slate-700 leading-none mb-1">{{ rec.checkIn || '--:--' }}</div>
                  <div class="text-[10px] font-bold text-slate-400 leading-none border-t border-slate-50 pt-1">{{ rec.checkOut || '--:--' }}</div>
                </div>
              </div>
              <div v-else class="text-slate-200 text-[10px] font-black italic">EMPTY</div>
            </div>
          </template>
        </vxe-column>
      </vxe-table>
    </div>

    <!-- 考勤编辑弹窗 -->
    <n-modal v-model:show="showEditModal" preset="card" :title="editTitle" class="max-w-md rounded-[32px] shadow-2xl">
      <div class="space-y-4">
        <div v-for="(item, index) in editForm" :key="index" class="p-5 bg-slate-50 rounded-2xl relative border border-slate-100 group">
          <n-button 
            circle size="tiny" type="error" 
            class="absolute -right-2 -top-2 opacity-0 group-hover:opacity-100 transition-opacity"
            @click="editForm.splice(index, 1)"
          >
            <template #icon><n-icon><CloseIcon /></n-icon></template>
          </n-button>

          <n-form-item label="对应预设班次" size="small">
            <n-select v-model:value="item.shiftId" :options="currentStaffShifts" placeholder="请选择该时段班次" />
          </n-form-item>
          
          <div class="grid grid-cols-2 gap-4 mt-2">
            <n-form-item label="上班时间" :show-feedback="false">
              <n-time-picker v-model:formatted-value="item.checkIn" value-format="HH:mm" format="HH:mm" />
            </n-form-item>
            <n-form-item label="下班时间" :show-feedback="false">
              <n-time-picker v-model:formatted-value="item.checkOut" value-format="HH:mm" format="HH:mm" />
            </n-form-item>
          </div>
        </div>

        <n-button block dashed type="primary" class="rounded-xl h-12" @click="addNewRecordRow">+ 添加班次记录</n-button>
      </div>
      <template #footer>
        <n-space justify="end">
          <n-button @click="showEditModal = false" quaternary>取消</n-button>
          <n-button type="primary" class="px-10 rounded-xl font-bold" @click="saveRecord">保存当日数据</n-button>
        </n-space>
      </template>
    </n-modal>
    <!-- 报表汇总弹窗 -->
<n-modal v-model:show="showReport" preset="card" title="月度考勤工时汇总" class="w-[95vw] rounded-3xl">
  <div class="space-y-4">
    <div class="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-100">
      <div class="flex items-center gap-4">
        <n-tag type="info" round>月份：{{ dayjs(selectedMonth).format('YYYY-MM') }}</n-tag>
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-slate-400 uppercase">月基准工时:</span>
          <n-input-number v-model:value="standardHours" size="small" :step="8" class="w-24" @update:value="runCalculation" />
        </div>
      </div>
      <n-button type="success" secondary size="small" @click="exportToExcel">导出为 .xlsx</n-button>
    </div>

    <!-- 汇总矩阵表格 -->
    <div class="h-[70vh] border border-slate-200 rounded-xl overflow-hidden">
      <vxe-table
        border
        height="auto"
        :data="reportData"
        show-overflow="title"
        class="analysis-table"
      >
        <vxe-column type="seq" title="序号" width="50" align="center" fixed="left"></vxe-column>
        <vxe-column field="deptName" title="部门" width="100" fixed="left"></vxe-column>
        <vxe-column field="name" title="姓名" width="90" fixed="left" class-name="bg-yellow-50 font-bold"></vxe-column>
        
        <!-- 1-31日动态工时列 -->
        <vxe-column 
          v-for="day in daysInMonth" 
          :key="day" 
          :field="'day' + day" 
          :title="day.toString()" 
          width="45"
          align="center"
        >
          <template #default="{ row }">
            <span :class="row['day'+day] ? 'text-slate-800' : 'text-slate-200 text-[10px]'">
              {{ row['day'+day] || '-' }}
            </span>
          </template>
        </vxe-column>

        <!-- 计算汇总列 -->
        <vxe-column field="totalHours" title="总工时" width="80" align="center" class-name="bg-blue-50 font-black text-blue-600"></vxe-column>
        <vxe-column field="overtime" title="加班工时" width="80" align="center">
          <template #default="{ row }">
            <span :class="row.overtime >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-400'">{{ row.overtime }}</span>
          </template>
        </vxe-column>
        
        <!-- 预留占位列 -->
        <vxe-column title="无加班费工时" width="90" align="center"></vxe-column>
        <vxe-column title="中班金额" width="80" align="center"></vxe-column>
        <vxe-column title="夜班" width="60" align="center"></vxe-column>
        <vxe-column title="夜班金额" width="80" align="center"></vxe-column>
        <vxe-column title="事假" width="60" align="center"></vxe-column>
        <vxe-column title="调休" width="60" align="center"></vxe-column>
      </vxe-table>
    </div>
  </div>
</n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useMessage, NIcon, NTimePicker, NSelect, NSpace, NButton, NDatePicker, NModal, NFormItem } from 'naive-ui';
import { CloseOutline as CloseIcon } from '@vicons/ionicons5';
import dayjs from 'dayjs';

// API 导入
import { getAllEmployees } from '@/api/emp';
import { getMonthRecords, saveDailyRecords } from '@/api/record';
import { getSchedulesByEmployee } from '@/api/schedule';
import { calculateShiftHours } from '@/utils/calc'; // 引入刚才写的计算函数
import { db } from '@/db';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

const message = useMessage();
const loading = ref(false);
const selectedMonth = ref(dayjs().valueOf());
// const employees = ref<any[]>([]);
const tableData = ref<any[]>([]);

// 分页与动态列
const daysInMonth = computed(() => dayjs(selectedMonth.value).daysInMonth());

// 编辑状态
const showEditModal = ref(false);
const editTitle = ref('');
const editForm = ref<any[]>([]);
const currentActiveCell = ref<{ empId: number, date: string } | null>(null);
const currentStaffShifts = ref<any[]>([]);

const showReport = ref(false);
const reportData = ref<any[]>([]);
const standardHours = ref(176); // 默认基准

/** 打开报表并触发计算 */
const handleOpenReport = async () => {
  showReport.value = true;
  await runCalculation();
};

/** 核心汇总逻辑 */
const runCalculation = async () => {
  const monthStr = dayjs(selectedMonth.value).format('YYYY-MM');
  
  // 1. 拉取所有必要数据
  const [allEmps, allRecords, allSchedules] = await Promise.all([
    getAllEmployees(),
    getMonthRecords(monthStr),
    db.schedules.toArray()
  ]);

  // 2. 建立规则映射索引
  const scheduleMap = new Map(allSchedules.map(s => [s.id, s]));

  // 3. 矩阵计算
  reportData.value = allEmps.map(emp => {
    const row: any = {
      name: emp.name,
      deptName: emp.deptName,
      totalHours: 0
    };

    // 遍历该月每一天
    for (let d = 1; d <= 31; d++) {
      const dateStr = `${monthStr}-${d.toString().padStart(2, '0')}`;
      
      // 找出该员工当天的所有打卡记录
      const dayRecs = allRecords.filter(r => r.employeeId === emp.id && r.date === dateStr);
      
      let daySum = 0;
      dayRecs.forEach(rec => {
        const rule = scheduleMap.get(rec.shiftId);
        if (rule) {
          daySum += calculateShiftHours(rec.checkIn, rec.checkOut, rule);
        }
      });

      row['day' + d] = daySum > 0 ? parseFloat(daySum.toFixed(2)) : null;
      row.totalHours += daySum;
    }

    row.totalHours = parseFloat(row.totalHours.toFixed(2));
    row.overtime = parseFloat((row.totalHours - standardHours.value).toFixed(2));
    return row;
  });
};

/** 导出汇总报表为 Excel */
const exportToExcel = async () => {
  if (reportData.value.length === 0) return message.warning('请先生成报表数据');
  
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('月度考勤汇总');

  // 1. 定义表头结构
  const headerRow1 = ['序号', '部门', '姓名'];
  for (let i = 1; i <= daysInMonth.value; i++) {
    headerRow1.push(i.toString());
  }
  headerRow1.push('总工时', '加班工时', '无加班费工时', '中班金额', '夜班', '夜班金额', '事假', '病假', '调休');

  // 2. 添加表头并设置样式
  const header = worksheet.addRow(headerRow1);
  header.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF1F5F9' } // 浅灰色背景
    };
    cell.font = { bold: true, size: 10 };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
  });

  // 3. 填充数据行
  reportData.value.forEach((item, index) => {
    const rowData = [
      index + 1,
      item.deptName,
      item.name
    ];

    // 填充 1-31 天工时
    for (let d = 1; d <= daysInMonth.value; d++) {
      rowData.push(item['day' + d] || '');
    }

    // 汇总列
    rowData.push(
      item.totalHours,
      item.overtime,
      '', '', '', '', '', '', '' // 预留空列
    );

    const row = worksheet.addRow(rowData);

    // 4. 为数据行设置细致样式
    row.eachCell((cell, colNumber) => {
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };

      // 还原 UI 中的颜色逻辑
      // 姓名列 (C列, index 3) -> 黄色
      if (colNumber === 3) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFDE7' } };
        cell.font = { bold: true };
      }

      // 总工时列 (动态计算位置) -> 蓝色
      const totalHoursColIndex = 3 + daysInMonth.value + 1;
      if (colNumber === totalHoursColIndex) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE3F2FD' } };
        cell.font = { bold: true, color: { argb: 'FF2563EB' } };
      }

      // 加班工时列 -> 根据正负变色
      if (colNumber === totalHoursColIndex + 1) {
        const val = parseFloat(cell.value as string);
        if (val > 0) cell.font = { color: { argb: 'FF059669' }, bold: true }; // 绿色
        if (val < 0) cell.font = { color: { argb: 'FFDC2626' }, bold: true }; // 红色
      }
    });
  });

  // 5. 设置列宽
  worksheet.getColumn(1).width = 5;  // 序号
  worksheet.getColumn(2).width = 15; // 部门
  worksheet.getColumn(3).width = 12; // 姓名
  for (let i = 4; i <= 3 + daysInMonth.value; i++) {
    worksheet.getColumn(i).width = 4; // 日期列设窄
  }

  // 6. 导出文件
  const monthName = dayjs(selectedMonth.value).format('YYYY-MM');
  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer]), `${monthName}考勤工时汇总表.xlsx`);
  message.success('导出成功！');
};

/** 格式化日期表头 (数字 + 周几) */
const formatDateTitle = (day: number) => {
  const date = dayjs(selectedMonth.value).date(day);
  const weeks = ['日', '一', '二', '三', '四', '五', '六'];
  return `${day.toString().padStart(2, '0')}\n周${weeks[date.day()]}`;
};

/** 加载全月考勤数据矩阵 */
const loadData = async () => {
  loading.value = true;
  try {
    const monthStr = dayjs(selectedMonth.value).format('YYYY-MM');
    const [allEmps, allRecords] = await Promise.all([
      getAllEmployees(),
      getMonthRecords(monthStr)
    ]);

    tableData.value = allEmps.map(emp => {
      const row: any = { empId: emp.id, name: emp.name, deptName: emp.deptName };
      for (let d = 1; d <= 31; d++) {
        const dateStr = `${monthStr}-${d.toString().padStart(2, '0')}`;
        row['day' + d] = allRecords.filter(r => r.employeeId === emp.id && r.date === dateStr);
      }
      return row;
    });
  } finally {
    loading.value = false;
  }
};

/** 点击单元格弹出编辑 */
const handleCellClick = async (row: any, day: number) => {
  const dateStr = `${dayjs(selectedMonth.value).format('YYYY-MM')}-${day.toString().padStart(2, '0')}`;
  currentActiveCell.value = { empId: row.empId, date: dateStr };
  editTitle.value = `考勤录入：${row.name} (${dateStr})`;

  const shifts = await getSchedulesByEmployee(row.empId);
  currentStaffShifts.value = shifts.map(s => ({ 
    label: `${s.name} (${s.startTime}-${s.endTime})`, 
    value: s.id 
  }));

  const existing = row['day' + day];
  if (existing && existing.length > 0) {
    // 确保从数据库读出来的值如果为空，设为 null
    editForm.value = existing.map((e: any) => ({
      shiftId: e.shiftId || null,
      checkIn: e.checkIn || null,
      checkOut: e.checkOut || null
    }));
  } else {
    // 默认给一行，初始值必须是 null 才能避免 RangeError
    editForm.value = [{ shiftId: null, checkIn: null, checkOut: null }];
  }
  
  showEditModal.value = true;
};

// --- 2. 修改新增行的逻辑 ---
const addNewRecordRow = () => {
  // 关键：不要用空字符串 ''，必须用 null
  editForm.value.push({ 
    shiftId: null, 
    checkIn: null, 
    checkOut: null 
  });
};

// --- 3. 修改保存逻辑 (增加合法性过滤) ---
const saveRecord = async () => {
  if (!currentActiveCell.value) return;
  const { empId, date } = currentActiveCell.value;
  
  // 过滤掉完全没填的行
  const validData = editForm.value.filter(item => item.checkIn || item.checkOut);

  try {
    // 如果没有任何有效数据，相当于清空当天考勤
    await saveDailyRecords(empId, date, validData);
    message.success('数据已同步');
    showEditModal.value = false;
    loadData();  } catch (e) {
    message.error('保存失败');
  }
};

onMounted(loadData);
</script>

<style scoped>
:deep(.vxe-header--column) {
  white-space: pre-line !important;
  background-color: #f8fafc !important;
  font-size: 11px;
  font-weight: 900;
  color: #64748b;
  height: 54px;
}
:deep(.vxe-body--column) {
  padding: 0 !important;
}
:deep(.vxe-table--render-default.border--full .vxe-body--column) {
  background-image: linear-gradient(#f1f5f9, #f1f5f9), linear-gradient(#f1f5f9, #f1f5f9);
}

/* 报表专用样式 */
.analysis-table :deep(.vxe-header--column) {
  background-color: #f1f5f9 !important;
  font-size: 10px;
  font-weight: 900;
  height: 40px;
}

.analysis-table :deep(.vxe-body--column) {
  height: 36px !important;
  font-size: 11px;
}

/* 还原 Excel 里的黄色姓名列 */
.analysis-table :deep(.bg-yellow-50) {
  background-color: #fffde7 !important;
}

/* 还原 Excel 里的蓝色汇总列 */
.analysis-table :deep(.bg-blue-50) {
  background-color: #e3f2fd !important;
}

/* 隐藏 31天 之外的多余列 */
.analysis-table :deep(.vxe-body--column.col--ellipsis) {
  border-right: 1px solid #e2e8f0;
}
</style>