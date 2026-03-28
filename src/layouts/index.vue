<template>
  <n-layout has-sider class="h-screen bg-slate-50">
    <!-- 侧边栏 -->
    <n-layout-sider
      bordered
      show-trigger
      collapse-mode="width"
      :collapsed-width="64"
      :width="240"
      :native-scrollbar="false"
      class="shadow-sm"
    >
      <!-- 系统 Logo/标题区域 -->
      <div
        class="h-16 flex items-center justify-center border-b border-slate-100 overflow-hidden"
      >
        <div class="w-8 h-8 bg-indigo-600 rounded-lg mr-2 shrink-0"></div>
        <span
          v-if="!collapsed"
          class="font-black text-slate-800 tracking-tighter text-lg transition-all animate-in fade-in"
        >
          邱敏慧考勤助手
        </span>
      </div>

      <n-menu
        v-model:value="activeKey"
        :collapsed="collapsed"
        :collapsed-width="64"
        :collapsed-icon-size="22"
        :options="menuOptions"
        @update:collapsed="collapsed = $event"
      />
    </n-layout-sider>

    <!-- 右侧内容 -->
    <n-layout>
      <n-layout-header
        bordered
        class="h-16 flex items-center px-6 justify-between bg-white"
      >
        <n-breadcrumb>
          <n-breadcrumb-item>控制台</n-breadcrumb-item>
          <n-breadcrumb-item>
            <!-- 使用 out-in 模式：旧标题先消失，新标题再进入，防止文字重叠 -->
            <transition name="breadcrumb-fade" mode="out-in">
              <!-- 必须绑定 :key，否则 Vue 认为节点没变，不会触发动画 -->
              <span :key="currentRouteTitle" class="inline-block">
                {{ currentRouteTitle }}
              </span>
            </transition>
          </n-breadcrumb-item>
        </n-breadcrumb>
        <div class="flex items-center gap-4">
          <n-tag type="success" size="small" round>本地存储模式</n-tag>
        </div>
      </n-layout-header>

      <n-layout-content content-style="padding: 24px;">
        <!-- 路由出口 -->
        <router-view v-slot="{ Component }">
          <transition name="fade-slide" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </n-layout-content>
    </n-layout>
  </n-layout>
</template>

<script setup lang="ts">
import { ref, h, computed, type Component } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { NIcon, NTag, NBreadcrumb, NBreadcrumbItem } from "naive-ui";
import {
  PeopleOutline,
  BusinessOutline,
  CalendarOutline,
  ClipboardOutline,
} from "@vicons/ionicons5";

// --- 状态与路由 ---
const route = useRoute();
const router = useRouter();
const collapsed = ref(false);

// 核心：将 activeKey 与当前路由名称绑定，实现自动高亮
const activeKey = computed({
  // get: 菜单通过这里获取当前应该高亮哪一项
  get: () => route.name as string,

  // set: 当用户点击菜单项时，n-menu 会调用这里
  set: (newKey) => {
    // 执行路由跳转
    router.push({ name: newKey });
  },
});

// 渲染图标的辅助函数
function renderIcon(icon: Component) {
  return () => h(NIcon, null, { default: () => h(icon) });
}

// 菜单配置：在 Label 中嵌入 RouterLink 实现跳转
const menuOptions = [
  {
    label: () =>
      h(
        RouterLink,
        { to: { name: "department" } },
        { default: () => "部门管理" },
      ),
    key: "department",
    icon: renderIcon(BusinessOutline), // 使用大楼图标代表部门
  },
  {
    label: () =>
      h(
        RouterLink,
        { to: { name: "employee" } },
        { default: () => "员工管理" },
      ),
    key: "employee",
    icon: renderIcon(PeopleOutline), // 使用更合适的员工图标
  },
  
  {
    label: () =>
      h(
        RouterLink,
        { to: { name: "scheduling" } },
        { default: () => "排班管理" },
      ),
    key: "scheduling",
    icon: renderIcon(CalendarOutline), // 使用日历图标
  },
  {
    label: () =>
      h(RouterLink, { to: { name: "records" } }, { default: () => "考勤记录" }),
    key: "records",
    icon: renderIcon(ClipboardOutline), // 使用剪贴板图标
  },
];

// 计算当前页面名称（用于面包屑展示）
const currentRouteTitle = computed(() => {
  return (route.meta.title as string) || "概览";
});
</script>

<style scoped>
/* 视图切换动画 */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

/* 适配侧边栏高度 */
:deep(.n-layout-sider-scroll-container) {
  display: flex;
  flex-direction: column;
}
/* 面包屑文字切换动画 */
.breadcrumb-fade-enter-active,
.breadcrumb-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 进入时的状态：从下方 8px 处淡入 */
.breadcrumb-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

/* 离开时的状态：向中央上方淡出 */
.breadcrumb-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
