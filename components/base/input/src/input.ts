import type { ExtractPublicPropTypes } from 'vue'

import { inputProps, inputEmits } from 'element-plus'

const extraProps = {
    trimOnBlur: { type: Boolean, default: true }, // 失去焦点时剔除前后空白符
}

export const sdInputProps = {
    ...inputProps,
    ...extraProps,
}

export const sdInputEmits = {
    ...inputEmits,
    'update:modelValue': (_value: string | number) => true,
}

export const sdInputOmitKeys = [
    'modelValue',
    ...Object.keys(extraProps),
]

export type SdInputProps = ExtractPublicPropTypes<typeof sdInputProps>
