import type { ExtractPublicPropTypes, PropType } from 'vue'
import type { OptionItem, OptionItemProp } from '../../../types'

import { checkboxGroupProps, checkboxGroupEmits } from 'element-plus'
import { OPTION_ITEM_PROP  } from '../../../constants'

const extraProps = {
    button : { type: Boolean, default: false },
    options: { type: Array  as PropType<OptionItem[]>  , default: () => []               },
    prop   : { type: Object as PropType<OptionItemProp>, default: () => OPTION_ITEM_PROP },
}

export const sdCheckboxGroupProps = {
    ...checkboxGroupProps,
    // ------------------------------------------[-]-----------------------------------------
    ...extraProps,
}

export const sdCheckboxGroupEmits = checkboxGroupEmits

export const sdCheckboxGroupOmitKeys = [
    'modelValue',
    // -------------------
    ...Object.keys(extraProps),
]

export type SdCheckboxGroupProps = ExtractPublicPropTypes<typeof checkboxGroupProps>
