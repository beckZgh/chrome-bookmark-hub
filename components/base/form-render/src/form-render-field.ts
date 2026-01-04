

import type { Component, PropType, VNode } from 'vue'
import type { SdFormRenderTypes, SdFormRenderFieldContext } from './types.ts'
import type { ColProps, FormItemProps } from 'element-plus'

import {
    defineComponent,
    reactive, ref, h, computed, watch, inject, resolveComponent,
    onMounted,
    onBeforeUnmount,
} from 'vue'
import {
    isNumber, isPlainObject, isString, isFunction, isUndefined, isArray,
    defaults, get, set, uniqueId,
} from 'lodash-es'
import { ElCol, ElFormItem, ElIcon, ElTooltip } from 'element-plus'
import { sdFormRenderKey   } from './token.ts'
import { RAW_HTML_TAGS_SET } from './config.ts'
import { Warning           } from '@element-plus/icons-vue'

const isFun = isFunction // 重新简短命名

type RenderVNode = SdFormRenderTypes.RenderVNode
const FormRenderField: any = defineComponent({
    name : 'SdFormRenderField',
    props: {
        bindField: { type: String }, // left、right、tip 关联的 field
        item     : { type: Object as PropType<SdFormRenderTypes.FieldConfig>, required: true },
        model    : { type: Object as PropType<Record<string, any>>, required: true           }, // 在循环中，则是循环中的对象
        index    : { type: Number as PropType<number>                                        }, // 在循环中的下标
    },
    setup(props) {
        const {
            $formCtx,
            $formModel,
            $extraData,
            $formProps,
            $formSlots,
            getComponentConfig,
            tranformRules,
            loadField,
            unloadField,
        } = inject(sdFormRenderKey)!

        // 当前表单项配置
        const config = reactive<SdFormRenderTypes.EditFieldConfig>(defaults(props.item, {
            id             : undefined,
            field          : undefined,
            dependencies   : undefined, // 自动监听声明依赖项，重置当前值
            col            : false,
            // -----------------
            formItem       : true,
            label          : '',
            labelHelp      : '',
            required       : undefined,
            rules          : undefined,
            // -----------------
            options        : undefined,
            optionsTo      : 'options', // 声明数据赋值至渲染组件的哪个属性
            optionsProp    : undefined, // 声明数据属性映射
            selectedValueTo: undefined, // 声明将选中的数据同步至表单
            // -----------------
            tag            : undefined,
            props          : {},
            events         : undefined,
            slots          : undefined,
            placeholder    : undefined,
            disabled       : false,
            style          : undefined,
            // -----------------
            left           : undefined,
            right          : undefined,
            tip            : undefined,
            // -----------------
            hidden         : false,
            // -----------------
            children       : undefined,
            // -----------------
            onMounted      : undefined,
            onBeforeUnmount: undefined,
            // -----------------
            params         : undefined,
        }))

        const field_ref = ref<any>()          // 表单项组件引用
        const raw_field = config.field || ''  // 不支持动态变更
        const raw_id    = config.id    || ''  // 不支持动态变更

        // 用于数组值类型的组件进行解构，如 日期范围组件 begin_date,end_date@daterange
        const arr_fields = raw_field.includes(',')
            ? raw_field.split(',').filter(s => !!s.trim())
            : null

        // 用于较为复杂类型组件，需同时关联多个值，如自定义的组件
        const multi_fields = raw_field.includes(';')
            ? raw_field.split(';').filter(s => !!s.trim())
            : null

        // --- 初始化默认值 ----------------------------------------------------------------------------

        if (multi_fields) {
            // 初始化多个双向绑定值组件的默认值
            if (isPlainObject(config.value)) {
                multi_fields.forEach((key) => {
                    const k = getLastKey(key)
                    if (isUndefined(getValue(key)) && k in config.value) {
                        setValue(key, config.value[k])
                    }
                })
            }
        } else if (arr_fields) {
            // 初始化日期类组件的默认值
            if (isPlainObject(config.value)) {
                arr_fields.forEach((key) => {
                    const k = getLastKey(key)
                    if (isUndefined(getValue(key)) && k in config.value) {
                        setValue(key, config.value[k])
                    }
                })
            }
        } else if (raw_field && isUndefined(getValue(raw_field)) && !isUndefined(config.value)) {
            // 初始化双向绑定默认值
            setValue(raw_field, config.value)
        }

        // 外部关联字段的值
        const field_value$ = computed({
            get: () => {
                // 控件的左右提示组件不处理
                if (props.bindField) return undefined

                if (multi_fields) {
                    // 多字段构造对象返回
                    return multi_fields.reduce((o, k) => {
                        o[k] = getValue(k)
                        return o
                    }, {} as Record<string, any>)

                } else if (arr_fields) {

                    // 数组解构字段构造数组返回
                    const data = arr_fields.reduce((o, k) => {
                        o[k] = getValue(k)
                        return o
                    }, {} as Record<string, any>)

                    return Object.values(data).some(v => [null, undefined].includes(v)) ? null : data

                } else if (raw_field) {

                    return getValue(raw_field)
                }
            },
            set: (value: any) => {
                // 控件的左右提示组件不处理
                if (props.bindField) return

                // 多个双向绑定值的组件无需处理
                if (multi_fields) return

                if (arr_fields) {
                    // 处理 ElementPlus 日期组件数组类型解构分发相关值
                    arr_fields.forEach((k, i) => { setValue(k, isArray(value) ? value[i] : value) })
                } else {
                    setValue(raw_field, value)
                }
            },
        })

        // 用于数组解构双向绑定的值，用于 form-item 进行绑定校验
        const field_arr_value$ = computed(() => {
            if (!arr_fields) return undefined

            // ElementPlus 日期组件默认清空为 null，要么需要同时设置值，有一个未填则认为 null
            const values = arr_fields.map(k => getValue(k) || undefined)
            return values.some(v => [null, undefined].includes(v)) ? null : values
        })

        // 同步 ElementPlus 日期组件数组值用于校验
        if (arr_fields) {
            watch(field_arr_value$, (val) => {
                // 不处理嵌套路径，整体 key 作为一个关联值
                props.model[raw_field] = val
            }, { immediate: true })
        }

        // 当前上下文
        const $fieldCtx: SdFormRenderFieldContext = {
            getInstance: () => field_ref.value,
            setValue   : (val: any) => {
                // 控件的左右提示组件更新当前值
                if (props.bindField) {
                    $formCtx.getFieldContext(props.bindField)?.setValue(val)
                    return
                }

                if (multi_fields) {
                    multi_fields.forEach((k) => { setValue(k, isPlainObject(val) ? val[k] : val) })
                } else if (arr_fields) {
                    arr_fields.forEach((k) => { setValue(k, isPlainObject(val) ? val[k] : val) })
                } else if (raw_field) {
                    setValue(raw_field, val)
                }
            },
            getValue: () => {
                // 控件的左右提示组件获取当前值
                if (props.bindField) {
                    return $formCtx.getFieldContext(props.bindField)?.getValue()
                } else {
                    return field_value$.value
                }
            },
            bindField: props.bindField,
            config,
            validate : (alertMessage?: boolean): Promise<boolean> => {
                return $formCtx.validateField(props.bindField || raw_field, alertMessage)
            },
            clearValidate: () => {
                $formCtx.clearValidate(props.bindField || raw_field)
            },
        }

        // 绑定表单项配置
        loadField([raw_field, raw_id], config, $fieldCtx)

        // --- 是否隐藏 ----------------------------------------------------------------------------

        const hidden$ = computed(() => isFun(config.hidden) ? config.hidden(getParams()) : !!config.hidden)

        // --- 栅格布局相关（Col） -----------------------------------------------------------------

        const col_props$ = computed<Partial<ColProps>>(() => {
            return isPlainObject(config.col)
                ? config.col as Object
                : { span: isNumber(config.col) ? config.col : 24 }
        })

        // --- 表单域相关（FormItem） --------------------------------------------------------------

        // 标题
        const label$ = computed(() => isFun(config.label) ? config.label(getParams()) : config.label)

        // 标题帮助
        const label_help$ = computed(() => isFun(config.labelHelp) ? config.labelHelp(getParams()) : config.labelHelp)

        // 是否必填
        const required$ = computed(() => isFun(config.required) ? config.required(getParams()) : config.required)

        // 校验规则
        const rules$ = computed(() => {
            const label    = label$.value
            const required = required$.value
            const rules    = config.rules

            // 仅必填，无其它校验规则
            if (required === true && isUndefined(rules)) {
                return tranformRules({ required: true }, { required, label })
            }

            // 处理函数
            if (isFun(rules)) {
                const result = rules(getParams())
                return result ? tranformRules(result, { required, label }) : undefined
            } else {
                return rules ? tranformRules(rules, { required, label }) : undefined
            }
        })

        // 表单域属性配置
        const form_item_props$ = computed<Partial<FormItemProps>>(() => {
            const formItem = config.formItem
            if (formItem === false) return {}

            return {
                prop : raw_field,
                label: label$.value,
                rules: rules$.value,
                ...(isPlainObject(formItem) ? formItem as Object : {}),
            }
        })

        // --- 控制相关 ----------------------------------------------------------------------------

        // 控件参数
        const widget_props$ = computed(() => isFun(config.props) ? config.props(getParams()) : config.props)

        // 控件样式
        const widget_style$ = computed(() => isFun(config.style) ? config.style(getParams()) : config.style)

        // 控件禁用
        const widget_disabled$ = computed(() => isFun(config.disabled) ? config.disabled(getParams()) : !!config.disabled)

        // 控件选项列表
        const widget_options$ = computed(() => isFun(config.options) ? config.options(getParams()) : config.options)

        // 控件占位符文本
        const widget_placeholder$ = computed(() => {
            // 自定义
            if (isFun(config.placeholder)) {
                return config.placeholder(getParams())
            } else if (!isUndefined(config.placeholder)) {
                return config.placeholder
            }

            const tag = isString(config.tag) ? config.tag : ''
            if ( !tag ) return

            // 未声明默认补充占位符文本前缀不处理
            const conf = getComponentConfig(tag)
            if ( !conf || !conf.defaultPlaceholder) return

            // 生成默认占位符文本
            return conf.defaultPlaceholder.replace(/\{\{\s*label\s*\}\}/, label$.value || '')
        })

        // 控件事件
        const widget_events$ = computed(() => {
            const wrap_events = {} as any
            if (config.events) {
                for (const k in config.events) {
                    const fn = config.events[k]
                    if (isFun(fn)) {
                        wrap_events[k] = ($event: any) => fn(getParams({ $event }))
                    }
                }
            }
            return wrap_events
        })

        // 控件插槽
        const widget_slots$ = computed(() => {
            const wrap_slots = {} as any
            if (config.slots) {
                for (const k in config.slots) {
                    const fn = config.slots[k]
                    if (isFun(fn)) {
                        wrap_slots[k] = () => fn(getParams())
                    }
                }
            }
            return wrap_slots
        })

        // 监听依赖变化,重置值(TODO：待完善)
        watch(() => {
            if (!config.dependencies) {
                return false
            } else {
                return config.dependencies.map(key => getValue(key))
            }
        }, (val) => {
            if (val === false) return

            $fieldCtx.setValue(undefined)
            setTimeout(() => { $fieldCtx.clearValidate() }, 0) // 清空校验

        }, { deep: true })

        // -----------------------------------------------------------------------------------------

        // 更新选中的数据（数组解构字段、多字段项不支持）
        let timer: any
        if (raw_field && !arr_fields && !multi_fields) {
            updateSelectedValueTo()
            watch(() => [field_value$.value, widget_options$.value], updateSelectedValueTo)

            // 更新选中的数据
            function updateSelectedValueTo() {
                timer && clearTimeout(timer)
                timer = setTimeout(() => {
                    const selectedValueTo = config.selectedValueTo
                    if ( !selectedValueTo ) return

                    const options   = widget_options$.value || []
                    const value     = field_value$.value
                    const value_key = config.optionsProp?.value || widget_props$.value.prop?.value || 'value'

                    const item = options.find(o => o[value_key] === value)

                    if (isPlainObject(selectedValueTo)) {
                        Object.entries(selectedValueTo).forEach(([key, to_key]) => {
                            setValue(to_key, item ? item[key] : undefined)
                        })
                    } else if (isString(selectedValueTo)) {
                        setValue(selectedValueTo, item)
                    }
                }, 0)
            }
        }

        onMounted(() => {
            isFun(config.onMounted) && config.onMounted(getParams())
        })

        onBeforeUnmount(() => {
            timer && clearTimeout(timer)
            isFun(config.onBeforeUnmount) && config.onBeforeUnmount(getParams())
            unloadField([raw_field, raw_id]) // 移除关联
        })

        // 设置指定值
        function setValue(k: string, v: any) {
            set(props.model, k, v)
        }

        // 获取指定值
        function getValue(k: string) {
            return get(props.model, k)
        }

        // 取得指定嵌套路径的最后一个 key
        function getLastKey(key: string) {
            const idx = key.lastIndexOf('.')
            if (idx !== -1) {
                return key.slice(idx + 1)
            } else {
                return key
            }
        }

        // 取得统一的回调函数参数
        // TODO: 待处理类型实例化过深 SdFormRenderTypes.CallbackBaseParams
        function getParams(extra?: Record<string, any>): any {
            return {
                ...extra,
                $formProps,
                $formCtx,
                $formModel,
                $extraData,
                $fieldCtx,
                $value: field_value$.value,
                $index: props.index,
                $model: props.model,
            }
        }

        // 是否原始标签（非组件标签）
        function isHtmlTag(tag?: unknown): boolean {
            return isString(tag) && RAW_HTML_TAGS_SET.has(tag)
        }

        // --- 渲染相关 ----------------------------------------------------------------------------

        // 渲染表单项子项列表
        const renderItemChildren = (children?: SdFormRenderTypes.FieldConfigChildren): RenderVNode | RenderVNode[] => {
            if (!children) return null

            // 自定义渲染
            if (isFun(children)) return children(getParams())

            const childrens = Array.isArray(children) ? children : [children]
            return childrens.map((c) => {
                if (isString(c)) {
                    return c
                } else {
                    return h(FormRenderField, { item: c, model: props.model, key: uniqueId('field') }) as any
                }
            })
        }

        // 渲染表单项周围区域
        const renderItemArround = (position: 'left' | 'right' | 'tip', arround?: SdFormRenderTypes.FieldConfigArround): RenderVNode[] => {
            // 未配置
            if (!arround) return [null]

            // 自定义渲染
            if (isFun(arround)) {
                const vnode = arround(getParams())
                return Array.isArray(vnode) ? vnode : [vnode]
            }

            // 插槽函数
            const slot_fun = $formSlots[`${ raw_field }_${ position }`] || $formSlots[`${ raw_id }_${ position }`]
            if (isFun(slot_fun)) return slot_fun(getParams())

            const arrounds = Array.isArray(arround) ? arround : [arround]
            return arrounds.map((arround) => {
                if (isString(arround)) {
                    if (position === 'tip') {
                        return h('div', { class: 'sd-form-render-field__tip' }, arround)
                    } else {
                        return h('span', { class: `sd-form-render-field__${ position }` }, arround)
                    }
                } else {
                    return h(FormRenderField, {
                        item     : { ...arround, formItem: false },
                        model    : props.model,
                        bindField: raw_field,
                        key      : uniqueId('field'),
                    }) as any
                }
            })
        }

        // 渲染表单项
        const renderItem = (): RenderVNode | RenderVNode[] => {
            // 渲染子项
            const children_vnode = renderItemChildren(config.children)

            // render 函数
            const tag = config.tag || ''
            if (isFun(tag)) return tag(getParams())

            // 插槽函数
            const slot_fun = $formSlots[raw_field] || $formSlots[raw_id]
            if (isFun(slot_fun)) return slot_fun(getParams())

            // 未声明当前渲染组件，如声明子配置则渲染
            if (!tag) return children_vnode

            let default_props: Record<string, any> | undefined = {}
            let is_raw_html = false

            let comp: string | Component
            if (isHtmlTag(tag)) {
                comp = tag
                is_raw_html = true
            } else {
                const conf = getComponentConfig(tag)

                if (conf) {
                    // 取得组件配置默认属性
                    default_props = conf.defaultProps

                    if (isString(conf.component)) {
                        comp = isHtmlTag(conf.component) ? conf.component : resolveComponent(conf.component)
                    } else {
                        comp = conf.component
                    }
                } else {
                    comp = resolveComponent(tag)

                    // 非有效组件
                    if (isString(comp)) return null
                }

            }

            // 组件属性
            const widget_props: Record<string, any> = {
                ref: field_ref,
                ...default_props,
                ...widget_props$.value,
                ...widget_events$.value,
            }

            // 补充样式
            if (widget_style$.value) widget_props.style = widget_style$.value

            // 非 Html 标签，则补充组件相关属性
            if (!is_raw_html) {
                // 禁用状态
                widget_props.disabled = widget_disabled$.value

                // 避免覆盖部分组件自行完成数据源的加载（如异步加载函数）
                if (widget_options$.value) widget_props[config.optionsTo!] = widget_options$.value
                if (config.optionsProp   ) widget_props.prop = config.optionsProp

                // 占位文本
                if (!isUndefined(widget_placeholder$.value)) {
                    widget_props.placeholder = widget_placeholder$.value
                }

                if (multi_fields) {
                    // 双向绑定组件声明的固定值（不利于多次使用）
                    // multi_fields.forEach((key) => {
                    //     const k = getLastKey(key)
                    //     widget_props[k] = getValue(key)
                    //     widget_props[`onUpdate:${ k }`] = (val: any) => { setValue(key, val) }
                    // })
                    // 双向绑定多个值（可自定义字段名、且可多次使用）
                    multi_fields.forEach((key, idx) => {
                        widget_props[`modelValue${ idx + 1 }`] = getValue(key)
                        widget_props[`onUpdate:modelValue${ idx + 1 }`] = (val: any) => { setValue(key, val) }
                    })
                } else {
                    // 双向绑定单个值
                    widget_props.modelValue = arr_fields ? field_arr_value$.value : field_value$.value
                    widget_props['onUpdate:modelValue'] = (val: any) => { field_value$.value = val }
                }
            }

            // 补充组件插槽
            let widget_slots: Record<string, any> | undefined = {}

            if (children_vnode) widget_slots.default = () => children_vnode
            if (!is_raw_html  ) Object.assign(widget_slots, widget_slots$.value)

            // 空对象会造成部分组件无法显示默认内容
            if (!Object.keys(widget_slots).length) widget_slots = undefined

            let content_vnode: VNode
            if (config.left || config.right) {
                // 当前配置组件左右位置插槽
                content_vnode = h('div', { class: 'sd-form-render-field__content' }, [
                    ...renderItemArround('left', config.left),
                    h(comp, widget_props, widget_slots),
                    ...renderItemArround('right', config.right),
                ])
            } else {
                content_vnode = h(comp, widget_props, widget_slots)
            }

            return [content_vnode, ...renderItemArround('tip', config.tip)]
        }

        // 渲染表单域标题 - ElFormItem
        const renderFormItemLabel = (): RenderVNode | RenderVNode[] => {
            const label       = form_item_props$.value.label
            const labelWidth  = form_item_props$.value.labelWidth || ''
            const labelHelp   = label_help$.value
            const labelSuffix = $formProps.labelSuffix

            // 不显示标题，返回 null 会显示默认值
            if (!label || [0, '0px'].includes(labelWidth)) return ''

            const vnodes = [] as (VNode | string)[]

            // 表单域：标题
            vnodes.push(h('span', { class: 'sd-form-render-field__label' }, label))

            // 表单域：标题辅助提示
            if (labelHelp) {
                const icon_vnode = h(ElIcon, { class: 'sd-form-render-field__label-help' }, () => h(Warning))
                vnodes.push(h(ElTooltip, { content: labelHelp, placement: 'top' }, () => icon_vnode))
            }

            // 表单域：标题后缀
            if (labelSuffix) vnodes.push(labelSuffix)

            return vnodes.length ? vnodes : ''
        }

        // 渲染函数
        const render = (): RenderVNode | RenderVNode[] => {
            // 不显示
            if (hidden$.value) return null

            // 渲染表单项
            let vnode = renderItem()

            // 补充表单域
            if (config.formItem !== false) {
                const _vnode_ = vnode
                vnode = h(ElFormItem, form_item_props$.value, {
                    default: () => _vnode_,
                    label  : renderFormItemLabel,
                })
            }

            // 补充栅格布局列
            if (config.col !== false) {
                const _vnode_ = vnode
                vnode = h(ElCol, col_props$.value, () => _vnode_)
            }

            return vnode
        }

        return render
    },
})

export default FormRenderField

