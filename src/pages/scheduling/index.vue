<template>
  <div class="flex flex-col h-full space-y-4">
    <!-- 工具栏：无卡片设计 -->
    <div class="flex justify-between items-center gap-4">
      <div class="flex items-center gap-4 flex-1">
        <n-input
          v-model:value="searchQuery"
          placeholder="搜索员工或部门..."
          clearable
          class="max-w-xs rounded-lg"
        >
          <template #prefix><n-icon><SearchIcon /></n-icon></template>
        </n-input>
      </div>

      <n-button type="primary" size="medium" @click="handleOpenModal()" class="rounded-xl px-6 font-bold shadow-lg shadow-indigo-100">
        <template #icon><n-icon><AddIcon /></n-icon></template>
        批量配置排班
      </n-button>
    </div>

    <!-- 表格区：一行一人 -->
    <div class="flex-1 min-h-0 ">
      <n-data-table
        :columns="columns"
        :data="filteredData"
        :loading="loading"
        :bordered="false"
        :pagination="pagination"
        class="h-full"
      />
    </div>

    <!-- 弹窗：一人多班次配置 -->
    <n-modal v-model:show="showModal" preset="card" title="员工排班方案配置" class="max-w-3xl rounded-3xl shadow-2xl">
      <div class="space-y-6">
        <!-- 员工选择 -->
        <div class="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
          <span class="font-bold text-slate-500 shrink-0">目标员工</span>
          <n-select
            v-model:value="targetEmployeeId"
            :options="empOptions"
            placeholder="请选择需要排班的员工"
            filterable
            :disabled="!!editingId"
            class="flex-1"
          />
        </div>

        <!-- 动态班次列表 -->
        <div class="space-y-3">
          <div class="flex justify-between items-center px-2">
            <span class="text-xs font-black text-slate-400 uppercase tracking-widest">班次清单 (支持多套方案)</span>
            <n-button size="tiny" type="primary" secondary @click="addNewShiftRow">+ 增加班次方案</n-button>
          </div>

          <n-scrollbar style="max-height: 400px" class="pr-3">
            <div v-for="(item, index) in shiftRows" :key="index" class="relative group mb-4 p-5 bg-white border border-slate-100 rounded-2xl shadow-sm hover:border-indigo-200 transition-all">
              <!-- 删除按钮 -->
              <n-button 
                circle size="tiny" type="error" 
                class="absolute! right-2 top-2 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                @click="shiftRows.splice(index, 1)"
              >
                <template #icon><n-icon><CloseIcon /></n-icon></template>
              </n-button>

              <n-grid :cols="2" :x-gap="12" :y-gap="12">
                <n-form-item-gi label="班次名称">
                  <n-input v-model:value="item.name" placeholder="如：早班 / 晚班 / 4小时短班" />
                </n-form-item-gi>
                <n-form-item-gi label="基础克扣 (H)">
                  <n-input-number v-model:value="item.deduct" :step="0.5" class="w-full" />
                </n-form-item-gi>
                <n-form-item-gi label="上下班时间">
                  <n-time-picker v-model:formatted-value="item.startTime" value-format="HH:mm" format="HH:mm" class="w-full" />
                  <div class="text-center text-slate-300 py-1 font-bold">至</div>
                  <n-time-picker v-model:formatted-value="item.endTime" value-format="HH:mm" format="HH:mm" class="w-full" />
                </n-form-item-gi>
                <n-form-item-gi label="特殊备注扣费">
                  <n-checkbox v-model:checked="item.isRemark" class="mb-2">
                    <span class="whitespace-nowrap">启用</span>
                  </n-checkbox>
                  <div v-if="item.isRemark" class="flex gap-2 animate-in fade-in slide-in-from-top-1">
                    <n-time-picker v-model:formatted-value="item.remarkTime" value-format="HH:mm" size="small" />
                    <n-input-number v-model:value="item.remarkDeduct" :step="0.5" size="small" placeholder="扣除" />
                  </div>
                </n-form-item-gi>
              </n-grid>
            </div>
          </n-scrollbar>
        </div>
      </div>

      <template #footer>
        <n-space justify="end">
          <n-button @click="showModal = false" quaternary>取消</n-button>
          <n-button type="primary" :loading="submitting" @click="handleSave" class="rounded-xl px-12 font-bold shadow-lg shadow-indigo-100">保存全员排班方案</n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, h, computed, reactive } from 'vue';
import { 
  NButton, NSpace, NIcon, NSelect, NGrid, NFormItemGi, NScrollbar,
  NTimePicker, NInputNumber, NCheckbox, useMessage, type DataTableColumns 
} from 'naive-ui';
import { 
  AddOutline as AddIcon, TrashOutline as CloseIcon, 
  SearchOutline as SearchIcon, TimeOutline ,BookmarkOutline,       
  AlertCircleOutline 
} from '@vicons/ionicons5';
import { getGroupedSchedules, saveEmployeeSchedules } from '@/api/schedule';
import { getAllEmployees } from '@/api/emp';

const message = useMessage();

// --- 数据状态 ---
const loading = ref(false);
const submitting = ref(false);
const tableData = ref<any[]>([]);
const empOptions = ref<any[]>([]);
const searchQuery = ref('');
const pagination = reactive({ page: 1, pageSize: 10, onChange: (p: number) => pagination.page = p });

const filteredData = computed(() => {
  if (!searchQuery.value) return tableData.value;
  const q = searchQuery.value.toLowerCase();
  return tableData.value.filter(item => item.name.toLowerCase().includes(q) || item.deptName.toLowerCase().includes(q));
});

// --- 表格列定义 (核心：一行多班次展示) ---
// --- 表格列定义 ---
const columns: DataTableColumns<any> = [
  { title: '姓名', key: 'name', width: 100, fixed: 'left' },
  { title: '部门', key: 'deptName', width: 120 },
  { 
    title: '班次与扣费逻辑', 
    key: 'shifts',
    render(row) {
      if (row.shifts.length === 0) return h('span', { class: 'text-slate-300 italic text-xs' }, '暂未排班');
      
      return h('div', { class: 'flex flex-col gap-2 py-3' }, 
        row.shifts.map((s: any) => h('div', { 
          class: 'flex flex-col bg-slate-50 border border-slate-100 px-4 py-3 rounded-2xl shadow-sm relative group/item' 
        }, [
          // 第一行：班次名称与常规扣费
          h('div', { class: 'flex justify-between items-center mb-1' }, [
            h('span', { class: 'font-black text-slate-800 flex items-center gap-1' }, [
              h(NIcon, { component: BookmarkOutline, size: 14, class: 'text-indigo-500' }),
              s.name
            ]),
            h('span', { class: 'text-[10px] px-2 py-0.5 bg-white border border-slate-200 rounded-md font-bold text-slate-500 shadow-sm' }, `常规扣: ${s.deduct}H`)
          ]),
          
          // 第二行：时间范围
          h('div', { class: 'flex items-center gap-2 text-xs font-bold text-indigo-500' }, [
            h(NIcon, { component: TimeOutline, size: 12 }),
            `${s.startTime} — ${s.endTime}`
          ]),

          // 第三行：条件备注信息 (如果开启了备注触发)
          s.isRemark ? h('div', { 
            class: 'mt-2 p-2 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-1.5 animate-in fade-in' 
          }, [
            h(NIcon, { component: AlertCircleOutline, size: 14, class: 'text-rose-500' }),
            h('span', { class: 'text-[10px] text-rose-600 font-black' }, 
              `特殊规则：若下班晚于 ${s.remarkTime}，则扣除工时调整为 ${s.remarkDeduct}H`
            )
          ]) : null
        ]))
      );
    }
  },
  {
    title: '操作',
    key: 'actions',
    width: 80,
    align: 'right',
    render(row) {
      return h(NButton, { 
        size: 'small', quaternary: true, type: 'primary', 
        onClick: () => handleOpenModal(row) 
      }, { icon: () => h(NIcon, { component: SearchIcon }) });
    }
  }
];

// --- 弹窗逻辑 ---
const showModal = ref(false);
const editingId = ref<number | null>(null);
const targetEmployeeId = ref<number | null>(null);
const shiftRows = ref<any[]>([]);

const addNewShiftRow = () => {
  shiftRows.value.push({
    name: '常规班',
    startTime: '09:00',
    endTime: '17:30',
    deduct: 0.5,
    isRemark: false,
    remarkTime: '18:00',
    remarkDeduct: 1.0
  });
};

const handleOpenModal = (row?: any) => {
  if (row) {
    editingId.value = row.employeeId;
    targetEmployeeId.value = row.employeeId;
    // 深拷贝旧班次，防止直接修改影响表格
    shiftRows.value = JSON.parse(JSON.stringify(row.shifts));
  } else {
    editingId.value = null;
    targetEmployeeId.value = null;
    shiftRows.value = [];
    addNewShiftRow();
  }
  showModal.value = true;
};

const handleSave = async () => {
  if (!targetEmployeeId.value) return message.warning('请先选择员工');
  if (shiftRows.value.length === 0) return message.warning('请至少添加一个班次方案');

  submitting.value = true;
  try {
    await saveEmployeeSchedules(targetEmployeeId.value, shiftRows.value);
    message.success('排班配置已同步');
    showModal.value = false;
    loadData();
  } finally {
    submitting.value = false;
  }
};

const loadData = async () => {
  loading.value = true;
  const [grouped, emps] = await Promise.all([getGroupedSchedules(), getAllEmployees()]);
  tableData.value = grouped;
  empOptions.value = emps.map(e => ({ label: `${e.name} (${e.deptName})`, value: e.id! }));
  loading.value = false;
};

onMounted(loadData);
</script>

<style scoped>
/* 简单的滚动条美化 */
:deep(.n-scrollbar-rail) {
  right: 2px;
}
</style>