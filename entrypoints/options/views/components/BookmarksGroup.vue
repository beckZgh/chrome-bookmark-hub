<script setup lang="ts">
import type { PropType } from 'vue'
import { computed, ref, watch } from 'vue'
import { useAppStore } from '../../stores'

const props = defineProps({
    item: { type: Object as PropType<$bookmark_cate_item>, default: () => ({}) },
    type: { type: String as PropType<string>, default: 'card' }, // card | list
})

defineEmits(['open', 'bookmark-contextmenu', 'cate-contextmenu'])

const appStore = useAppStore()

const curr_filter_cate_id = ref('')

// 过滤出子项作为筛选项
const filter_cates$ = computed(() => {
    const children = props.item ? (props.item.children || []) : []
    return children.filter(item => item.type === 'floder')
})

watch(filter_cates$, (cates) => {
    // 存在则不处理
    if (cates.length && curr_filter_cate_id.value) {
        const item = cates.find(item => item.id === curr_filter_cate_id.value)
        if (item) return
    }

    // 默认显示第一项
    curr_filter_cate_id.value = cates[0]?.id || ''
}, { immediate: true })

// 递归分类，将所有分类的书签收集到数组中
const bookmarks$ = computed(() => appStore.getBookmarksByParentId(props.item?.id))

const visible_bookmarks$ = computed(() => {
    if (!curr_filter_cate_id.value) {
        return bookmarks$.value
    } else {
        return bookmarks$.value.filter(item => item.parentId === curr_filter_cate_id.value)
    }
})
</script>

<template>
    <div :id="`nav-${ item.id }`" class="nav-wrap">
        <div class="nav-wrap__title">
            <span style="font-size: 18px;">{{ item.name }}</span>
            <template v-if="filter_cates$.length">
                <ElDivider direction="vertical" style="margin: 0 20px;" />
                <span
                    v-for="c in filter_cates$"
                    :key="c.id"
                    class="nav-wrap__filter-item"
                    :class="{ active: curr_filter_cate_id === c.id }"
                    @click="curr_filter_cate_id = c.id"
                >
                    {{ c.name }}
                </span>
            </template>
        </div>
        <!-- 列表模式 -->
        <div v-if="type === 'list'" style="padding: 0 20px;">
            <div class="list-item-wrap">
                <div v-for="item in visible_bookmarks$" :key="item.id">
                    <a
                        class="list-item"
                        :href="item.url"
                        target="_blank"
                        :title="item.name"
                        @contextmenu="$emit('bookmark-contextmenu', $event, item)"
                    >
                        <div class="list-item__head">
                            <div class="list-item__icon-wrap">
                                <img v-if="item.icon" :src="item.icon">
                                <SvgIcon v-else name="bookmark" :size="20" color="var(--el-color-success)" />
                            </div>
                            <h3 class="list-item__title">{{ item.name }}</h3>
                        </div>
                    </a>
                </div>
            </div>
        </div>
        <!-- 卡片模式 -->
        <ElRow v-else :gutter="15" style="padding: 0 20px;">
            <ElCol v-for="item in visible_bookmarks$" :key="item.id" :span="6">
                <a
                    class="bookmark-item"
                    :href="item.url"
                    target="_blank"
                    :title="item.name"
                    @contextmenu="$emit('bookmark-contextmenu', $event, item)"
                >
                    <div class="bookmark-item__head">
                        <div class="bookmark-item__icon-wrap">
                            <img v-if="item.icon" :src="item.icon">
                            <SvgIcon v-else name="bookmark" :size="20" color="var(--el-color-success)" />
                        </div>
                        <h3 class="bookmark-item__title">{{ item.name }}</h3>
                    </div>
                    <div class="bookmark-item__desc">
                        <span>
                            {{ item.desc }}
                        </span>
                    </div>
                </a>
            </ElCol>
        </ElRow>
    </div>
</template>

<style lang='scss' scoped>
.nav-wrap {
    border-radius: 6px;

    &__title {
        display: flex;
        align-items: center;
        height: 50px;
        position: relative;
        font-size: 16px;
        padding: 0 20px;
        margin-left: 4px;
        margin-bottom: 12px;
        color: var(--el-text-color-secondary);

        &::after {
            content: '';
            position: absolute;
            left: 20px;
            right: 20px;
            height: 1px;
            bottom: 0;
            background-color: var(--el-border-color-lighter);
        }
    }

    &__filter-item {
        margin-right: 16px;
        font-size: 13px;
        cursor: pointer;

        &:hover {
            color: var(--el-color-primary);
        }

        &.active {
            color: var(--el-color-primary);
        }
    }
}

.bookmark-wrap {
    display: flex;
    flex-wrap: wrap;
    padding: 0 20px;
}

.bookmark-item {
    display: block;
    padding: 15px 10px;
    border-radius: 6px;
    margin-bottom: 15px;
    background: var(--white);
    transition: all .3s;
    text-decoration: none;
    overflow: hidden;

    &__head {
        display: flex;
        align-items: center;
        margin-bottom: 6px;
        line-height: 1.4;
    }

    &__title {
        font-size: 16px;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        margin: 0;
        color: var(--el-text-color-primary);
    }

    &__icon-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        min-width: 40px;
        border-radius: 50%;
        overflow: hidden;

        img {
            max-width: 30px;
            max-height: 30px;
            vertical-align: middle;
        }
    }

    &__desc {
        min-height: 16px;
        font-size: 12px;
        padding-left: 40px;
        line-height: 1.4;
        color: var(--el-text-color-secondary);
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
        line-clamp: 2;
        -webkit-line-clamp: 2;
    }

    &:hover {
        transform: translateY(-0.25rem);
        box-shadow: 0 0 #0000;
        transition-property: all;
        transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
        transition-duration: 300ms;
    }
}


// 列表模式

.list-item-wrap {
    background-color: var(--white);
    border-radius: 6px;
    padding: 15px 0;
}

.list-item {
    display: block;
    padding: 0 10px;
    overflow: hidden;
    text-decoration: none;

    &__head {
        display: flex;
        align-items: center;
    }

    &__title {
        font-size: 16px;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--el-text-color-primary);
    }

    &__icon-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        min-width: 40px;
        height: 40px;
        border-radius: 50%;
        overflow: hidden;

        img {
            max-width: 30px;
            max-height: 30px;
            vertical-align: middle;
        }
    }

    &__desc {
        min-height: 16px;
        font-size: 12px;
        padding-left: 40px;
        line-height: 1.4;
        color: var(--el-text-color-secondary);
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
        line-clamp: 2;
        -webkit-line-clamp: 2;
    }

    &:hover {
       background-color: var(--el-fill-color-light);
    }
}
</style>
