import type { ExtractPublicPropTypes, PropType } from 'vue'
import type { SdFormRenderTypes } from './types'
import type { RowProps } from 'element-plus'

import { formEmits, formProps } from 'element-plus'

const extraProps = {
    schema      : { type: Array  as PropType<SdFormRenderTypes.FieldConfig[]>                }, // 表单配置
    extraData   : { type: Object as PropType<Record<string, any>>                            }, // 扩展数据
    widgetConfig: { type: Object as PropType<Record<string, SdFormRenderTypes.WidgetConfig>> }, // 当前域控件配置
    layout      : { type: Boolean                                                            }, // 是否栅格布局模式
    rowProps    : { type: Object as PropType<RowProps>                                       }, // 栅格布局行配置
    validTrigger: { type: [String, Array] as PropType<string | string[]>                     }, // 校验默认触发时机配置
}

export const sdFormRenderProps = {
    ...formProps,
    // -----------------------------------------------
    model      : { type: Object as PropType<Record<string, any>> },
    labelWidth : { ...formProps.labelWidth , default: 'auto'     }, // 表单项标题宽度
    labelSuffix: { ...formProps.labelSuffix, default: ':'        }, // 表单项标题后缀
    // -----------------------------------------------
    ...extraProps,
}

export const sdFormRenderEmits = {
    ...formEmits,
    'submit'       : null,
    'update:model' : null,
    'custom-event' : null,
    'mounted'      : null,
    'beforeUnmount': null,
}

export const sdFormRenderOmitKeys = [
    'model',
    ...Object.keys(extraProps),
]

export type SdFormRenderProps = ExtractPublicPropTypes<typeof sdFormRenderProps>
