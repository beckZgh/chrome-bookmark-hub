
<script lang="ts" setup>
import { useAppStore } from '../../stores'
import { ref, reactive, h, onMounted  } from 'vue'
import { ElIcon       } from 'element-plus'
import { VueDraggable } from 'vue-draggable-plus'
import {
    Edit   as IconEdit,
    Delete as IconDelete,
    Plus   as IconPlus,
    Rank   as IconRank,
    Folder as IconFolder,
} from '@element-plus/icons-vue'

const tree_ref = ref()
const appStore = useAppStore()

const m = reactive({
    curr_cate: null as CateTreeItem | null,
})

onMounted(() => {
    m.curr_cate && tree_ref.value?.setCurrentKey(m.curr_cate.id)
})

// 左容器右键菜单
function handleLeftWrapContextmenu(e: MouseEvent) {
    e.stopPropagation()
    e.preventDefault()

    const items = [
        {
            label  : '新增分组',
            icon   : h(ElIcon, { size: 16 }, () => h(IconPlus)),
            onClick: () => { appStore.showEditBookmarkCateDialog() },
        },
    ]

    $utils.showContextMenu({ x: e.x, y: e.y, items })
}

// 树节点点击
function handleNodeClick(data: CateTreeItem) {
    m.curr_cate = data
}

// 树节点排序完毕
function handleNodeDrop(drageNode: any, targetNode: any, position: string ) {
    const drageNodeData  = drageNode.data  as CateTreeItem // 拖拽元素
    const targetNodeData = targetNode.data as CateTreeItem // 拖至目标元素

    if (position === 'inner') {
        // 根级组件处理删除数据
        if (drageNodeData.parentId !== 'root') {
            // 原数组删除
            const dragParentChildren = appStore.cate_map[drageNodeData.parentId]?.children || []
            const dragIdx  = dragParentChildren.findIndex(item => item.id === drageNodeData.id)
            const dragItem = dragIdx !== -1 ? dragParentChildren.splice(dragIdx, 1)[0] : null
            if (dragItem) targetNodeData.children.push(dragItem)
        } else {
            targetNodeData.children.push(drageNodeData)
        }

        drageNodeData.parentId = targetNodeData.id
    } else {
        // 同层级排序
        if (drageNodeData.parentId === targetNodeData.parentId && drageNodeData.parentId !== 'root' ) {
            // 所在列表
            const parentChildren = appStore.cate_map[drageNodeData.parentId]?.children || []

            // 原数组删除
            const dragIdx  = parentChildren.findIndex(item => item.id === drageNodeData.id)
            const dragItem = dragIdx !== -1 ? parentChildren.splice(dragIdx, 1)[0] : null

            const targetIdx = parentChildren.findIndex(item => item.id === targetNodeData.id)
            if (dragItem && targetIdx !== -1) {
                if (position === 'before') {
                    parentChildren.splice(targetIdx, 0, dragItem)
                } else {
                    parentChildren.splice(targetIdx + 1, 0, dragItem)
                }
            }

        // 跨层级
        } else {
            let dragItem: any = drageNodeData

            // 根级组件处理删除数据
            if (drageNodeData.parentId !== 'root') {
                // 原数组删除
                const dragParentChildren = appStore.cate_map[drageNodeData.parentId]?.children || []
                const dragIdx  = dragParentChildren.findIndex(item => item.id === drageNodeData.id)
                dragItem = dragIdx !== -1 ? dragParentChildren.splice(dragIdx, 1)[0] : null
            }

            // 插入至目标位置
            if (targetNodeData.parentId !== 'root') {
                const targetParentChildren = appStore.cate_map[targetNodeData.parentId]?.children || []
                const targetIdx = targetParentChildren.findIndex(item => item.id === targetNodeData.id)
                if (dragItem && targetIdx !== -1) {
                    if (position === 'before') {
                        targetParentChildren.splice(targetIdx, 0, dragItem)
                    } else {
                        targetParentChildren.splice(targetIdx + 1, 0, dragItem)
                    }
                }
            }

            drageNodeData.parentId = targetNodeData.parentId
        }
    }
}

// 树节点右键菜单
function handleNodeContextmenu(e: MouseEvent, data: CateTreeItem) {
    const items = [
        {
            label  : '修改分组',
            icon   : h(ElIcon, { size: 16 }, () => h(IconEdit)  ),
            onClick: () => { appStore.showEditBookmarkCateDialog(data) },
        },
        {
            label  : '删除分组',
            icon   : h(ElIcon, { size: 16 }, () => h(IconDelete)),
            onClick: () => {
                tree_ref.value?.remove(data.id)

                // 同步数据
                const parentChildren = appStore.getChildrenByParentId(data.parentId)
                const idx = parentChildren.findIndex(item => item.id === data.id)
                if (idx !== -1) parentChildren.splice(idx, 1)

                // 清空右侧内容
                if (m.curr_cate?.id === data.id) {
                    m.curr_cate = null
                }
            },
        },
    ]

    $utils.showContextMenu({ x: e.x, y: e.y, items })
}

// -----------------------------------------------------------------------------------------------

// 右容器右键菜单
function handleRightWrapContextmenu(e: MouseEvent) {
    e.stopPropagation()
    e.preventDefault()

    const curr_cate_id = m.curr_cate?.id || ''

    const items = [
        {
            label  : '新增分组',
            icon   : h(ElIcon, { size: 16 }, () => h(IconPlus)),
            onClick: () => {
                appStore.showEditBookmarkCateDialog(undefined, appStore.cate_map[curr_cate_id])
            },
        },
    ]

    if (curr_cate_id) {
        items.unshift({
            label  : '新增书签',
            icon   : h(ElIcon, { size: 16 }, () => h(IconPlus)),
            onClick: () => { appStore.showEditBookmarkDialog(curr_cate_id) },
        })
    }

    $utils.showContextMenu({ x: e.x, y: e.y, items })
}


// 书签项右键菜单
function handleRightItemContextmenu(e: MouseEvent, data: CateTreeItem | $bookmark_item) {
    e.stopPropagation() // 阻止事件冒泡
    e.preventDefault()  // 阻止默认事件

    const items: any[] = [
        {
            label  : '移动至',
            icon   : h(ElIcon, { size: 16 }, () => h(IconRank)),
            onClick: () => { appStore.showMoveDialog(data) },
        },
    ]

    if (data.type === 'floder') {
        items.unshift(
            {
                label  : '修改分组',
                icon   : h(ElIcon, { size: 16 }, () => h(IconEdit)),
                onClick: () => { appStore.showEditBookmarkCateDialog(data) },
            },
            {
                label  : '删除分组',
                icon   : h(ElIcon, { size: 16 }, () => h(IconDelete)),
                divided: 'down' as const,
                onClick: () => {
                    tree_ref.value?.remove(data.id)

                    // 同步数据
                    const parentChildren = appStore.getChildrenByParentId(data.parentId)
                    const idx = parentChildren.findIndex(item => item.id === data.id)
                    if (idx !== -1) parentChildren.splice(idx, 1)
                },
            },
        )
    } else if (data.type === 'bookmark') {
        items.unshift(
            {
                label  : '修改书签',
                icon   : h(ElIcon, { size: 16 }, () => h(IconEdit)),
                onClick: () => {
                    appStore.showEditBookmarkDialog(m.curr_cate?.id || '', data as $bookmark_item)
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
        )
    }

    $utils.showContextMenu({ x: e.x, y: e.y, items })
}

// 书签项点击
function handleRightItemClick(data: CateTreeItem | $bookmark_item) {
    if (data.type === 'floder') {
        m.curr_cate = data
    }
}

function onDragStart(e: any) {
    const id = e.target.dataset.id
    if ( !id ) return

    e.dataTransfer.setData('id', id)
}

function onDragEneter(e: any) {
    e.fromElement?.classList.add('is-drop')
}

function onDragLeave(e: any) {
    e.fromElement?.classList.remove('is-drop')
}

function onDrop(e: any, data: CateTreeItem) {
    e.target.offsetParent?.classList.remove('is-drop')
    const id = e.dataTransfer.getData('id')

    const d = appStore.cate_map[id] || appStore.bookmark_map[id]
    if ( !d ) return

    const oldParentId = d.parentId

    // 同步数据
    const parentChildren = appStore.getChildrenByParentId(oldParentId)
    const idx = parentChildren.findIndex(item => item.id === d.id)
    if (idx === -1) return false

    // 移除所在列表数据
    const item = parentChildren.splice(idx, 1)[0]
    // 更新父级
    item.parentId = data.id
    // 移动至新父级列表
    data.children.push(item)

    // 处理分类列表展示
    if (item.type === 'floder') {
        // 移除旧的父级分类列表
        const oldParentChildrenx = appStore.cate_map[oldParentId]?.childrenx
        const idx = oldParentChildrenx.findIndex(old_item => old_item.id === item.id)
        if (idx !== -1) oldParentChildrenx.splice(idx, 1)

        // 移动至新的父级分类列表
        data.childrenx.push(item as CateTreeItem)
    }
}
</script>

<template>
    <div class="wrap-content">
        <div v-if="appStore.tree_cates.length" class="wrap-content__left" @contextmenu="handleLeftWrapContextmenu">
            <ElScrollbar>
                <ElTree
                    ref="tree_ref"
                    highlight-current draggable
                    node-key="id"
                    empty-text="暂无数据"
                    :data="appStore.tree_cates"
                    :expand-on-click-node="false"
                    :props="{ label: 'name', children: 'childrenx' }"
                    @node-click="handleNodeClick"
                    @node-contextmenu="handleNodeContextmenu"
                    @node-drop="handleNodeDrop"
                >
                    <template #default="{ data }">
                        <div
                            style="display: flex; align-items: center;"
                            :class="{ 'is-list-mode': data.renderType === 'list' }"
                            @dropover.prevent
                            @dragenter="onDragEneter"
                            @dragleave="onDragLeave"
                            @drop="onDrop($event, data)"
                        >
                            <ElIcon>
                                <IconFolder />
                            </ElIcon>
                            <span style="flex: 1; margin-left: 6px;">{{ data.name }}</span>
                        </div>
                    </template>
                </ElTree>
                <div style="height: 15px" />
            </ElScrollbar>
        </div>
        <div class="wrap-content__right" @contextmenu="handleRightWrapContextmenu">
            <ElScrollbar :view-style="{ padding: '15px 30px' }">
                <template v-if="m.curr_cate?.children">
                    <VueDraggable v-model="m.curr_cate.children" :animation="150">
                        <div
                            v-for="d in m.curr_cate.children"
                            :key="d.id"
                            :data-id="d.id"
                            :title="('desc' in d ? d.desc : undefined) || d.name"
                            class="bookmark-item"
                            draggable="true"
                            @dragstart="onDragStart"
                            @click="handleRightItemClick(d)"
                            @contextmenu="handleRightItemContextmenu($event, d)"
                        >
                            <template v-if="d.type === 'floder'">
                                <ElIcon :size="16">
                                    <IconFolder />
                                </ElIcon>
                                <span style="margin-left: 6px;">{{ d.name }} </span>
                            </template>
                            <template v-else-if="d.type === 'bookmark'">
                                <img v-if="d.icon" :src="d.icon" style="width: 16px; height: 16px; ">
                                <SvgIcon v-else name="bookmark" :size="16" color="var(--el-color-primary)" />
                                <span style="margin-left: 6px;">{{ d.name }} </span>
                            </template>
                        </div>
                    </VueDraggable>
                </template>
                <ElEmpty v-else description="暂无数据" style="margin-top: 10%" />
            </ElScrollbar>
        </div>
    </div>
</template>

<style lang="scss" scoped>
.wrap-content {
    display: flex;
    overflow: hidden;

    &__left {
        width: 200px;
        border-right: 1px solid var(--el-border-color-lighter);

        :deep(.el-tree-node__content) {
            position: relative;
            height: 38px;
            user-select: none;
        }
    }

    &__right {
        flex: 1;
        overflow: hidden;
        box-sizing: border-box;
    }
}

.bookmark-item {
    display: flex;
    align-items: center;
    font-size: 14px;
    width: 100%;
    padding: 14px 30px;
    box-sizing: border-box;
    cursor: pointer;

    > span {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        line-height: 1.2;
    }

    &:hover {
        background-color: var(--el-fill-color-light);
    }

    &.is-selected {
        background-color: var(--el-color-primary-light-9);
    }
}

:deep(.el-tree .el-tree-node .el-tree-node__content.is-drop) {
    background-color: var(--el-color-primary);
}

.is-list-mode {
    :deep(.el-icon) {
        color: var(--el-color-primary);
    }
}
</style>
