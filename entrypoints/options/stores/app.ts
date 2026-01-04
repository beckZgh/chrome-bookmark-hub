
import { defineStore } from 'pinia'
import { computed, reactive, toRefs, watch } from 'vue'
import { showFormDialog    } from '@/components/base/form-render'
import { nanoid            } from 'nanoid'
import { parseBookmarkHtml } from '../utils/parse-bookmark'
import { cloneDeep, isString } from 'lodash-es'
import { storage } from '#imports'

let saveTimer: ReturnType<typeof setTimeout> | null = null
export const useAppStore = defineStore('app', () => {

    const state = reactive({
        tree_cates          : [] as CateTreeItem[],                                             // 树结构分类
        cate_map            : {} as Record<string, CateTreeItem>,                               // 分类映射
        bookmark_map        : {} as Record<string, $bookmark_item>,                             // 书签映射
        curr_header_nav_id  : '',                                                               // 当前顶栏导航编码
        curr_header_nav_type: 'card',                                                           // 当前顶栏导航渲染类型
    })

    // 持久化
    watch(() => [state.tree_cates, state.bookmark_map], () => {
        saveBookmarks()
    }, { deep: true })

    // 顶栏导航
    const header_navs$ = computed(() => state.tree_cates)

    // 侧栏导航
    const sidebar_navs$ = computed(() => {
        const item = state.tree_cates.find(item => item.id === state.curr_header_nav_id)
        if ( !item ) return []

        return item.childrenx || []
    })

    init()
    async function init() {
        const data = await loadBookmarks()
        data && initData(data)
    }

    function initData(data: ParseBookmarkInfo[]) {
        const { cate_map, bookmark_map, tree_cates } = loadData(data)

        state.cate_map     = cate_map
        state.bookmark_map = bookmark_map
        state.tree_cates   = tree_cates

        // 默认选中第一项导航
        const first_cate = state.tree_cates[0]
        if (first_cate) {
            state.curr_header_nav_id   = first_cate.id         || ''
            state.curr_header_nav_type = first_cate.renderType || 'card'
        }
    }

    // 读取数据
    function loadData(data: $bookmark_cate_item[]) {
        const cate_map           = {} as Record<string, CateTreeItem>
        const bookmark_map       = {} as Record<string, $bookmark_item>
        const tree_cates         = [] as CateTreeItem[]

        const load = (data: ($bookmark_cate_item | $bookmark_item)[], arr: ($bookmark_cate_item | $bookmark_item)[]) => {
            data.forEach((d) => {
                if (!d.id) return
                if (d.type === 'floder') {
                    const o: CateTreeItem = {
                        parentId  : d.parentId,
                        id        : d.id,
                        name      : d.name,
                        type      : d.type,
                        renderType: d.renderType || 'card',
                        children  : [],
                        childrenx : [],
                    }
                    cate_map[o.id] = o
                    arr.push(o)

                    load(d.children, o.children)
                } else if (d.type === 'bookmark') {
                    bookmark_map[d.id] = d
                    arr.push(d)
                }
            })
        }
        load(data, tree_cates)

        // 生成目录列表
        for (const item of Object.values(cate_map)) {
            item.childrenx = item.children.filter(c => c.type === 'floder')
        }

        return { cate_map, bookmark_map, tree_cates }
    }

    // 切换顶部导航
    function switchHeaderNav(item: $bookmark_cate_item) {
        state.curr_header_nav_id   = item.id
        state.curr_header_nav_type = item.renderType || 'card'
    }

    // 导入数据
    async function importData(fileType: string) {
        console.log($utils)
        // 选择文件
        const file = await $utils.chooseMedia({ accept: `.${ fileType }` })
        if ( !file ) return

        // 读取文件
        const res = await $utils.readFile(file)
        if ( !res.ok ) return $utils.errorMsg(res.err)

        // 解析书签
        let data = null
        if (fileType === 'html') {
            data = parseBookmarkHtml(res.data)
        } else if (fileType === 'json') {
            try {
                data = JSON.parse(res.data)
            } catch (error) {}
        }
        if (!data) return $utils.showAlert('未识别到书签')

        // 检测到已存在书签数据, 是否覆盖当前数据？
        if (state.tree_cates.length) {
            const ok = await $utils.showConfirm('检测到已存在书签数据 (默认合并数据), 是否覆盖当前数据？')
            if (ok) {
                initData(data)
                $utils.successMsg('导入成功并覆盖')
                return
            }
        }

        // 合并数据
        const { cate_map, bookmark_map, tree_cates } = loadData(data)

        Object.assign(state.cate_map, cate_map)
        Object.assign(state.bookmark_map, bookmark_map)
        state.tree_cates.push(...tree_cates)

        $utils.successMsg('导入成功')
    }

    // 导出数据
    function exportData(fileType: string) {
        // 生成树结构数据
        const data = getBookmarksTreeData()

        let res = { ok: false, err: '' }
        if (fileType === 'html') {
            res = $utils.downloadHtml(`bookmarks_${ getTodayDate() }.html`, exportHtmlBookmark(data))
        } else {
            res = $utils.downloadJson(`bookmarks_${ getTodayDate() }.json`, data)
        }
        if ( !res.ok ) $utils.showAlert(res.err)
    }

    // 取得指定父级子项列表
    function getChildrenByParentId(parentId: string) {
        if (parentId === 'root') {
            return state.tree_cates
        } else {
            return state.cate_map[parentId]?.children || []
        }
    }

    // 取得书签树结构数据
    function getBookmarksTreeData() {
        const data = cloneDeep(state.tree_cates)
        const loadChildren = (item: CateTreeItem | $bookmark_item) => {
            if (item.type !== 'floder') return

            const childrenx = item.childrenx || []
            Reflect.deleteProperty(item, 'childrenx')

            childrenx.forEach(c => loadChildren(c as CateTreeItem))
        }
        data.forEach(d => loadChildren(d))
        return data
    }

    function getTodayDate() {
        const d = new Date()
        const yy = d.getFullYear()
        const mm = d.getMonth() + 1
        const dd = d.getDate()

        return `${ yy }_${ `0${ mm }`.slice(-2) }_${ `0${ dd }`.slice(-2) }`
    }

    function exportHtmlBookmark(data: any) {
        // 生成 HTML 的头部和根标签
        let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
        <META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
        <TITLE>Bookmarks</TITLE>
        <H1>Bookmarks</H1>
        <DL><p>\n`

        // 递归生成书签内容
        function generateHTML(nodes: any[]) {
            let result = ''
            nodes.forEach((node) => {
                if ('children' in node) {
                    // 如果是分类节点，创建文件夹
                    result += `  <DT><H3>${ node.name }</H3>\n`
                    result += `  <DL><p>\n`
                    if (node.children) {
                        result += generateHTML(node.children) // 递归处理子节点
                    }
                    result += `  </DL><p>\n`
                } else {
                    // 如果是普通节点，创建书签链接
                    const url = node.url || '#' // 如果没有 URL，默认使用 "#"
                    result += `  <DT><A HREF="${ url }">${ node.name }</A>\n`
                }
            })
            return result
        }

        // 生成书签内容
        html += generateHTML(data)

        // 关闭根标签
        html += '</DL><p>'

        return html
    }

    // 通过分类编码查找所属下的所有书签
    function getBookmarksByParentId(parentId: string) {
        const cate = parentId ? state.cate_map[parentId] : null
        if ( !cate ) return []

        // 递归 list，将所有子项的 url 收集到数组中
        const arr = [] as $bookmark_item[]
        const load = (cate: CateTreeItem) => {
            cate.children.forEach((item) => {
                if (item.type === 'floder') {
                    load(item)
                } else if (item.type === 'bookmark') {
                    arr.push(item)
                }
            })
        }
        load(cate)

        return arr
    }

    // 编辑分组
    function showEditBookmarkCateDialog(item?: CateTreeItem, parentItem?: CateTreeItem) {
        showFormDialog({
            title: item ? '修改分组' : '添加分组',
            model: {
                name      : item ? item.name : '',
                renderType: item ? item.renderType : 'card',
            },
            width : '400px',
            schema: `
                分组名称*: name@input
                渲染类型 : renderType@select
            `,
            schemaConfig: {
                name      : { props: { autofocus: true } },
                renderType: {
                    options: [
                        { label: '卡片模式', value: 'card' },
                        { label: '列表模式', value: 'list' },
                    ],
                },
            },
            submit: async (model) => {
                // 修改分组
                if (item) {
                    item.name = model.name.trim()
                    item.renderType = model.renderType

                // 新增分组
                } else {
                    const o: CateTreeItem = {
                        parentId  : parentItem?.id || 'root',
                        id        : nanoid(),
                        type      : 'floder',
                        name      : model.name,
                        renderType: model.renderType,
                        children  : [],
                        childrenx : [],
                    }
                    state.cate_map[o.id] = o          // 保存映射

                    if (parentItem) {
                        // 新增分组至父级
                        parentItem.children.push(o)
                        parentItem.childrenx.push(o)
                    } else {
                        // 新增分组至根级
                        state.tree_cates.push(o)
                    }
                }

                return true
            },
        })
    }

    // 编辑书签
    function showEditBookmarkDialog(parentId: string, item?: $bookmark_item) {
        const title = !item ? '添加书签' : '修改书签'
        const form_model = reactive({
            icon  : '',
            name  : '',
            url   : '',
            desc  : '',
            labels: '',
        })

        if (item) {
            form_model.icon   = item.icon
            form_model.name   = item.name
            form_model.url    = item.url
            form_model.desc   = item.desc
            form_model.labels = item.labels
        }

        showFormDialog({
            title,
            width : 600,
            model : form_model,
            schema: `
                书签图标 : icon@image-upload
                书签名称*: name@textarea
                书签链接*: url@textarea
                书签描述 : desc@textarea
                书签标签 : labels@input
            `,
            schemaConfig: {
                name  : { props: { rows: 3 } },
                url   : { props: { rows: 6 } },
                desc  : { props: { rows: 3 } },
                labels: { placeholder: '请输入书签标签, 多个标签用逗号分隔' },
                icon  : {
                    props: {
                        width     : 60,
                        height    : 60,
                        autoUpload: false,
                    },
                },
            },
            submit: (model) => {
                model.icon   = (model.icon   || '').trim()
                model.name   = (model.name   || '').trim()
                model.url    = (model.url    || '').trim()
                model.desc   = (model.desc   || '').trim()
                model.labels = (model.labels || '').trim()

                if (item) {
                    item.icon   = model.icon
                    item.name   = model.name
                    item.url    = model.url
                    item.desc   = model.desc
                    item.labels = model.labels
                } else {
                    const cate = state.cate_map[parentId]
                    if ( !cate ) return true

                    const o: $bookmark_item = {
                        parentId: cate.id,
                        type    : 'bookmark',
                        id      : nanoid(),
                        name    : model.name,
                        url     : model.url,
                        icon    : model.icon,
                        desc    : model.desc,
                        labels  : model.labels,
                    }
                    cate.children.push(o)
                    state.bookmark_map[o.id] = o
                }

                return true
            },
        })
    }

    // 移动指定分组或分类
    function showMoveDialog(data: CateTreeItem | $bookmark_item) {
        showFormDialog({
            title        : '移动至',
            width        : '400px',
            labelPosition: 'top',
            schema       : `目标分组*: pid@cascader`,
            schemaConfig : {
                pid: {
                    options: state.tree_cates,
                    style  : { width: '100%' },
                    props  : {
                        props: {
                            checkStrictly: true, // 选择任意一级选项
                            label        : 'name',
                            value        : 'id',
                        },
                    },
                    value: [],
                },
            },
            submit: (model) => {
                const traget_id   = model.pid[model.pid.length - 1]
                const oldParentId = data.parentId

                // 同步数据
                const parentChildren = getChildrenByParentId(oldParentId)
                const idx = parentChildren.findIndex(item => item.id === data.id)
                if (idx === -1) return false

                // 移除所在列表数据
                const item = parentChildren.splice(idx, 1)[0]
                // 更新父级
                item.parentId = traget_id
                // 移动至新父级列表
                state.cate_map[traget_id]?.children.push(item)

                // 处理分类列表展示
                if (item.type === 'floder') {
                    // 移除旧的父级分类列表
                    const oldParentChildrenx = state.cate_map[oldParentId]?.childrenx
                    const idx = oldParentChildrenx.findIndex(old_item => old_item.id === item.id)
                    if (idx !== -1) oldParentChildrenx.splice(idx, 1)

                    // 移动至新的父级分类列表
                    state.cate_map[traget_id]?.childrenx.push(item as CateTreeItem)
                }

                return true
            },
        })
    }

    // 是否前台导航模式
    function isFrontNav() {
        const hash = window.location.hash
        return hash === '#/navs' || hash.startsWith('#/navs/') || hash.startsWith('#/navs?')
    }

    // --------------------------------------------------------------------------
    // 保存数据到本地存储
    async function saveBookmarks() {
        saveTimer && clearTimeout(saveTimer)
        saveTimer = setTimeout(async () => {
            try {
                await storage.setItem('local:bookmark_db', JSON.stringify(getBookmarksTreeData()))
                return true
            } catch (error) {
                return false
            }
        }, 100)
    }

    // 从本地存储加载数据
    async function loadBookmarks() {
        try {
            const result = await storage.getItem('local:bookmark_db')
            return result && isString(result) ? JSON.parse(result as string) : null
        } catch (error) {
            return false
        }
    }

    return {
        ...toRefs(state),
        header_navs$,
        sidebar_navs$,
        showEditBookmarkCateDialog,
        showEditBookmarkDialog,
        showMoveDialog,
        getChildrenByParentId,
        getBookmarksByParentId,
        switchHeaderNav,
        importData,
        exportData,
        isFrontNav,
    }
})
