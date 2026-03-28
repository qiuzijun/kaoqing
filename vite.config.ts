import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import AutoImport from "unplugin-auto-import/vite";
import { NaiveUiResolver } from "unplugin-vue-components/resolvers";
import Components from "unplugin-vue-components/vite";
import compression from "vite-plugin-compression";
import path from "path";
// https://vite.dev/config/
export default defineConfig({
  base: "/kaoqing/", // 【关键】改为相对路径，适配 OSS 环境
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  plugins: [
    vue(),
    tailwindcss(),
    AutoImport({
      imports: [
        "vue",
        {
          "naive-ui": ["useDialog", "useMessage", "useNotification", "useLoadingBar"],
        },
      ],
    }),
    Components({
      resolvers: [NaiveUiResolver()],
    }),
    // 自动生成 .gz 文件，OSS 开启 Gzip 后可以极大提升加载速度
    compression({
      threshold: 10240, // 超过 10kb 则压缩
      algorithm: "gzip",
      ext: ".gz",
    }),
  ],

  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false, // 生产环境关闭 sourcemap
    chunkSizeWarningLimit: 1500, // 提高大文件报警阈值（Naive UI 比较大）
    rollupOptions: {
      output: {
        // 分块策略：将大型库独立打包，方便浏览器缓存
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("naive-ui")) return "naive-ui";
            if (id.includes("vxe-table") || id.includes("xe-utils")) return "vxe-table";
            if (id.includes("exceljs")) return "exceljs";
            return "vendor"; // 其他第三方库
          }
        },
        // 资源文件分类
        chunkFileNames: "js/[name]-[hash].js",
        entryFileNames: "js/[name]-[hash].js",
        assetFileNames: "[ext]/[name]-[hash].[ext]",
      },
    },
  },
});
