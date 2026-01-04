import { defineConfig } from 'wxt'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'            // 处理 svg 图标加载
import { resolve } from 'node:path'

// See https://wxt.dev/api/config.html
export default defineConfig({
    modules: [
        '@wxt-dev/module-vue',
    ],
    manifest: {
        permissions: [
            'tabs',
            'storage'   , // 允许插件使用浏览器的存储API（如chrome.storage或browser.storage）保存和读取数据，适用于存储用户设置、缓存内容等
            'activeTab' , // 允许插件在用户主动激活（如点击扩展图标）时临时访问当前活动标签页的内容，无需预先声明host_permissions
            'background', // 允许插件在后台运行脚本（如background service worker），处理持续性任务、监听事件等
            'bookmarks' , // 允许插件访问和修改用户的书签，例如创建、删除或组织书签
        ],
        host_permissions: [
            '<all_urls>', // 允许访问所有域名
        ],
        action: {}, // 无弹窗操作
    },
    vite: (env) => {
        return {
            plugins: [
                // 处理 svg 图标加载
                createSvgIconsPlugin({
                    iconDirs   : [resolve(__dirname, 'assets/svg')],
                    symbolId   : 'icon-[dir]-[name]',
                    svgoOptions: env.command === 'build',
                }),
            ],
        }
    },
})
