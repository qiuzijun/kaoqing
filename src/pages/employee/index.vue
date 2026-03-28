<template>
  <div class="flex flex-col h-full space-y-4">
    <!-- 极简工具栏 -->
    <div class="flex justify-between items-center gap-4">
      <div class="flex items-center gap-4 flex-1">
        <n-input
          v-model:value="searchQuery"
          placeholder="搜索姓名或部门..."
          clearable
          class="max-w-xs rounded-lg"
        >
          <template #prefix><n-icon><SearchIcon /></n-icon></template>
        </n-input>
      </div>

      <n-button type="primary" size="medium" @click="handleOpenModal()" class="rounded-xl px-6 font-bold shadow-lg shadow-indigo-100">
        <template #icon><n-icon><AddIcon /></n-icon></template>
        新增员工
      </n-button>
    </div>

    <!-- 数据表格区 -->
    <div class="flex-1 min-h-0">
      <n-data-table
        :columns="columns"
        :data="filteredData"
        :loading="loading"
        :bordered="false"
        :pagination="pagination"
        class="h-full"
      />
    </div>

    <!-- 弹窗表单 -->
    <n-modal v-model:show="showModal" preset="card" :title="editingId ? '编辑员工' : '新增员工'" class="max-w-md rounded-3xl shadow-2xl">
      <n-form ref="formRef" :model="formModel" :rules="formRules" label-placement="top">
        <n-form-item label="所属部门" path="deptId">
          <n-select
            v-model:value="formModel.deptId"
            :options="deptOptions"
            placeholder="请选择部门"
            filterable
          />
        </n-form-item>
        <n-form-item label="员工姓名" path="name">
          <n-input v-model:value="formModel.name" placeholder="请输入姓名" />
        </n-form-item>
      </n-form>
      <template #footer>
        <n-space justify="end">
          <n-button @click="showModal = false" quaternary>取消</n-button>
          <n-button type="primary" :loading="submitting" @click="handleSubmit" class="rounded-xl px-8">保存</n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, h, computed, reactive } from 'vue';
import { NButton, NSpace, NIcon, NTag, NSelect, useMessage, useDialog, type DataTableColumns } from 'naive-ui';
import { AddOutline as AddIcon, TrashOutline, CreateOutline, SearchOutline as SearchIcon } from '@vicons/ionicons5';
import { getAllEmployees, addEmployee, updateEmployee, deleteEmployee } from '@/api/emp';
import { getAllDepts } from '@/api/dep';

const message = useMessage();
const dialog = useDialog();

// --- 数据状态 ---
const loading = ref(false);
const submitting = ref(false);
const rawData = ref<any[]>([]);
const deptOptions = ref<{ label: string, value: number }[]>([]);
const searchQuery = ref('');

// --- 分页 ---
const pagination = reactive({
  page: 1,
  pageSize: 10,
  onChange: (page: number) => { pagination.page = page; }
});

// --- 搜索过滤 ---
const filteredData = computed(() => {
  if (!searchQuery.value) return rawData.value;
  const q = searchQuery.value.toLowerCase();
  return rawData.value.filter(item => 
    item.name.toLowerCase().includes(q) || item.deptName.toLowerCase().includes(q)
  );
});

// --- 表格定义 ---
const columns: DataTableColumns<any> = [
  { title: 'ID', key: 'id', width: 70, align: 'center' },
  { title: '姓名', key: 'name', minWidth: 120 },
  { 
    title: '所属部门', 
    key: 'deptName',
    render(row) {
      return h(NTag, { type: 'info', bordered: false, size: 'small' }, { default: () => row.deptName });
    }
  },
  {
    title: '操作',
    key: 'actions',
    width: 120,
    align: 'right',
    render(row) {
      return h(NSpace, { justify: 'end' }, {
        default: () => [
          h(NButton, { size: 'small', quaternary: true, type: 'primary', onClick: () => handleOpenModal(row) }, 
            { icon: () => h(NIcon, null, { default: () => h(CreateOutline) }) }),
          h(NButton, { size: 'small', quaternary: true, type: 'error', onClick: () => handleDelete(row) }, 
            { icon: () => h(NIcon, null, { default: () => h(TrashOutline) }) }),
        ]
      });
    }
  }
];

// --- 表单逻辑 ---
const showModal = ref(false);
const editingId = ref<number | null>(null);
const formRef = ref<any>(null);
const formModel = ref({ name: '', deptId: null as number | null });
const formRules = {
  name: { required: true, message: '请输入姓名', trigger: 'blur' },
  deptId: { type: 'number', required: true, message: '请选择部门', trigger: 'change' }
};

const loadData = async () => {
  loading.value = true;
  try {
    const [emps, depts] = await Promise.all([getAllEmployees(), getAllDepts()]);
    rawData.value = emps;
    deptOptions.value = depts.map(d => ({ label: d.name, value: d.id! }));
  } finally {
    loading.value = false;
  }
};

const handleOpenModal = (row?: any) => {
  if (row) {
    editingId.value = row.id!;
    formModel.value = { name: row.name, deptId: row.deptId };
  } else {
    editingId.value = null;
    formModel.value = { name: '', deptId: null };
  }
  showModal.value = true;
};

const handleSubmit = async () => {
  try {
    await formRef.value?.validate();
    submitting.value = true;
    const data = { name: formModel.value.name, deptId: formModel.value.deptId! };
    
    if (editingId.value) {
      await updateEmployee(editingId.value, data);
      message.success('资料已更新');
    } else {
      await addEmployee(data);
      message.success('员工录入成功');
    }
    showModal.value = false;
    loadData();
  } catch (err: any) {
    if (err.message) message.error(err.message);
  } finally {
    submitting.value = false;
  }
};

const handleDelete = (row: any) => {
  dialog.warning({
    title: '离职/删除确认',
    content: `确定要删除员工【${row.name}】吗？此操作会检查考勤关联。`,
    positiveText: '确认',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await deleteEmployee(row.id!);
        message.success('删除成功');
        loadData();
      } catch (err: any) {
        message.error(err.message);
      }
    }
  });
};

onMounted(loadData);
</script>