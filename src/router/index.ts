import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
    {
        path: '/',
        component: () => import('@/layouts/index.vue'),
        children:[
            {
                path: '',
                name: 'employee',
                component: () => import('@/pages/employee/index.vue'),
                meta:{
                    title: '员工管理'
                }
            },
            {
                path: 'department',
                name: 'department',
                component: () => import('@/pages/department/index.vue'),
                meta:{
                    title: '部门管理'
                }
            },
            {
                path: 'records',
                name: 'records',
                component: () => import('@/pages/records/index.vue'),
                meta:{
                    title: '考勤记录'
                }
            },
            {
                path: 'scheduling',
                name: 'scheduling',
                component: () => import('@/pages/scheduling/index.vue'),
                meta:{
                    title: '排班管理'
                }
            }
        ]
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes,
})

export default router