import 'virtual:svg-icons-register'
import 'normalize.css'
import 'element-plus/dist/index.css'
import '@imengyu/vue3-context-menu/lib/vue3-context-menu.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import '@/components/theme-chalk/index.scss'
import './styles/index.scss'

import '@/components/utils/init'
import ElementPlus    from 'element-plus'
import ContextMenu    from '@imengyu/vue3-context-menu'
import BaseComponents from '@/components/init'

import { createApp } from 'vue'
import { stores    } from './stores'

import App from './views/index.vue'

const app = createApp(App)

app.use(stores)
app.use(ElementPlus)
app.use(BaseComponents)
app.use(ContextMenu)

app.mount('#app')
