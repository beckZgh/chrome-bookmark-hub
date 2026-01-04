import type { InjectionKey } from 'vue'
import type { SdFormRenderProvide } from './types'

export const sdFormRenderKey: InjectionKey<SdFormRenderProvide> = Symbol('sd-form')
