<script lang="ts">
import type { SdFormRenderContext, SdFormRenderFieldContext, SdFormRenderTypes } from './types.ts'
import type { FormItemProp, FormItemRule } from 'element-plus'

import { defineComponent, h, ref, reactive, computed, withModifiers, provide, onMounted, onBeforeUnmount } from 'vue'
import { sdFormRenderEmits, sdFormRenderProps, sdFormRenderOmitKeys } from './form-render.ts'
import { ElForm, ElMessage, ElRow } from 'element-plus'
import { cloneDeep, omitBy, isNumber, isString, omit, uniqueId, isBoolean } from 'lodash-es'

import { sdFormRenderKey } from './token.ts'
import { resolveFormWidget, validMessages } from './config.ts'
import FormRenderField from './form-render-field.ts'

export default defineComponent({
    name : 'SdFormRender',
    props: sdFormRenderProps,
    emits: sdFormRenderEmits,
    setup: (props, ctx) => {
        // 表单项配置映射
        const field_map = new Map() as Map<string, { config: NonNullable<SdFormRenderTypes.FieldConfig>; context: SdFormRenderFieldContext }>

        const form_ref  = ref()
        const state = reactive({
            model    : props.model     || {}, // 表单模型数据
            extraData: props.extraData || {}, // 表单扩展数据（可存放数据源相关数据）
        })

        const $formCtx: SdFormRenderContext = {
            getFormModel,
            setFormModel,
            setFieldConfig,
            getFieldConfig,
            getFieldContext,
            emitCustomEvent,
            // -------------
            validate,
            validateField,
            resetFields,
            scrollToField,
            clearValidate,
        }

        onMounted(() => {
            ctx.emit('mounted', $formCtx)
        })

        onBeforeUnmount(() => {
            ctx.emit('beforeUnmount', $formCtx)
        })

        // el-form 组件属性配置
        const form_props$ = computed(() => {
            return {
                ...omit(props, ...sdFormRenderOmitKeys),
                model: state.model,
                class: 'sd-form-render',
            }
        })

        // 取得表单数据
        function getFormModel(options?: {
            removeNullFeild?     : boolean // 删除值 null 的数据
            removeUnderLineField?: boolean // 删除值 为键使用下划线开头的数据
            clone?               : boolean // 深度克隆数据
        }) {
            let data = options?.clone ? cloneDeep(state.model) : state.model
            if (options?.removeNullFeild || options?.removeUnderLineField) {
                data = omitBy(data, (v, k) => {
                    if (options.removeUnderLineField && k.startsWith('_')) return true // 删除下划线字段
                    if (options.removeNullFeild && v === null) return true             // 删除值为 null 字段
                    return false
                })
            }
            return data
        }

        // 设置表单数据
        function setFormModel(data: Record<string, any>) {
            state.model = data
        }

        // 对整个表单作验证。 参数为一个回调函数。
        function validate(alertMessage = false): Promise<boolean> {
            return new Promise((resolve) => {
                const $form = form_ref.value
                if ( !$form ) return resolve(false)

                $form.validate((isValid: boolean, invalidFields: any) => {
                    alertMessage && _showValidError(invalidFields)
                    resolve(isValid)
                })
            })
        }

        // 对部分表单字段进行校验的方法
        function validateField(props?: string | string[], alertMessage = false): Promise<boolean> {
            return new Promise((resolve) => {
                const $form = form_ref.value
                if ( !$form ) return resolve(false)

                $form.validateField(props, (isValid: boolean, invalidFields: any) => {
                    alertMessage && _showValidError(invalidFields)
                    resolve(isValid)
                })
            })
        }

        // 显示表单异常提示
        function _showValidError(invalidFields: any): void {
            if (!invalidFields) return
            let err = ''
            Object.keys(invalidFields).forEach((k) => {
                invalidFields[k].forEach((f: any) => {
                    err += `<p style="margin-top: ${ err ? '5px' : '' }">${ f.message };</p>`
                })
            })
            if (!err) return
            ElMessage.error({ dangerouslyUseHTMLString: true, message: err })
        }

        // 对整个表单进行重置，将所有字段值重置为初始值并移除校验结果
        function resetFields() {
            const $form = form_ref.value
            if ( !$form ) return

            $form.resetFields()
        }

        // 滚动到指定表单字段 Function(prop: string)
        function scrollToField(prop: string) {
            const $form = form_ref.value
            if ( !$form ) return

            $form.scrollToField(prop)
        }

        // 清理指定字段的表单验证信息。 参数是一个或多个需要清除验证信息的表
        function clearValidate(props?: string | string[]) {
            const $form = form_ref.value
            if ( !$form ) return

            $form.clearValidate(props)
        }

        // 修改指定key的渲染项配置
        function setFieldConfig(fieldOrId: string, new_config: Partial<SdFormRenderTypes.FieldConfig>) {
            const config = field_map.get(fieldOrId)?.config
            if ( !config ) return

            // 替换当前修改的配置
            Object.assign(config, new_config)
        }

        // 获取指定key的渲染项配置
        function getFieldConfig<K extends keyof SdFormRenderTypes.FieldConfig>(fieldOrId: string, key?: K) {
            const config = field_map.get(fieldOrId)?.config
            if ( !config ) return

            return key ? config[key] : config
        }

        // 获取指定key的渲染项配置
        function getFieldContext(fieldOrId: string) {
            return field_map.get(fieldOrId)?.context
        }

        // 抛出自定义事件
        function emitCustomEvent(key: string, $value: any) {
            ctx.emit(key as any, { $formCtx, $value })
            ctx.emit('custom-event', key, { $formCtx, $value })
        }

        // --- 事件函数 ----------------------------------------------------------------------------

        // 监听表单校验事件
        function onValidate(prop: FormItemProp, isValid: boolean, message: string) {
            ctx.emit('validate', prop, isValid, message)
        }

        // 监听表单提交事件
        function onSubmit() {
            ctx.emit('submit', state.model)
        }

        // --- 注入函数 ----------------------------------------------------------------------------

        // 取得声明控件配置
        function getComponentConfig(tag: string) {
            return (props.widgetConfig || {})[tag] || resolveFormWidget(tag)
        }

        // 转换校验规则
        function tranformRules(
            r: SdFormRenderTypes.FieldRule | SdFormRenderTypes.FieldRule[],
            options: { label?: string; required?: boolean },
        ): FormItemRule[] {
            return Array.isArray(r)
                ? tranformArrayRules(r, options)
                : transformObjectRules(r, options)
        }

        // 转换数组配置的校验规则（自定义配置）
        function tranformArrayRules(r: SdFormRenderTypes.FieldRule[], options: { label?: string; required?: boolean }) {
            const rules: FormItemRule[] = []

            let has_custom_required = false // 是否已自定义配置必填校验规则

            r.forEach((item) => {
                // 自定义配置必填校验规则
                if (isBoolean(item.required)) has_custom_required = true

                const _item_ = {
                    ...item,
                    trigger: (item.trigger || props.validTrigger),
                } as FormItemRule

                if (item.validator) {
                    _item_.validator = (rule, value, cb) => {
                        const result = item.validator!({ rule, value })
                        isString(result) ? cb(result) : cb()
                    }
                }

                if (item.asyncValidator) {
                    _item_.asyncValidator = async (rule, value, cb) => {
                        const result = await item.asyncValidator!({ rule, value })
                        isString(result) ? cb(result) : cb()
                    }
                }

                rules.push(_item_)
            })

            // 默认必填校验规则
            if (!has_custom_required && isBoolean(options.required)) {
                rules.unshift({
                    required: options.required,
                    trigger : props.validTrigger,
                    message : validMessages.required(options.label || ''),
                } as FormItemRule)
            }

            return rules
        }

        // 转换对象配置的校验规则（填充默认校验规则提示）
        function transformObjectRules(r: SdFormRenderTypes.FieldRule, options: { label?: string; required?: boolean }) {
            // 处理对象形式配置
            const type     = r.type
            const trigger  = r.trigger || props.validTrigger
            const required = r.required ?? options.required
            const label    = options.label || ''
            const rules    = [] as FormItemRule[]

            // 必填项校验
            if (required) {
                rules.push({ required: true, trigger, message: validMessages.required(label) })
            }

            // 不能为空
            if (r.whitespace) {
                rules.push({ whitespace: true, trigger, message: validMessages.whitespace(label) })
            }

            // 类型校验及范围
            if (type) {
                rules.push({ type, message: validMessages.type(label, type) })

                if (isNumber(r.max) && isNumber(r.min)) {
                    const fn = type === 'array'
                        ? validMessages.array.range
                        : type === 'number' ? validMessages.number.range : validMessages.string.range
                    rules.push({ min: r.min, max: r.max, type, trigger, message: fn(label, r.min, r.max) })
                } else if (isNumber(r.max)) {
                    const fn = type === 'array'
                        ? validMessages.array.max
                        : type === 'number' ? validMessages.number.max : validMessages.string.max
                    rules.push({ max: r.max, type, trigger, message: fn(label, r.max) })
                } else if (r.min) {
                    const fn = type === 'array'
                        ? validMessages.array.min
                        : type === 'number' ? validMessages.number.min : validMessages.string.min
                    rules.push({ min: r.min, type, trigger, message: fn(label, r.min) })
                }
            }

            // 正则表达式
            if (r.pattern) {
                rules.push({ pattern: r.pattern, trigger, message: validMessages.pattern(label) })
            }

            // 规定范围
            if (r.enum) {
                rules.push({ enum: r.enum, trigger, message: validMessages.enum(label, r.enum) })
            }

            // 同步校验函数
            if (r.validator) {
                rules.push({
                    trigger,
                    validator: (rule, value, cb) => {
                        const result = r.validator!({ rule, value })
                        isString(result) ? cb(result) : cb()
                    },
                })
            }

            // 异步校验函数
            if (r.asyncValidator) {
                rules.push({
                    trigger,
                    asyncValidator: async (rule, value, cb) => {
                        const result = await r.asyncValidator!({ rule, value })
                        isString(result) ? cb(result) : cb()
                    },
                })
            }

            return rules
        }

        // 加载渲染表单项配置、表单项实例
        function loadField(fieldOrId: string | (string | undefined)[], config: NonNullable<SdFormRenderTypes.FieldConfig>, context: SdFormRenderFieldContext) {
            const keys = Array.isArray(fieldOrId) ? fieldOrId : [fieldOrId]
            keys.forEach((key) => {
                key && field_map.set(key, { config, context })
            })
        }

        // 卸载渲染表单项配置、表单项实例
        function unloadField(fieldOrId: string | (string | undefined)[]) {
            const keys = Array.isArray(fieldOrId) ? fieldOrId : [fieldOrId]
            keys.forEach((key) => {
                key && field_map.delete(key)
            })
        }

        // 注入上下文
        provide(sdFormRenderKey, {
            $formCtx,
            $formProps: props,
            $formSlots: ctx.slots,
            $formModel: state.model,
            $extraData: state.extraData,
            getComponentConfig,
            tranformRules,
            loadField,
            unloadField,
        })

        ctx.expose($formCtx)

        const renderSchema = (schema: SdFormRenderTypes.FieldConfig[] = []) => {
            return schema.map(item => ([
                h(FormRenderField, {
                    item,
                    model: state.model,
                    key  : uniqueId('field'),
                }),
            ]))
        }

        return () => {
            const vnodes = renderSchema(props.schema || [])
            const slot_extra   = ctx.slots['extra']
            const slot_default = ctx.slots['default']

            return h(ElForm, {
                ...form_props$.value,
                ref     : form_ref,
                onValidate,
                onSubmit: withModifiers(onSubmit, ['prevent']),
            }, () => [
                props.layout
                    ? h(ElRow, { gutter: 15, ...props.rowProps }, () => vnodes)
                    : vnodes,
                slot_default ? slot_default() : null,
                slot_extra   ? slot_extra()   : null,
            ])
        }
    },
})
</script>
