<script setup lang="ts">
import { ref, watch, h, onMounted, onUnmounted } from 'vue'
import { useAppStore } from '../stores'
import { ElIcon      } from 'element-plus'
import { Setting as IconSetting, Paperclip as IconPaperclip ,
    Search as IconSearch,
    Edit   as IconEdit,
    Delete as IconDelete,
    Rank   as IconRank,
} from '@element-plus/icons-vue'

import {
    showBookmarkSearchDialog,
    showBookmarkManageDialog,
} from './services'
import BookmarksGroup from './components/BookmarksGroup.vue'

const appStore   = useAppStore()
const scroll_ref = ref()

let content_wrap_el: HTMLElement | null = null

onMounted(() => {
    document.addEventListener('keydown', handleCtrlKey)
    content_wrap_el = document.getElementById('content_wrap')
})

onUnmounted(() => {
    document.removeEventListener('keydown', handleCtrlKey)
})

function handleCtrlKey(e: KeyboardEvent) {
    // 检测 Ctrl（或 Command 键，针对 Mac）与 K 键同时按下
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        showBookmarkSearchDialog()
    }
}

// 重置滚动条
watch(() => appStore.curr_header_nav_id, () => {
    scroll_ref.value?.setScrollTop(0)
})

// 点击导航
function handleNavClick(item: $bookmark_cate_item) {
    if (!content_wrap_el) return

    const el  = content_wrap_el.querySelector(`#nav-${ item.id }`) as HTMLElement
    if ( !el ) return

    const top = el.offsetTop - (content_wrap_el.offsetTop - 46)
    scroll_ref.value?.setScrollTop(top)
}

// 打开书签
function openUrl(url: string) {
    if (!url) return

    window.open(url, '_blank')
}

// 处理书签右键菜单
function handleBookmarkContextmenu(e: MouseEvent, data: $bookmark_item) {
    e.stopPropagation() // 阻止事件冒泡
    e.preventDefault()  // 阻止默认事件

    const items = [
        {
            label  : '修改书签',
            icon   : h(ElIcon, { size: 16 }, () => h(IconEdit)),
            onClick: () => {
                appStore.showEditBookmarkDialog(data.parentId, data)
            },
        },
        {
            label  : '删除书签',
            icon   : h(ElIcon, { size: 16 }, () => h(IconDelete)),
            divided: 'down' as const,
            onClick: () => {
                // 同步数据
                const parentChildren = appStore.getChildrenByParentId(data.parentId)
                const idx = parentChildren.findIndex(item => item.id === data.id)
                if (idx !== -1) parentChildren.splice(idx, 1)
            },
        },
        {
            label  : '移动至',
            icon   : h(ElIcon, { size: 16 }, () => h(IconRank)),
            onClick: () => { appStore.showMoveDialog(data) },
        },
    ]

    $utils.showContextMenu({ x: e.x, y: e.y, items })
}

// 处理顶部菜单指令
function handleHeaderMenuCommand(command: 'manage' | 'user-setting') {
    switch (command) {
        case 'manage': { showBookmarkManageDialog(); break }
    }
}
</script>

<template>
    <div class="app">
        <div class="app-header">
            <div class="logo">
                <SvgIcon name="bookmark" :size="26" style="min-width: 26px;" />
                <span style="margin-left: 3px;">BookmarkHub</span>
            </div>
            <div style="flex: 1;  display: flex; justify-content: center;">
                <div
                    v-for="(item, idx) in appStore.header_navs$"
                    :key="item.id"
                    :index="idx"
                    class="nav-item"
                    :class="{ active: appStore.curr_header_nav_id === item.id }"
                    @click="appStore.switchHeaderNav(item)"
                >
                    {{ item.name }}
                </div>
            </div>
            <ElButton :icon="IconSearch" text @click="showBookmarkSearchDialog" />
            <ElDivider direction="vertical" style="margin-right: 16px;" />
            <ElDropdown trigger="click" @command="handleHeaderMenuCommand">
                <ElButton :icon="IconSetting" text style="font-size: 18px;" />
                <template #dropdown>
                    <ElDropdownMenu>
                        <ElDropdownItem :icon="IconPaperclip" command="manage">
                            <div style="min-width: 120px;">书签管理</div>
                        </ElDropdownItem>
                        <ElDropdownItem :icon="IconSetting" command="user-setting">
                            <div style="min-width: 120px;">偏好设置</div>
                        </ElDropdownItem>
                    </ElDropdownMenu>
                </template>
            </ElDropdown>
        </div>
        <div class="app-content">
            <div style="display: flex; width: 100%; height: 100%;">
                <div v-if="appStore.sidebar_navs$.length" class="app-sidebar">
                    <ElScrollbar>
                        <div style="height: 20px;" />
                        <template v-for="nav in appStore.sidebar_navs$" :key="nav.id">
                            <div v-if="appStore.cate_map[nav.id]" class="sidebar-nav-item" @click="handleNavClick(nav)">
                                {{ nav.name }}
                            </div>
                        </template>
                        <div style="height: 20px;" />
                    </ElScrollbar>
                </div>

                <div id="content_wrap" style="flex: 1; overflow: hidden;">
                    <ElScrollbar v-if="appStore.sidebar_navs$.length"  ref="scroll_ref" :view-style="{ padding: '0 15px' }">
                        <div style="height: 16px;" />
                        <template v-for="nav in appStore.sidebar_navs$" :key="nav.id">
                            <BookmarksGroup
                                v-if="appStore.cate_map[nav.id]"
                                :type="appStore.curr_header_nav_type"
                                :item="nav"
                                @open="openUrl"
                                @bookmark-contextmenu="handleBookmarkContextmenu"
                            />
                        </template>
                        <div style="height: 80vh;" />
                    </ElScrollbar>
                    <ElEmpty v-else style="margin-top: 15vh" description="暂无书签" />
                </div>
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>
.sidebar-nav-item {
    font-size: 14px;
    line-height: 36px;
    padding: 0 15px;
    box-sizing: border-box;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;

    &:hover {
        color: var(--el-color-primary);
        background-color: var(--el-fill-color-light);
    }
}
</style>
