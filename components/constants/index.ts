
import type { ComponentSizes, ComponentTypes } from '../types'

/** 默认选项属性 */
export const OPTION_ITEM_PROP = {
    label: 'label',
    value: 'value',
} as const

/** 带 count 属性选项 */
export const OPTION_ITEM_PROP_WITH_COUNT = {
    ...OPTION_ITEM_PROP,
    count: 'count',
} as const

/** 组件尺寸 */
export const COMPONENT_SIZES: ComponentSizes[] = [
    '',
    'default',
    'small',
    'large',
]

/** 组件类型 */
export const COMPONENT_TYPES: ComponentTypes[] = [
    'primary',
    'success',
    'warning',
    'danger',
    'error',
    'info',
]
