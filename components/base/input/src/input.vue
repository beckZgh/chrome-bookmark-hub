<script lang="ts">
import type { InputProps } from 'element-plus'

import { defineComponent, computed, ref } from 'vue'
import { ElInput } from 'element-plus'
import { omit, isFunction } from 'lodash-es'
import { sdInputProps, sdInputEmits, sdInputOmitKeys } from './input'

export default defineComponent({
    name      : 'SdInput',
    components: { ElInput },
    props     : sdInputProps,
    emits     : sdInputEmits,
    setup(props, ctx) {
        const input_ref = ref<any>()

        const input_val$ = computed({
            get: () => props.modelValue,
            set: (val) => { ctx.emit('update:modelValue', val as any) },
        })

        // el-input 组件属性配置
        const input_props$ = computed(() => omit(props, ...sdInputOmitKeys) as InputProps)

        // 失去焦点事件
        const handleBlur = (event: FocusEvent) => {
            ctx.emit('blur', event)

            if (!props.trimOnBlur) return
            const trimmed_value = (event.target as HTMLInputElement).value.trim()
            if (trimmed_value !== props.modelValue) {
                ctx.emit('update:modelValue', trimmed_value)
            }
        }

        // 暴露 ElInput 组件原有方法
        const input_methods = extendMethods()
        function extendMethods() {
            const map = {
                getInputRef: () => input_ref.value,
            } as Record<string, Function>

            const method_keys = [
                'blur',
                'clear',
                'focus',
                'resizeTextarea',
                'select',
            ]

            method_keys.forEach((name) => {
                map[name] = (...rest: any) => {
                    const $input = input_ref.value as any
                    if ( !$input ) return
                    if (isFunction($input[name])) return $input[name](...rest)
                }
            })

            return map
        }

        ctx.expose(input_methods)

        return {
            input_ref,
            input_val$,
            input_props$,
            handleBlur,
        }
    },
})
</script>

<template>
    <ElInput
        ref="input_ref"
        v-bind="input_props$"
        v-model="input_val$"
        @focus="$emit('focus', $event)"
        @blur="handleBlur"
        @clear="$emit('clear')"
        @input="$emit('input', $event)"
        @change="$emit('change', $event)"
    >
        <template v-if="$slots.prefix" #prefix><slot name="prefix" /></template>
        <template v-if="$slots.suffix" #suffix><slot name="suffix" /></template>
        <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
        <template v-if="$slots.append" #append><slot name="append" /></template>
    </ElInput>
</template>
