import type { VNode, Ref } from 'vue'
import type { SdDialogContext } from './types'
import type { SdDialogProps   } from './dialog'

import { createVNode, render, isRef } from 'vue'
import { globalConfig } from '../../../config'
import { isFunction } from 'lodash-es'

import Dialog from './dialog.vue'

type RenderContentType         = string | VNode | null | undefined
type RenderMethodReturn        = RenderContentType | RenderContentType[]
type ContextParams             = { $dialogCtx: SdDialogContext }
type ContextParamsByCommit     = ContextParams & { name: string }
type ResolveDataFn<ReturnData> = (data: ReturnData) => void

export interface ShowDialogConfig<ReturnData> extends SdDialogProps {
    ref              ?: Ref<SdDialogContext | null>
    command          ?: Record<string, (params: ContextParams, fn: ResolveDataFn<ReturnData>) => void>
    render           ?: (params: ContextParams) => RenderMethodReturn
    renderHeader     ?: (params: ContextParams) => RenderMethodReturn
    renderHeaderExtra?: (params: ContextParams) => RenderMethodReturn
    renderBodyTop    ?: (params: ContextParams) => RenderMethodReturn
    renderBodyBottom ?: (params: ContextParams) => RenderMethodReturn
    renderFooter     ?: (params: ContextParams) => RenderMethodReturn
    renderFooterExtra?: (params: ContextParams) => RenderMethodReturn
    onOpen           ?: (params: ContextParams) => void
    onOpened         ?: (params: ContextParams) => void
    onClose          ?: (params: ContextParams) => void
    onClosed         ?: () => void
    onCancel         ?: (params: ContextParams, fn: ResolveDataFn<ReturnData>) => void
    onConfirm        ?: (params: ContextParams, fn: ResolveDataFn<ReturnData>) => void
    onCommit         ?: (params: ContextParamsByCommit) => void
    onOpenAutoFocus  ?: (params: ContextParams) => void
    onCloseAutoFocus ?: (params: ContextParams) => void
    onClear          ?: () => void  // 用于二次封装作为清理引用钩子，无需再对 onClosed 包装。
    onScroll         ?: (params: { scrollTop: number; scrollLeft: number; $dialog: SdDialogContext }) => void
}

export function showDialog<ReturnData = any>(
    config: ShowDialogConfig<ReturnData>,
    options?: { appContext?: any },
): Promise<{ cancel: boolean; confirm: boolean }> {
    return new Promise((resolve) => {
        const result = {
            cancel : false, // 点击了取消按钮
            confirm: false, // 点击了确认按钮
            data   : null,
        }

        // 回调设置数据
        const resolve_data = (data: any) => { result.data = data }

        // 取得弹窗组件属性配置，排除 render 函数
        const props = { ...config }
        const dialog_ref = props.ref
        Object.keys(props).forEach((k) => {
            if (k.startsWith('render') || k === 'ref' || k === 'command') {
                Reflect.deleteProperty(props, k)
            }
        })

        // 创建挂载容器
        const container = document.createElement('div')

        // 点击取消按钮事件处理
        props.onCancel = (ctx: ContextParams) => {
            result.cancel  = true
            result.confirm = false
            result.data    = null
            isFunction(config.onCancel) && config.onCancel(ctx, resolve_data)
        }

        // 点击确认按钮事件处理
        props.onConfirm = (ctx: ContextParams) => {
            result.cancel  = false
            result.confirm = true
            result.data    = null
            isFunction(config.onConfirm) && config.onConfirm(ctx, resolve_data)
        }

        // 扩展自定义事件
        props.onCommit = ({ name, $dialogCtx }: ContextParamsByCommit) => {
            const fn = config.command ? config.command[name] : null
            isFunction(fn) && fn({ $dialogCtx }, resolve_data)
        }

        // 组件关闭（动画结束已隐藏）
        props.onClosed = () => {
            isFunction(config.onClosed) && config.onClosed()
            isFunction(config.onClear ) && config.onClear()
            if (dialog_ref && isRef(dialog_ref)) dialog_ref.value = null // 清理组件引用
            render(null, container) // 清理DOM，避免网页残留元素
            resolve(result)      // Promise 执行完毕
        }

        // 创建 dialog 虚拟DOM
        const $vnode = createVNode(Dialog, props, {
            'default'     : config.render,
            'header'      : config.renderHeader,
            'header-extra': config.renderHeaderExtra,
            'body-top'    : config.renderBodyTop,
            'body-bottom' : config.renderBodyBottom,
            'footer'      : config.renderFooter,
            'extra'       : config.renderFooterExtra,
        })

        /**
         * 通过 createVNode 创建的组件 appContext 为空，需要手动关联
         * - 如不关联 appContext, 则无法通过使用 resolveComponent 查找到全局组件
         */
        const appContext = options?.appContext || globalConfig.app?._context
        if (appContext) $vnode.appContext = appContext

        // 渲染虚拟节点
        render($vnode, container)

        // 支持多次调用
        if (container.firstChild) {
            document.body.appendChild(container.firstChild)
        }

        // 显示抽屉
        $vnode.component?.exposed?.show()

        // 赋值组件引用
        if (isRef(dialog_ref)) dialog_ref.value = $vnode.component?.exposed as SdDialogContext
    })
}
