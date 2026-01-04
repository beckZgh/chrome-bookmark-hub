// 数据项配置
export type OptionItem = {
    label?: string
    value?: string | number
    count?: string | number
} & {
    [key: string]: any
}

// 数据项属性配置
export type OptionItemProp = {
    label?: string
    value?: string
} & {
    [key: string]: string
}

// 组件尺寸
export type ComponentSizes = '' | 'default' | 'small' | 'large'

// 组件类型
export type ComponentTypes = 'primary' | 'success' | 'warning' | 'danger' | 'error' | 'info'

// 递归所有属性为可选属性
export type DeepPartial<T> = { [P in keyof T]?: DeepPartial<T[P]> }
