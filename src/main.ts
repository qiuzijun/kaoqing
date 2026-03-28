import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/main.css'
// 1. 引入 Vxe UI (核心 UI 组件库)
import VxeUI from 'vxe-pc-ui'
import 'vxe-pc-ui/lib/style.css'

// 2. 引入 Vxe Table (表格核心)
import VXETable from 'vxe-table'
import 'vxe-table/lib/style.css'

const app = createApp(App)
app.use(router)
app.use(VxeUI)
app.use(VXETable)
app.mount('#app')
