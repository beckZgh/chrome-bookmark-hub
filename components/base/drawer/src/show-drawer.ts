import type { VNode, Ref } from 'vue'
import type { SdDrawerContext } from './types'
import type { SdDrawerProps } from './drawer'

import { createVNode, render, isRef } from 'vue'
import { globalConfig } from '../../../config'
import { isFunction } from 'lodash-es'

import Drawer from './drawer.vue'

type RenderContentType  = string | VNode | null | undefined
type RenderMethodReturn = RenderContentType | RenderContentType[]
type ContextParams = { $drawerCtx: SdDrawerContext }
type ResolveDataFn<ReturnData> = (data: ReturnData) => void

export interface ShowDrawerConfig<ReturnData> extends SdDrawerProps {
    ref              ?: Ref<SdDrawerContext | null>
    render           ?: (params: ContextParams) => RenderMethodReturn
    renderHeaderTitle?: (params: ContextParams) => RenderMethodReturn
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
    onOpenAutoFocus  ?: (params: ContextParams) => void
    onCloseAutoFocus ?: (params: ContextParams) => void
    onClear          ?: () => void  // 用于二次封装作为清理引用钩子，无需再对 onClosed 包装。
    onScroll         ?: (params: { scrollTop: number; scrollLeft: number; $dialog: SdDrawerContext }) => void
}

// 需要排除的 key
const OMIT_KEYS: Record<string, boolean> = {
    'ref              ': true,
    'render           ': true,
    'renderHeaderTitle': true,
    'renderHeaderExtra': true,
    'renderBodyTop    ': true,
    'renderBodyBottom ': true,
    'renderFooter     ': true,
    'renderFooterExtra': true,
}

export function showDrawer<ReturnData = any>(
    config: ShowDrawerConfig<ReturnData>,
    options?: { appContext?: any },
): Promise<{ cancel: boolean; confirm: boolean; data: null | ReturnData }> {
    return new Promise((resolve) => {
        const result = {
            cancel : false, // 点击了取消按钮
            confirm: false, // 点击了确认按钮
            data   : null  , // 返回数据
        }

        // 回调设置数据
        const resolve_data = (data: any) => { result.data = data }

        // 取得抽屉组件属性配置，排除 render 函数
        const props = { ...config }
        const drawer_ref = props.ref
        Object.keys(props).forEach((k) => {
            if (OMIT_KEYS[k] === true) {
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

        // 组件关闭（动画结束已隐藏）
        props.onClosed = () => {
            isFunction(config.onClosed) && config.onClosed()
            isFunction(config.onClear ) && config.onClear()
            if (drawer_ref && isRef(drawer_ref)) drawer_ref.value = null // 清理组件引用
            render(null, container) // 清理DOM，避免网页残留元素
            resolve(result)      // Promise 执行完毕
        }

        // 创建 drawer 虚拟DOM
        const $vnode = createVNode(Drawer, props, {
            'default'     : config.render,
            'title'       : config.renderHeaderTitle,
            'header-extra': config.renderHeaderExtra,
            'body-top'    : config.renderBodyTop,
            'body-bottom' : config.renderBodyBottom,
            'footer'      : config.renderFooter,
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
        if (isRef(drawer_ref)) drawer_ref.value = $vnode.component?.exposed as SdDrawerContext
    })
}
