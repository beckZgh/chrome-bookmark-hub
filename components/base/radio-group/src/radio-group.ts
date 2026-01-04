import type { ExtractPublicPropTypes, PropType, CSSProperties } from 'vue'
import type { OptionItem, OptionItemProp } from '../../../types'

import { radioGroupProps, radioGroupEmits, badgeProps } from 'element-plus'
import { OPTION_ITEM_PROP_WITH_COUNT                  } from '../../../constants'

const extraProps = {
    button           : { type: Boolean, default: true },
    showCount        : { type: Boolean, deafult: false },
    showCountZero    : { type: Boolean, deafult: false },
    options          : { type: Array  as PropType<OptionItem[]>  , default: () => [] },
    prop             : { type: Object as PropType<OptionItemProp>, default: () => (OPTION_ITEM_PROP_WITH_COUNT) },
    radioStyle       : { type: Object as PropType<CSSProperties> },
    badgeStyle       : { type: Object as PropType<CSSProperties> },
    badgeType        : badgeProps.type,
    badgeMax         : badgeProps.max,
    vertical         : { type: Boolean                           }, // 垂直模式
    verticalWrapStyle: { type: Object as PropType<CSSProperties> }, // 垂直容器自定义样式
    column           : { type: Number                            }, // 栅格模式声明列数
    gutter           : { type: Number , default: 10              }, // 栅格模式间隔
}

export const sdRadioGroupProps = {
    ...radioGroupProps,
    // -------------------------------
    ...extraProps,
}

export const sdRadioGroupEmits = radioGroupEmits

export const sdRadioGroupOmitKeys = [
    'modelValue',
    // ---------------------
    ...Object.keys(extraProps),
]

export type SdRadioGroupProps = ExtractPublicPropTypes<typeof sdRadioGroupProps>
