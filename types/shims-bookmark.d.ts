// 书签分类
interface $bookmark_cate_item {
    parentId  : string
    id        : string
    name      : string
    type      : 'floder'
    renderType: 'card' | 'list' // 卡片形式、列表形式
    children  : ($bookmark_cate_item | $bookmark_item)[]
}

// 树结构书签分类
type CateTreeItem = Omit<$bookmark_cate_item, 'children'> & {
    childrenx: $bookmark_cate_item[]
    children : (CateTreeItem | $bookmark_item)[]
}

// 书签项
interface $bookmark_item {
    type    : 'bookmark'
    parentId: string
    id      : string
    name    : string
    url     : string
    icon    : string
    desc    : string
    labels  : string
}

type BookmarkInfo = $bookmark_item | (Omit<$bookmark_cate_item, 'children'> & { children: BookmarkInfo[] })
type ParseBookmarkInfo = Omit<$bookmark_cate_item, 'children'> & { children: BookmarkInfo[] }
