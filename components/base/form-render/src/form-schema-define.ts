import type { SdFormRenderTypes } from './types'
import { isArray } from 'lodash-es'
import { parseFormSchema } from './form-schema-parse'

type FieldConfig        = Partial<SdFormRenderTypes.FieldConfig>
type CustomLayoutConfig = { mode: 'custom'; itemWidths?: (null | undefined | string | number)[]; gap?: number }
type GridLayoutConfig   = { mode: 'grid'; itemWidths?: number[]; gap?: number }

// 定义表单渲染配置
export function defineFormSchema(options: {
    schema       : string | string[]
    schemaConfig?: Record<string, FieldConfig>
    widthConfig ?: Record<string, number | string>
    layoutConfig?: CustomLayoutConfig | GridLayoutConfig
}): FieldConfig[] {
    // 布局设置
    if (isArray(options.schema)) {
        const schemas = options.schema.map(schema => parseFormSchema(schema, options))
        switch (options.layoutConfig?.mode) {
            case 'custom': return withFlexLayout(schemas, options.layoutConfig)
            default      : return withGridLayout(schemas, options.layoutConfig)
        }
    } else {
        return parseFormSchema(options.schema, options)
    }
}

// 栅格布局
export function withGridLayout(config: FieldConfig[][], options?: Omit<GridLayoutConfig, 'mode'>): FieldConfig[] {
    const widths = options?.itemWidths || []
    const def_w  = 24 / (config.length || 0) // 分母不能为0
    return [{
        tag     : 'row',
        col     : false,
        formItem: false,
        props   : options?.gap ? { gutter: options.gap } : undefined,
        children: config.map((c, i) => {
            return {
                col     : (widths.length === config.length) ? widths[i] : def_w,
                formItem: false,
                children: c,
            }
        }),
    }]
}

// Flex布局
export function withFlexLayout(config: FieldConfig[][], options?: Omit<CustomLayoutConfig, 'mode'>): FieldConfig[] {
    const children = [] as FieldConfig[]
    const widths = options?.itemWidths || []
    const gap    = options?.gap
    config.forEach((c, i) => {
        children.push({
            tag     : 'div',
            col     : false,
            formItem: false,
            style   : (widths && widths[i]) ? { width: widths[i] } : { flex: 1 },
            children: c,
        })

        // 补充间隔
        if (gap && i < config.length - 1) {
            children.push({
                tag     : 'div',
                col     : false,
                formItem: false,
                style   : `width: ${ gap }px; min-width: ${ gap }px`,
            })
        }
    })

    return [{
        tag     : 'div',
        style   : { display: 'flex' },
        col     : false,
        formItem: false,
        children,
    }]
}
