import type { SdFormRenderTypes, SdFormRenderContext } from './types'
import type { SdFormRenderProps } from './form-render'
import type { Ref, StyleValue } from 'vue'
import type { ShowDialogConfig, SdDialogContext } from '../../dialog'
import type { ShowDrawerConfig, SdDrawerContext } from '../../drawer'

import { ref, h, createVNode } from 'vue'
import  { showDialog } from '../../dialog'
import  { showDrawer } from '../../drawer'

import FormRender from './form-render.vue'

import { defineFormSchema } from './form-schema-define'
import { defaults, isFunction, omit, isArray, isPlainObject } from 'lodash-es'

type ExtendFormKeys = 'labelWidth' | 'labelPosition' | 'labelSuffix' | 'widgetConfig'
interface ModalFormConfig<T extends object> extends Pick<SdFormRenderProps, ExtendFormKeys> {
    model       ?: T
    schema      ?: string | string[] | SdFormRenderTypes.FieldConfig[]
    schemaConfig?: Record<string, SdFormRenderTypes.FieldConfig>
    submit      ?: (model: T) => boolean | Promise<boolean>
    formConfig  ?: Partial<SdFormRenderProps> & { style?: StyleValue }
    formSlots   ?: Record<string, Function>
    formRef     ?: Ref<SdFormRenderContext | null>
}

const FORM_CONFIG_KEYS = [
    'labelWidth',
    'labelPosition',
    'labelSuffix',
    'widgetConfig',
    'model',
    'schema',
    'schemaConfig',
    'submit',
    'formConfig',
    'formSlots',
    'formRef',
]
// ====================================================================================================
// 弹窗表单
// ====================================================================================================

type ShowFormDialogConfig<T extends object> = ShowDialogConfig<T> & ModalFormConfig<T>
export async function showFormDialog<T extends object = Record<string, any>>(config: ShowFormDialogConfig<T>) {
    const form_ref = config.formRef || ref<SdFormRenderContext | null>()

    // 提交表单
    config.model = (config.model || {}) as T
    const submit = async ({ $dialogCtx }: { $dialogCtx: SdDialogContext }) => {
        const $form = form_ref.value
        if ( !$form ) return

        if ($dialogCtx.getOption('submitting')) return  // 提交中不处理
        $dialogCtx.setOption({ submitting: true })      // 设置为提交中状态
        // --------------------------------------------------------------------

        // 检查表单
        const valid = await $form.validate()
        if ( !valid ) return $dialogCtx.setOption({ submitting: false })

        // 未提供 submit 函数
        if (!isFunction(config.submit)) return $dialogCtx.hide()

        const can_close = await config.submit($form.getFormModel() as T) // model 克隆数据

        // --------------------------------------------------------------------
        $dialogCtx.setOption({ submitting: false })
        can_close && $dialogCtx.hide()
    }

    // 创建表单组件虚拟节点（Tips: render函数中会多次触发，在其内部会导致每次重新创建）
    const form_vnode = createFormVnode(config)

    const result = await showDialog({
        ...omit(config, FORM_CONFIG_KEYS),
        render   : () => h(form_vnode, { ref: form_ref }),
        onConfirm: config.onConfirm || submit, // 弹窗点击确认按钮
        onClear  : () => { form_ref.value = null }, // 清理引用
    })

    return {
        cancel : result.cancel,
        confirm: result.confirm,
        data   : config.model,
    }
}

// ====================================================================================================
// 抽屉表单
// ====================================================================================================

type ShowFormDrawerConfig<T extends object = Record<string, any>> = ShowDrawerConfig<T> & ModalFormConfig<T>
export async function showFormDrawer<T extends object>(config: ShowFormDrawerConfig<T>) {
    const form_ref = config.formRef || ref<SdFormRenderContext | null>()

    // 提交表单
    config.model = (config.model || {}) as T
    const submit = async ({ $drawerCtx }: { $drawerCtx: SdDrawerContext }) => {
        const $form = form_ref.value
        if ( !$form ) return

        if ($drawerCtx.getOption('submitting')) return  // 提交中不处理
        $drawerCtx.setOption({ submitting: true })      // 设置为提交中状态
        // --------------------------------------------------------------------

        // 校验表达
        const valid = await $form.validate()
        if ( !valid ) return $drawerCtx.setOption({ submitting: false })

        // 未提供 submit 函数
        if (!isFunction(config.submit)) return $drawerCtx.hide()

        const can_close = await config.submit($form.getFormModel() as T) // model 克隆数据

        // --------------------------------------------------------------------
        $drawerCtx.setOption({ submitting: false })
        can_close && $drawerCtx.hide()
    }

    // 创建表单组件虚拟节点（Tips: render函数中会多次触发，在其内部会导致每次重新创建）
    const form_vnode = createFormVnode(config)

    const result = await showDrawer({
        ...omit(config, FORM_CONFIG_KEYS),
        render   : () => h(form_vnode, { ref: form_ref }),
        onConfirm: config.onConfirm || submit, // 弹窗点击确认按钮
        onClear  : () => { form_ref.value = null }, // 清理引用
    })

    return {
        cancel : result.cancel,
        confirm: result.confirm,
        data   : config.model,
    }
}

// 创建表单组件
function createFormVnode<T extends object = Record<string, any>>(config: ModalFormConfig<T>) {
    const schema = isArray(config.schema) && isPlainObject(config.schema[0])
        ? config.schema as SdFormRenderTypes.FieldConfig[]
        :  defineFormSchema({
            schema      : (config.schema || '') as string | string[],
            schemaConfig: config.schemaConfig,
        })

    return createVNode(FormRender, {
        ...defaults({
            labelWidth   : config.labelWidth || 'auto',
            labelPosition: config.labelPosition,
            labelSuffix  : config.labelSuffix,
            model        : config.model,
            widgetConfg  : config.widgetConfig,
        }, config.formConfig),
        schema,
    }, config.formSlots)
}
