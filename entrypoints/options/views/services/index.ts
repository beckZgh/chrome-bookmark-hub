
import { h, ref } from 'vue'
import { showDialog } from '@/components/base/dialog'
import { showDrawer } from '@/components/base/drawer'
import BookmarkSearch from '../components/BookmarkSearch.vue'
import BookmarkManage from '../components/BookmarkManage.vue'
import BookmarkImportWithExport from '../components/BookmarkImportWithExport.vue'

export function showBookmarkSearchDialog() {
    const is_opened = ref(false)
    showDialog({
        title     : '书签搜索',
        width     : 1000,
        showFooter: false,
        onOpened  : () => { is_opened.value = true },
        onClosed  : () => { is_opened.value = false },
        render    : () => h(BookmarkSearch, { isOpened: is_opened.value }),
    })
}

export function showBookmarkManageDialog() {
    showDrawer({
        title     : '书签管理',
        titleStyle: {
            fontSize: '16px',
        },
        renderHeaderExtra: () => h(BookmarkImportWithExport),
        width            : 1000,
        showFooter       : false,
        render           : () => h(BookmarkManage),
    })
}

