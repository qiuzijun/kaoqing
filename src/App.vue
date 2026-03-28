<template>
  <n-config-provider :locale="zhCN" :date-locale="dateZhCN">
    <!-- 必须包裹这两层，下面的组件才能使用 useMessage 和 useDialog -->
    <n-dialog-provider>
      <n-message-provider>
        <router-view />
      </n-message-provider>
    </n-dialog-provider>
  </n-config-provider>
</template>
<script setup lang="ts">
import { zhCN, dateZhCN } from "naive-ui";
</script>
