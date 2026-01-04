import type { FormItemProps, ColProps, FormItemRule } from 'element-plus'
import type { SdFormRenderProps } from './form-render'
import type { Component, SetupContext, VNode, CSSProperties } from 'vue'

export namespace SdFormRenderTypes {
    export type RenderVNode = null | undefined | string | VNode

    // 回调函数默认参数
    export interface CallbackBaseParams {
        $formProps  : SdFormRenderProps
        $formCtx    : SdFormRenderContext
        $formModel  : Record<string, any>
        $extraData  : Record<string, any>       // 表单扩展数据
        $fieldCtx   : SdFormRenderFieldContext
        $index      : number | undefined
        $model      : Record<string, any>
        $value      : any
        $event     ?: any
    }

    // 生命回调函数参数
    export type CallbackHookParams = Omit<CallbackBaseParams, '$event'>

    // 表单数据源列表配置
    export type FieldConfigOptions = {
        label?: string
        value?: string | number | boolean
        [k: string]: any
    }[]

    // 校验规则配置
    export type FieldRule = Omit<FormItemRule, 'validator' | 'asyncValidator'> & {
        validator     ?: (params: { rule: any; value: any }) => null | undefined | void | string
        asyncValidator?: (params: { rule: any; value: any }) => Promise<null | undefined | void | string>
    }

    // 自定义渲染方法
    export type CustomRenderMethod        = (params: CallbackBaseParams) => RenderVNode | RenderVNode[]
    export type CustomRenderArroundMethod = (params: CallbackBaseParams) => RenderVNode

    type StyleValue = string | CSSProperties

    // 表单项配置
    export type FieldConfig = {
        id              ?: string
        field           ?: string // 字段名（唯一）
        value           ?: any
        dependencies    ?: string[] // 受指定字段映射并重置。
        // ------------------------------------------------------------------------------
        col             ?: boolean   | number | Partial<ColProps>
        formItem        ?: boolean   | Partial<FormItemProps>
        label           ?: string    | ((params: CallbackBaseParams) => string) // 标题
        labelHelp       ?: string    | ((params: CallbackBaseParams) => string) // 标题辅助提示
        required        ?: boolean   | ((params: CallbackBaseParams) => boolean) // 是否必填
        rules           ?: FieldRule | FieldRule[] | ((params: CallbackBaseParams) => FieldRule | FieldRule[]) // 校验规则
        // ------------------------------------------------------------------------------
        options        ?: FieldConfigOptions | ((params: CallbackBaseParams) => FieldConfigOptions) // 组件选项列表
        optionsProp    ?: { label: string; value: string; [k: string]: string }
        optionsTo      ?: string
        selectedValueTo?: string | Record<string, string>
        // ------------------------------------------------------------------------------
        tag             ?: string | CustomRenderMethod
        props           ?: Record<string, any> | ((params: CallbackBaseParams) => Record<string, any>)   // 组件私有属性
        events          ?: Record<string, (params: CallbackBaseParams & { $event: any }) => void>      // 组件私有事件
        slots           ?: Record<string, CustomRenderMethod> // 组件私有插槽
        placeholder     ?: string     | ((params: CallbackBaseParams) => string) // 组件占位符提示
        disabled        ?: boolean    | ((params: CallbackBaseParams) => boolean) // 是否禁用
        style           ?: StyleValue | ((params: CallbackBaseParams) => StyleValue)  // 组件样式
        // ------------------------------------------------------------------------------
        left            ?: FieldConfigArround  // 组件左侧区域
        right           ?: FieldConfigArround  // 组件右侧区域
        tip             ?: FieldConfigArround  // 组件底部提示
        children        ?: FieldConfigChildren
        // ------------------------------------------------------------------------------
        hidden          ?: boolean | ((params: CallbackBaseParams) => boolean) // 是否隐藏
        onMounted       ?: (params: CallbackHookParams) => void
        onBeforeUnmount ?: (params: CallbackHookParams) => void
        // ------------------------------------------------------------------------------
        params          ?: any // 扩展数据
    }

    // 可编辑的表单项配置
    export type EditFieldConfig = Omit<NonNullable<SdFormRenderTypes.FieldConfig>, 'props'> & { props: Record<string, any> }

    // 子项配置
    export type FieldConfigChildren = string | FieldConfig | (FieldConfig | string)[] | CustomRenderMethod

    // 左侧、右侧、底部提示配置
    export type FieldConfigArround = string | Omit<FieldConfig, 'formItem'> | (string | Omit<FieldConfig, 'formItem'>)[] | CustomRenderMethod

    // 复用控件配置定义
    export type WidgetConfig = {
        component    : string | Component
        defaultProps?: Record<string, any>
        defaultSlots?: Record<string, Function>
        defaultPlaceholder?: string
    }

    export type CustomWidgetConfig = Record<string, WidgetConfig>

    // 多列配置
    export type ColumnConfig = {
        enabled?: boolean
        count   : number
        width   : string[]
    }
}

export interface SdFormRenderFieldContext {
    getInstance       : () => any
    setValue          : (value: any) => void
    getValue          : () => any
    bindField         : string | undefined
    config            : SdFormRenderTypes.EditFieldConfig
    validate          : (alertMessage?: boolean) => Promise<boolean>
    clearValidate     : () => void
}

export interface SdFormRenderContext {
    // 获取表单数据
    getFormModel: (options?: {
        removeNullFeild?     : boolean
        removeUnderLineField?: boolean
    }) => Record<string, any>
    // 设置表单数据
    setFormModel: (data: Record<string, any>) => void
    setFieldConfig: (fieldOrId: string, new_config: Partial<SdFormRenderTypes.FieldConfig>) => void
    getFieldConfig: <K extends keyof SdFormRenderTypes.FieldConfig>(fieldOrId: string, key?: K) => SdFormRenderTypes.FieldConfig | SdFormRenderTypes.FieldConfig[K] | undefined
    getFieldContext: (fieldOrId: string) => SdFormRenderFieldContext | undefined
    // ----------------------------------------------------
    validate     : (alertMessage?: boolean) => Promise<boolean>
    validateField: (props?: string | string[], alertMessage?: boolean) => Promise<boolean>
    resetFields  : () => void
    scrollToField: (prop: string) => void
    clearValidate: (props?: string | string[]) => void
    emitCustomEvent: (key: string, params?: any) => void
}

export interface SdFormRenderProvide {
    $formCtx  : SdFormRenderContext    // 表单上下文
    $formProps: SdFormRenderProps      // 表单组件属性配置
    $formSlots: SetupContext['slots']  // 表单组件插槽
    $formModel: Record<string, any>    // 表单根数据
    $extraData: Record<string, any>    // 表单扩展数据
    getComponentConfig : (tag: string) => SdFormRenderTypes.WidgetConfig | undefined
    tranformRules      : (rule: SdFormRenderTypes.FieldRule | SdFormRenderTypes.FieldRule[], options: { label?: string; required?: boolean }) => FormItemRule[]
    loadField          : (fieldOrId: string | (string | undefined)[], schema: any, instance: SdFormRenderFieldContext) => void
    unloadField        : (fieldOrId: string | (string | undefined)[]) => void
}
