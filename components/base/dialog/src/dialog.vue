<script lang="ts">
import type { CSSProperties } from 'vue'
import type { DialogProps   } from 'element-plus'
import type { SdDialogTypes } from './types'

import { defineComponent, computed, ref, watch, reactive } from 'vue'
import { ElDialog, ElScrollbar, ElButton, ElIcon         } from 'element-plus'
import { Close as IconClose                              } from '@element-plus/icons-vue'
import { sdDialogProps, sdDialogEmits, sdDialogOmitKeys  } from './dialog'
import { isString, isFunction, omit, get, set            } from 'lodash-es'
import { globalConfig } from '../../../config'

export default defineComponent({
    name        : 'SdDialog',
    components  : { ElDialog, ElScrollbar, ElButton, ElIcon, IconClose },
    inheritAttrs: false,
    props       : sdDialogProps,
    emits       : sdDialogEmits,
    setup(props, ctx) {
        const scroll_ref         = ref() // 滚动容器引用
        const scroll_content_ref = ref<HTMLDivElement>() // 滚动容器内容区域容器引用

        const state = reactive<SdDialogTypes.State>({
            visible                : props.modelValue,
            title                  : props.title,
            submitting             : props.submitting,
            loading                : props.loading,
            cancel_button_visible  : props.showCancelButton,
            cancel_button_disabled : props.disabledCancelButton,
            cancal_button_text     : props.cancelButtonText,
            confirm_button_visible : props.showConfirmButton,
            confirm_button_disabled: props.disabledConfirmButton,
            confirm_button_text    : props.confirmButtonText,
        })

        watch(() => props.modelValue           , (val) => { state.visible = val })
        watch(() => state.visible              , (val) => { ctx.emit('update:modelValue', val)  })
        watch(() => props.title                , (val) => { state.title                   = val }) // 弹窗标题
        watch(() => props.loading              , (val) => { state.loading                 = val }) // 加载中状态
        watch(() => props.submitting           , (val) => { state.submitting              = val }) // 提交中状态
        watch(() => props.showCancelButton     , (val) => { state.cancel_button_visible   = val }) // 显示取消按钮
        watch(() => props.disabledCancelButton , (val) => { state.cancel_button_disabled  = val }) // 禁用取消按钮
        watch(() => props.cancelButtonText     , (val) => { state.cancal_button_text      = val }) // 自定义取消按钮文本
        watch(() => props.showConfirmButton    , (val) => { state.confirm_button_visible  = val }) // 显示确认按钮
        watch(() => props.disabledConfirmButton, (val) => { state.confirm_button_disabled = val }) // 禁用确认按钮
        watch(() => props.confirmButtonText    , (val) => { state.confirm_button_text     = val }) // 自定义确认按钮文本

        // 上下文
        const $dialogCtx = {
            show,
            hide,
            setOption,
            getOption,
            scrollToTop,
            scrollToBottom,
            resetScroll,
            confirm: handleConfirmButtonClick,
            cancel : handleCancelButtonClick,
            commit,
        }

        // el-dialog 组件属性配置
        const dialog_props$ = computed(() => omit(props, ...sdDialogOmitKeys) as DialogProps)

        // 内容区域滚动样式
        const scrollbar_style$ = computed(() => {
            const styles: CSSProperties = {}
            let height: string | number = ''
            if (props.fullscreen) {
                height = '100%'
            } else {
                height = isString(props.height) ? props.height : `${ props.height }px`
            }
            styles.height = height

            // 补充最大内容区域高度
            if (props.maxHeight !== undefined) {
                styles.maxHeight = isString(props.maxHeight) ? props.maxHeight : `${ props.maxHeight }px`
            }

            return styles
        })

        // 是否允许关闭
        async function _canAllowClose(): Promise<boolean> {
            // 提交中状态，不允许关闭
            if (state.submitting) return false

            // 自定义是否允许关闭函数
            if (isFunction(props.beforeClose)) {
                const ok = await props.beforeClose({ $dialogCtx })
                if ( !ok ) return false
            }

            return true
        }

        // 是否可关闭抽屉
        // done(true) 表示不可关闭
        const onBeforeClose = async (done: (cancel?: boolean) => void) => {
            const allow = await _canAllowClose()
            done(!allow)
        }

        // ===================================================================================

        // 点击关闭按钮
        const handleCloseButtonClick = async () => {
            const allow = await _canAllowClose()
            if ( !allow ) return

            state.visible = false
        }

        // 点击取消按钮
        async function handleCancelButtonClick() {
            const allow = await _canAllowClose()
            if ( !allow ) return

            ctx.emit('cancel', { $dialogCtx })
            state.visible = false
        }

        // 点击确认按钮
        function handleConfirmButtonClick() {
            ctx.emit('confirm', { $dialogCtx })
        }

        // 自定义提交事件，用于二次封装取得弹窗组件上下文，如 showDialog 可通过 onCommit 扩展 command 对象事件方法映射
        function commit(name: string) {
            ctx.emit('commit', { name, $dialogCtx })
        }

        // ===================================================================================

        function onOpen() {
            globalConfig.event?.onModalShow('dialog', props)
            ctx.emit('open', { $dialogCtx })
        }

        function onOpened() {
            ctx.emit('opened', { $dialogCtx })
        }

        function onClose() {
            globalConfig.event?.onModalHide('dialog', props)
            ctx.emit('close', { $dialogCtx })
        }

        function onClosed() {
            ctx.emit('closed')
        }

        function onOpenAutoFocus() {
            ctx.emit('openAutoFocus', { $dialogCtx })
        }

        function onCloseAutoFocus() {
            ctx.emit('closeAutoFocus', { $dialogCtx })
        }

        function onScroll(event: { scrollLeft: number; scrollTop: number }) {
            ctx.emit('scroll', { ...event, $dialogCtx })
        }

        // ===================================================================================
        // 显示弹窗
        function show() { state.visible = true }

        // 关闭弹窗
        function hide() { state.visible = false }

        // 滚动至顶部
        function scrollToTop() { scroll_ref.value?.setScrollTop(0) }

        // 滚动至底部
        function scrollToBottom() {
            const $content = scroll_content_ref.value
            if ( !$content ) return

            scroll_ref.value?.setScrollTop($content.scrollHeight + $content.clientHeight)
        }

        // 重置滚动条
        function resetScroll() { scroll_ref.value?.scrollTo({ left: 0, top: 0 }) }

        // 设置部分选项
        function setOption(options: Record<string, any> = {}) {
            for (const k in options) {
                if (k in state) set(state, k, options[k])
            }
        }

        // 取得选项值
        function getOption<K extends keyof SdDialogTypes.State>(key: K): SdDialogTypes.State[K] {
            return get(state, key)
        }

        // 组件公开方法
        ctx.expose($dialogCtx)

        return {
            slot_scope: { $dialogCtx },
            scroll_ref,
            scroll_content_ref,
            state,
            dialog_props$,
            scrollbar_style$,
            onBeforeClose,
            handleCloseButtonClick,
            handleCancelButtonClick,
            handleConfirmButtonClick,
            onOpen,
            onOpened,
            onClose,
            onClosed,
            onOpenAutoFocus,
            onCloseAutoFocus,
            onScroll,
        }
    },
})
</script>

<template>
    <ElDialog
        v-bind="dialog_props$"
        v-model="state.visible"
        :show-close="false"
        :before-close="onBeforeClose"
        class="sd-dialog"
        :modal-class="`sd-dialog-modal ${ dialog_props$.modalClass || '' }`"
        @open="onOpen"
        @opened="onOpened"
        @close="onClose"
        @closed="onClosed"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
    >
        <!-- 顶部区域 -->
        <template #header>
            <div class="sd-dialog__header" :style="headerStyle">
                <slot  name="header" v-bind="slot_scope">
                    <span class="sd-dialog__header-title" :style="titleStyle">
                        {{ state.title }}
                    </span>
                </slot>

                <slot name="header-extra" v-bind="slot_scope" />

                <div v-if="showClose" class="sd-dialog__close-icon" @click="handleCloseButtonClick">
                    <ElIcon :size="closeIconSize" :color="closeIconColor">
                        <IconClose />
                    </ElIcon>
                </div>
            </div>
        </template>

        <!-- 内容之前 -->
        <slot name="body-before" v-bind="slot_scope" />
        <slot name="body-top" v-bind="slot_scope" />

        <!-- 内容区域 -->
        <ElScrollbar
            v-if="fullscreen || height !== 'auto' || maxHeight !== undefined"
            ref="scroll_ref"
            v-bind="scrollbarConfig"
            :wrap-style="scrollbar_style$"
            @scroll="onScroll"
        >
            <div ref="scroll_content_ref" class="sd-dialog__body" :style="bodyStyle">
                <slot v-bind="slot_scope" />
            </div>
        </ElScrollbar>

        <div v-else class="sd-dialog__body" :style="bodyStyle">
            <slot v-bind="slot_scope" />
        </div>

        <!-- 内容之后 -->
        <slot name="body-after" v-bind="slot_scope" />
        <slot name="body-bottom" v-bind="slot_scope" />

        <!-- 底部区域 -->
        <div v-if="showFooter" class="sd-dialog__footer" :style="footerStyle">
            <slot name="footer" v-bind="slot_scope">
                <div v-if="$slots.extra" class="sd-dialog__footer-extra">
                    <slot name="extra" v-bind="slot_scope" />
                </div>
                <ElButton
                    v-if="state.cancel_button_visible"
                    :disabled="state.cancel_button_disabled || state.submitting"
                    @click="handleCancelButtonClick"
                >
                    {{ state.cancal_button_text }}
                </ElButton>
                <ElButton
                    v-if="state.confirm_button_visible"
                    type="primary"
                    :loading="state.submitting"
                    :disabled="state.confirm_button_disabled || state.submitting"
                    @click="handleConfirmButtonClick"
                >
                    {{ state.confirm_button_text }}
                </ElButton>
            </slot>
        </div>
    </ElDialog>
</template>
