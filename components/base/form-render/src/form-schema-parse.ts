import type { SdFormRenderTypes } from './types'
import { mergeProps, h } from 'vue'

type FieldConfig = Partial<SdFormRenderTypes.FieldConfig>

/**
 * 解析字符串表单配置
 * 组件插槽配置，默认使用 "field" 或者 "id"
 *
 * [@tag-name]    仅声明组件（如仅展示的组件）
 * [#id]          仅声明 id
 * [field]        仅声明 field (默认使用 input 组件)
 *
 * #id@tag-name   声明 id、tag
 * field@tag-name 声明 field、tag
 *
 * 左侧文本<=name@input=>右侧文本
 * 左侧文本<=name@input
 * @input=>右侧文本
 *
 * 左侧文本<=[name]=>右侧文本
 * 左侧文本<=[name]
 * [name]=>右侧文本
 */
export function parseFormSchema(schema: string, options: {
    schemaConfig?: Record<string, FieldConfig>
    widthConfig ?: Record<string, number | string>
}): FieldConfig[] {
    const widthConfig  = options.widthConfig  || {}
    const schemaConfig = options.schemaConfig || {}

    const getFieldConfig = (config: FieldConfig): FieldConfig => {
        // field > id > tag
        return {
            ...config,
            ...(config.tag   ? schemaConfig[`@${ config.tag }`] : undefined),
            ...(config.id    ? schemaConfig[config.id]          : undefined),
            ...(config.field ? schemaConfig[config.field]       : undefined),
        }
    }

    const schemas  = [] as FieldConfig[]
    const str_list = schema.trim().split('\n').map(str => str.trim())

    let i = 0
    while (i < str_list.length) {
        const str = str_list[i]!

        if (str.startsWith('//') || /^(-){2,2}(?!-)/.test(str)) {
            // 注释
            i += 1
            continue
        } else if (str.includes('---')) {
            // 分割线：https://element-plus.org/zh-CN/component/divider.html
            schemas.push(parseDivider(str, schemaConfig))
        } else if (/^:::(success|warning|info|error)/.test(str)) {
            // 提示：https://element-plus.org/zh-CN/component/alert.html
            const [config, index] = parseAlert(i, str, str_list, schemaConfig)
            i = index
            schemas.push(config)
        } else if (str === '') {
            // 高度间隔：默认 10px
            schemas.push(parseBlank(schemaConfig))
        } else if (str_list[i + 1] && str_list[i + 1]!.startsWith('===')) {
            // SdTitlaBar 组件
            schemas.push(parseTitleBar(str, schemaConfig))
            i += 1
        } else {
            // 表单控件
            const is_layout = str.includes('|')
            const col_span  = is_layout ? (24 / str.split('|').length) : undefined

            // 当前行容器配置
            let parent = schemas
            if (is_layout) {
                const row_config = {
                    col     : false,
                    formItem: false,
                    tag     : 'row',
                    ...schemaConfig['$row'],
                    children: [] as FieldConfig[],
                }
                schemas.push(row_config)
                parent = row_config.children!
            }

            str.split('|').map(str => str.trim()).forEach((str) => {
                // 无声明或无效表单控制项默认忽略，如多内容模式则渲染为占位
                if (!str) {
                    // 栅格布局时，进行占位
                    if (is_layout) parent.push({ col: col_span, formItem: false })
                    return
                }

                // 不嵌套 form-item 渲染
                // ---------------------------------------------------------------------------------
                if (/^\[@[\w-]+\]$/.test(str)) {
                    const tag = str.replace(/\[|\]|@/g, '')
                    parent.push(getFieldConfig({ tag, col: col_span, formItem: false }))
                    return
                } else if (/^\[#[\w-]+\]$/.test(str)) {
                    const id = str.replace(/\[|\]/g, '')
                    parent.push(getFieldConfig({ id, col: col_span, formItem: false }))
                    return
                } else if (/^#[\w-]+@[\w-]+$/.test(str)) {
                    const [id, tag] = str.split('@')
                    parent.push(getFieldConfig({ id, tag, col: col_span, formItem: false }))
                    return
                }
                // ---------------------------------------------------------------------------------

                // 非有效的嵌套 form-item 渲染进行忽略
                // ---------------------------------------------------------------------------------
                if (!str.includes(':')) {
                    // 栅格布局时，进行占位
                    if (is_layout) parent.push({ col: col_span, formItem: false })
                    return
                }
                // ---------------------------------------------------------------------------------

                // 嵌套 form-item 渲染
                // ---------------------------------------------------------------------------------
                const split_idx = str.indexOf(':')
                const left_str  = str.slice(0, split_idx).trim()  // 取得 “：” 左侧字符
                const right_str = str.slice(split_idx + 1).trim() // 取得 “：” 右侧字符

                let label = left_str // 表单标题
                const required = left_str.endsWith('*')          // 以 * 结尾代表必填
                if (required) label = label.replace(/\*$/g, '')  // 删除结尾 * 号字符
                label = label.trim()

                // 匹配标题中声明的唯一编码：测试[#test] | [#test]
                let group_id = ''       // 表单项多个内容引用ID
                const id_match_result = label.match(/\[(#[\w\u4E00-\u9FA5-]+)\]/)
                if (id_match_result) {
                    group_id = id_match_result[1] || ''
                    label    = label.replace(/(\[#[\w\u4E00-\u9FA5-]+\])/g, '')
                }

                // 取得所有文本
                const contents = right_str.replace(/\s+/g, ' ').split(' ').filter(str => !!str.trim())

                // 根据文本定义解析的配置
                const children = [] as FieldConfig[]
                contents.forEach((text, idx) => {
                    text = text.trim()

                    // TODO: 以下正则非严格模式匹配（需注意写法），待完善匹配精准度
                    // ------------------------------------------------------------------------------
                    const r0 = /^\[@[\w-]+\]$/.test(text)   // 示例: [@tag-name]
                    const r1 = /^\[#[\w-]+\]$/.test(text)   // 示例: [#id]
                    const r2 = /^\[[\w\.,;-]+\]$/.test(text) // 示例: [field]

                    const r3 = /^#[\w-]+@[\w-]+$/.test(text)    // 示例: #custom@custom-field
                    const r4 = /^[\w\.,;-]+@[\w-]+$/.test(text)  // 示例: name@input、user.name@input

                    const r5       = /^\S+<=([\w\.,;-]+)@([\w-]+)=>\S+$/.test(text) // 示例: 左侧文本<=name@input=>右侧文本
                    const r5_left  = /^\S+<=([\w\.,;-]+)@([\w-]+)$/.test(text)      // 示例: 左侧文本<=name@input=
                    const r5_right = /^([\w\.,;-]+)@([\w-]+)=>\S+$/.test(text)      // 示例: name@input=>右侧文本

                    const r6       = /^\S+<=(\[[\w\.,;-]+\])=>\S+$/.test(text)      // 示例: 左侧文本<=[name]=>右侧文本
                    const r6_left  = /^\S+<=(\[[\w\.,;-]+\])$/.test(text)           // 示例: 左侧文本<=[name]
                    const r6_right = /^(\[[\w\.,;-]+\])=>\S+$/.test(text)           // 示例: [name]=>右侧文本

                    let o: FieldConfig = {}
                    if (r0 || r1 || r2) {

                        text = text.replace(/\[|\]|@/g, '')
                        if (r0) {
                            o = getFieldConfig({ tag: text })
                        } else if (r1) {
                            o = getFieldConfig({ id: text })
                        } else if (r2) {
                            o = getFieldConfig({ field: text, tag: 'input' })
                        }

                    } else if (r3 || r4) {

                        const [t1, t2] = text.split('@').map(t => t.trim())
                        if (r3) {
                            o = getFieldConfig({ id: t1, tag: t2 })
                        } else {
                            o = getFieldConfig({ field: t1, tag: t2 })
                        }

                    } else if (r5 || r5_left || r5_right) {

                        let left = ''
                        let right = ''
                        let content = ''

                        if (r5) {
                            const result = text.match(/([^<]*)<=(.*@.*)=>([^>]*)/)
                            if (result) {
                                left    = result[1]
                                content = result[2]
                                right   = result[3]
                            }
                        } else if (r5_left) {
                            const result = text.match(/([^<]*)<=(.*@.*)/)
                            if (result) {
                                left    = result[1]
                                content = result[2]
                            }
                        } else {
                            const result = text.match(/(.*@.*)=>([^>]*)/)
                            if (result) {
                                content = result[1]
                                right   = result[2]
                            }
                        }

                        const [field, tag] = content.split('@')

                        o = getFieldConfig({
                            field,
                            tag,
                            left : left ? [left, { tag: 'gap-w-12' }]  : undefined,
                            right: right ? [{ tag: 'gap-w-12' }, right] : undefined,
                        })

                    } else if (r6 || r6_left || r6_right) {

                        let left = ''
                        let right = ''
                        let content = ''

                        if (r6) {
                            const result = text.match(/([^<]*)<=(.*)=>([^>]*)/)
                            if (result) {
                                left    = result[1]
                                content = result[2]
                                right   = result[3]
                            }
                        } else if (r6_left) {
                            const result = text.match(/([^<]*)<=(.*)/)
                            if (result) {
                                left    = result[1]
                                content = result[2]
                            }
                        } else {
                            const result = text.match(/(.*)=>([^>]*)/)
                            if (result) {
                                content = result[1]
                                right   = result[2]
                            }
                        }

                        const field = content.replace(/\[|\]/g, '')

                        o = getFieldConfig({
                            field,
                            tag  : 'input',
                            left : left ? [left, { tag: 'gap-w-12' }]  : undefined,
                            right: right ? [{ tag: 'gap-w-12' }, right] : undefined,
                        })

                    }  else {

                        o = {
                            tag     : 'span',
                            style   : 'min-width: fit-content',
                            formItem: false,
                            children: [text],
                        }

                    }
                    // ------------------------------------------------------------------------------

                    // 补充宽度配置
                    if (o.field || o.tag) {
                        // 取得控件默认宽度
                        const def_width = widthConfig[o.field || ''] || widthConfig[`@${ o.tag || '' }`]
                        if (o.tag && def_width) {
                            const data = mergeProps(
                                { style: { width: def_width } },
                                { style: o.style },
                            ) as any
                            o.style = data.style
                        }
                    }

                    // 添加项
                    children.push(o)

                    // 多文本内容添加间隔
                    if (contents.length > 1 && idx < contents.length - 1) {
                        children.push({ tag: 'gap-w-12', formItem: false })
                    }
                })

                if (children.length > 1) {
                    // 多个控件描述
                    parent.push({
                        id   : group_id,
                        col  : col_span,
                        label,
                        required,
                        tag  : 'div',
                        props: { style: 'display: flex; align-items: center; width: 100%',  class: 'is-content-wrap' },
                        children,
                        ...schemaConfig[label],
                        ...schemaConfig[group_id],
                    })
                } else  {
                    // 单个控件
                    parent.push({
                        id : group_id,
                        col: col_span,
                        label,
                        required,
                        ...schemaConfig[label],
                        ...schemaConfig[group_id],
                        ...children[0], // 已合并 field > id > tag 配置 > group_id > label
                    })
                }
                // ---------------------------------------------------------------------------------

            })
        }

        i += 1
    }

    return schemas
}


/**
 * divider 分割线
 * eg:
 *  ---
 *  ---左侧
 *  右侧---
 *  ---中间---
 */
function parseDivider(str: string, schemaConfig: Record<string, FieldConfig>) {
    const content = str.replace(/---/g, '').trim()

    let position = 'center'
    if (str.startsWith('---') && !str.endsWith('---')) {
        position = 'left'
    } else if (str.endsWith('---') && !str.startsWith('---')) {
        position = 'right'
    }

    return {
        tag     : 'divider',
        formItem: false,
        col     : false,
        props   : {
            'content-position': position,
            ...schemaConfig['$divider'],
        },
        children: [content],
    }
}

/**
 * Alert 提示
 * eg:
 *  :::success 温馨提示
 *  温馨提示内容
 *  :::
 */
function parseAlert(i: number, str: string, str_list: string[], schemaConfig: Record<string, FieldConfig>): [FieldConfig, number] {

    const contents: string[] = []

    for (let j = i + 1; j < str_list.length; j++) {
        if (str_list[j] === ':::') {
            i += 1
            break
        } else {
            contents.push(str_list[j]!)
            i += 1
        }
    }

    const match_arr = str.match(/:::(success|warning|info|error)(.*)/) || []

    const config: FieldConfig = {
        tag     : 'alert',
        formItem: false,
        col     : false,
        props   : {
            closable: false,
            showIcon: true,
            ...schemaConfig['$alert'],
            type    : match_arr[1] || 'warning',
            title   : match_arr[2]?.trim() || '',
        },
        slots: { default: () => contents.map(text => h('div', text)) },
    }

    return [config, i]
}

/**
 * 标题
 * eg:
 * 标题
 * ===========
 */
function parseTitleBar(str: string, schemaConfig: Record<string, FieldConfig>) {
    return {
        tag     : 'title-bar',
        col     : false,
        formItem: false,
        props   : {
            ...schemaConfig['$title-bar'],
            title: str.trim(),
        },
    }
}

// 空格
function parseBlank(schemaConfig: Record<string, FieldConfig>) {
    return {
        tag     : 'div',
        formItem: false,
        col     : false,
        props   : {
            style: { height: '10px' },
            ...schemaConfig['$blank-row'],
        },
    }
}
