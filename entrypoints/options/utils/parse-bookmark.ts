import { nanoid } from 'nanoid'

export function parseBookmarkHtml(htmlContent: string): $bookmark_cate_item[] | null {
    const parser = new DOMParser()
    const doc = parser.parseFromString(htmlContent, 'text/html')

    const dl = doc.querySelector('dl')
    if ( !dl ) return null

    function parseDL(dlElement: Element, parentId: string) {

        const items = [] as ($bookmark_cate_item | $bookmark_item)[]

        Array.from(dlElement.children).forEach((child) => {
            if (child.tagName !== 'DT') return

            const h3 = child.querySelector('h3')
            const dl = child.querySelector('dl')
            const a  = child.querySelector('a')

            const o: $bookmark_cate_item = {
                parentId  ,
                id        : nanoid(),
                name      : h3?.textContent || '',
                type      : 'floder',
                renderType: 'card',
                children  : [],
            }

            if (dl) {
                items.push(o)

                // 递归查询子级
                o.children = parseDL(dl, o.id)
            } else if (a) {
                // 取得书签
                const bookmark: $bookmark_item = {
                    type    : 'bookmark',
                    id      : nanoid(),
                    parentId: o.parentId,
                    name    : a.textContent || '',
                    url     : a.getAttribute('href') || '',
                    icon    : a.getAttribute('icon') || '',
                    desc    : a.getAttribute('description') || '',
                    labels  : '', // 标签分类
                }
                items.push(bookmark)
            }
        })

        return items
    }

    const data = [] as $bookmark_cate_item[]
    const other: $bookmark_cate_item = {
        parentId  : 'root',
        id        : nanoid(),
        name      : '其它书签',
        type      : 'floder',
        renderType: 'card',
        children  : [],
    }

    parseDL(dl, 'root').forEach((item) => {
        if (item.name === '书签栏') {
            data.push(item as $bookmark_cate_item)
        } else {
            item.parentId = other.id     // 设置分类父级
            other.children.push(item)
        }
    })

    if (other.children.length) data.push(other)

    return data
}
