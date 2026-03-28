<template>
  <div class="flex flex-col h-full space-y-4">
    <!-- 顶部工具栏：搜索与新增并排 -->
    <div class="flex justify-between items-center gap-4">
      <div class="flex items-center gap-4 flex-1">
        <!-- 搜索输入框 -->
        <n-input v-model:value="searchQuery" placeholder="搜索部门名称..." clearable class="max-w-xs rounded-lg">
          <template #prefix>
            <n-icon><SearchIcon /></n-icon>
          </template>
        </n-input>
      </div>

      <n-button type="primary" size="medium" @click="handleOpenModal()" class="rounded-xl px-6 font-bold shadow-lg shadow-indigo-100">
        <template #icon
          ><n-icon><AddIcon /></n-icon
        ></template>
        新增部门
      </n-button>
    </div>

    <!-- 数据表格 -->
    <div class="flex-1 min-h-0">
      <n-data-table
        remote
        ref="tableRef"
        :columns="columns"
        :data="filteredData"
        :loading="loading"
        :bordered="false"
        :pagination="pagination"
        class="h-full"
      />
    </div>

    <!-- 弹窗表单 -->
    <n-modal v-model:show="showModal" preset="card" :title="editingId ? '编辑部门' : '新增部门'" class="max-w-md rounded-3xl shadow-2xl">
      <n-form ref="formRef" :model="formModel" :rules="formRules">
        <n-form-item label="部门全称" path="name">
          <n-input v-model:value="formModel.name" placeholder="请输入部门名称" />
        </n-form-item>
      </n-form>
      <template #footer>
        <n-space justify="end">
          <n-button @click="showModal = false" quaternary>取消</n-button>
          <n-button type="primary" :loading="submitting" @click="handleSubmit" class="rounded-xl px-6">确认提交</n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, h, computed, reactive } from "vue";
import { NButton, NSpace, NIcon, useMessage, useDialog, type DataTableColumns } from "naive-ui";
import { AddOutline as AddIcon, TrashOutline, CreateOutline, SearchOutline as SearchIcon } from "@vicons/ionicons5";
import { getAllDepts, addDept, updateDept, deleteDept } from "@/api/dep";
import type { Department } from "@/db";
const message = useMessage();
const dialog = useDialog();

// --- 状态变量 ---
const loading = ref(false);
const submitting = ref(false);
const rawData = ref<Department[]>([]);
const searchQuery = ref("");

// --- 分页配置 ---
const pagination = reactive({
  page: 1,
  pageSize: 10,
  showSizePicker: false,
  onChange: (page: number) => {
    pagination.page = page;
  },
});

// --- 搜索过滤逻辑 ---
const filteredData = computed(() => {
  if (!searchQuery.value) return rawData.value;
  return rawData.value.filter((item) => item.name.toLowerCase().includes(searchQuery.value.toLowerCase()));
});

// --- 表格列定义 ---
const columns: DataTableColumns<Department> = [
  { title: "编号", key: "id", width: 80, align: "center" },
  { title: "部门名称", key: "name", minWidth: 200 },
  {
    title: "操作",
    key: "actions",
    width: 120,
    align: "right",
    render(row) {
      return h(
        NSpace,
        { justify: "end" },
        {
          default: () => [
            h(
              NButton,
              { size: "small", quaternary: true, type: "primary", onClick: () => handleOpenModal(row) },
              { icon: () => h(NIcon, null, { default: () => h(CreateOutline) }) },
            ),
            h(
              NButton,
              { size: "small", quaternary: true, type: "error", onClick: () => handleDelete(row) },
              { icon: () => h(NIcon, null, { default: () => h(TrashOutline) }) },
            ),
          ],
        },
      );
    },
  },
];

// --- 弹窗与表单逻辑 ---
const showModal = ref(false);
const editingId = ref<number | null>(null);
const formRef = ref<any>(null);
const formModel = ref({ name: "" });
const formRules = { name: { required: true, message: "请输入部门名称", trigger: "blur" } };

const loadData = async () => {
  loading.value = true;
  try {
    rawData.value = await getAllDepts();
  } finally {
    loading.value = false;
  }
};

const handleOpenModal = (row?: Department) => {
  if (row) {
    editingId.value = row.id!;
    formModel.value = { name: row.name };
  } else {
    editingId.value = null;
    formModel.value = { name: "" };
  }
  showModal.value = true;
};

const handleSubmit = async () => {
  try {
    await formRef.value?.validate();
    submitting.value = true;
    if (editingId.value) {
      await updateDept(editingId.value, formModel.value.name);
      message.success("修改成功");
    } else {
      await addDept(formModel.value.name);
      message.success("新增成功");
    }
    showModal.value = false;
    loadData();
  } catch (err: any) {
    if (err.message) message.error(err.message);
  } finally {
    submitting.value = false;
  }
};

const handleDelete = (row: Department) => {
  dialog.warning({
    title: "确认删除",
    content: `删除后不可恢复，确定要删除【${row.name}】吗？`,
    positiveText: "确定",
    negativeText: "取消",
    onPositiveClick: async () => {
      try {
        await deleteDept(row.id!);
        message.success("已删除");
        loadData();
      } catch (err: any) {
        message.error(err.message);
      }
    },
  });
};

onMounted(loadData);
</script>
