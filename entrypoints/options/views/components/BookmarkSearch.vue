<script lang="ts">
import { defineComponent, ref, reactive, computed, watch } from 'vue'
import { useAppStore } from '../../stores'
import { Search as IconSearch } from '@element-plus/icons-vue'

export default defineComponent({
    name : 'BookmarkSearch',
    props: {
        isOpened: { type: Boolean, default: false },
    },
    setup(props) {
        const appStore = useAppStore()

        const all_bookmarks = Object.values(appStore.bookmark_map)
        const state = reactive({
            search       : '',
            header_nav_id: appStore.curr_header_nav_id,
            bookmarks    : [] as $bookmark_item[],
        })

        const input_ref = ref()
        watch(() => props.isOpened, () => {
            input_ref.value?.focus()
        })

        watch(() => state.search, loadBookmarks)

        let timer: ReturnType<typeof setTimeout>
        function loadBookmarks() {
            timer && clearTimeout(timer)
            timer = setTimeout(() => {
                const val = state.search.trim()
                if ( !val ) {
                    state.bookmarks = []
                    return
                }

                const strs = val.split(' ').filter(s => !!s)
                state.bookmarks = all_bookmarks.filter((item) => {
                    const name = item.name.toLocaleLowerCase()
                    const desc = item.desc.toLocaleLowerCase()
                    return strs.every((s) => {
                        s = s.toLocaleLowerCase()
                        return name.includes(s) || desc.includes(s)
                    })
                })
            }, 50)
        }

        const empty_text$ = computed(() => {
            const is_empty = !!state.bookmarks.length
            return !state.search && is_empty ? '很抱歉，未搜索到您想要的内容！' : '请输入要搜索的内容'
        })

        // 打开书签
        function openUrl(url: string) {
            if (!url) return

            window.open(url, '_blank')
        }

        return { appStore, state, empty_text$, openUrl, input_ref, IconSearch }
    },
})
</script>

<template>
    <div style="height: 80vh; display: flex; flex-direction: column;">
        <ElInput
            ref="input_ref"
            v-model="state.search"
            clearable
            :prefix-icon="IconSearch"
            placeholder="请输入搜索的书签名称、描述"
        />
        <div style="padding: 8px 30px 0px 30px;">
            <span
                v-if="state.search && state.bookmarks.length"
                style="color: var(--el-text-color-placeholder); font-size: 13px;"
            >
                共搜索出 {{ state.bookmarks.length }} 个结果
            </span>
        </div>
        <div style="flex: 1; overflow: hidden;">
            <ElScrollbar :view-style="{ height: '100%' }">
                <div style="height: 15px" />
                <ElEmpty v-if="!state.bookmarks.length" :description="empty_text$" />
                <template v-else>
                    <template v-for="d in state.bookmarks" :key="d.id">
                        <div
                            :data-id="d.id"
                            :title="d.desc || d.name"
                            class="bookmark-item"
                            draggable="true"
                            @click="openUrl(d.url)"
                        >
                            <img v-if="d.icon" :src="d.icon" style="width: 16px; height: 16px; ">
                            <SvgIcon v-else name="bookmark" :size="16" color="var(--el-color-primary)" />
                            <span style="margin-left: 6px;">{{ d.name }} </span>
                        </div>
                        <ElDivider border-style="dashed" style="margin: 0;" />
                    </template>
                </template>
                <div style="height: 15px" />
            </ElScrollbar>
        </div>
    </div>
</template>

<style lang="scss" scoped>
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
</style>
