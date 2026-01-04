<script lang="ts">
import type { DrawerProps } from 'element-plus'
import type { SdDrawerTypes } from './types'

import { defineComponent, computed, ref, watch, reactive             } from 'vue'
import { ElDrawer, ElScrollbar, ElButton, ElIcon, ElLoadingDirective } from 'element-plus'
import { Close as IconClose  } from '@element-plus/icons-vue'
import { sdDrawerProps, sdDrawerEmits, sdDrawerOmitKeys  } from './drawer'
import { isString, isNumber, isBoolean, isFunction, omit, set, get } from 'lodash-es'
import { globalConfig } from '../../../config'

export default defineComponent({
    name        : 'SdDrawer',
    components  : { ElDrawer, ElScrollbar, ElIcon, IconClose, ElButton },
    directives  : { loading: ElLoadingDirective },
    inheritAttrs: false,
    props       : sdDrawerProps,
    emits       : sdDrawerEmits,
    setup(props, ctx) {
        const scroll_ref         = ref() // 滚动容器引用
        const scroll_content_ref = ref<HTMLDivElement>() // 滚动容器内容区域容器引用

        const state = reactive<SdDrawerTypes.State>({
            is_opened              : false,
            visible                : props.modelValue,
            title                  : props.title,
            background             : props.background,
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
        watch(() => props.title                , (val) => { state.title                   = val }) // 抽屉标题
        watch(() => props.background           , (val) => { state.background              = val }) // 抽屉内容区域背景色
        watch(() => props.loading              , (val) => { state.loading                 = val }) // 加载中状态
        watch(() => props.submitting           , (val) => { state.submitting              = val }) // 提交中状态
        watch(() => props.showCancelButton     , (val) => { state.cancel_button_visible   = val }) // 显示取消按钮
        watch(() => props.disabledCancelButton , (val) => { state.cancel_button_disabled  = val }) // 禁用取消按钮
        watch(() => props.cancelButtonText     , (val) => { state.cancal_button_text      = val }) // 自定义取消按钮文本
        watch(() => props.showConfirmButton    , (val) => { state.confirm_button_visible  = val }) // 显示确认按钮
        watch(() => props.disabledConfirmButton, (val) => { state.confirm_button_disabled = val }) // 禁用确认按钮
        watch(() => props.confirmButtonText    , (val) => { state.confirm_button_text     = val }) // 自定义确认按钮文本

        // 上下文
        const $drawerCtx = {
            show,
            hide,
            setOption,
            getOption,
            scrollToTop,
            scrollToBottom,
            resetScroll,
            confirm: handleConfirmButtonClick,
            cancel : handleCancelButtonClick,
        }

        // el-drawer 组件属性配置
        const drawer_props$ = computed(() => omit(props, ...sdDrawerOmitKeys) as DrawerProps)

        // 异构显示 withHeader 属性, 默认使用 showHeader 与 dialog 保持一致
        const show_header$ = computed(() => isBoolean(props.showHeader) ? props.showHeader : props.withHeader)

        // 异构 drawer size 属性, 默认使用 width 与 dialog 保持一致
        const width$ = computed(() => (isString(props.width) || isNumber(props.width)) ? props.width : props.size)

        // 是否允许关闭
        async function _canAllowClose(): Promise<boolean> {
            // 提交中状态，不允许关闭
            if (state.submitting) return false

            // 自定义是否允许关闭函数
            if (isFunction(props.beforeClose)) {
                const ok = await props.beforeClose({ $drawerCtx })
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
        async function handleCloseButtonClick() {
            const allow = await _canAllowClose()
            if ( !allow ) return

            state.visible = false
        }

        // 点击取消按钮
        async function handleCancelButtonClick() {
            const allow = await _canAllowClose()
            if ( !allow ) return

            ctx.emit('cancel', { $drawerCtx })
            state.visible = false
        }

        // 点击确认按钮
        function handleConfirmButtonClick() {
            ctx.emit('confirm', { $drawerCtx })
        }

        // ===================================================================================

        function onOpen() {
            globalConfig.event?.onModalShow('drawer', props)
            ctx.emit('open', { $drawerCtx })
        }

        function onOpened() {
            state.is_opened = true
            ctx.emit('opened', { $drawerCtx })
        }

        function onClose() {
            globalConfig.event?.onModalHide('drawer', props)
            ctx.emit('close', { $drawerCtx })
        }

        function onClosed() {
            state.is_opened = false
            ctx.emit('closed')
        }

        function onOpenAutoFocus() {
            ctx.emit('openAutoFocus', { $drawerCtx })
        }

        function onCloseAutoFocus() {
            ctx.emit('closeAutoFocus', { $drawerCtx })
        }

        function onScroll(event: { scrollLeft: number; scrollTop: number }) {
            ctx.emit('scroll', { ...event, $drawerCtx })
        }

        // ===================================================================================
        // 显示抽屉
        function show() { state.visible = true }

        // 关闭抽屉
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
        function setOption(options: Record<string, any>) {
            for (const k in options) {
                if (k in state) set(state, k, options[k])
            }
        }

        // 取得选项值
        function getOption<K extends keyof SdDrawerTypes.State>(key: K): SdDrawerTypes.State[K] {
            return get(state, key)
        }

        // 组件公开方法
        ctx.expose($drawerCtx)

        return {
            slot_scope: { $drawerCtx },
            scroll_ref,
            scroll_content_ref,
            state,
            drawer_props$,
            show_header$,
            width$,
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
    <ElDrawer
        v-bind="drawer_props$"
        v-model="state.visible"
        :before-close="onBeforeClose"
        class="sd-drawer"
        :modal-class="`sd-drawer-modal ${ drawer_props$.modalClass || '' }`"
        :show-close="false"
        :size="width$"
        :with-header="false"
        @open="onOpen"
        @opened="onOpened"
        @close="onClose"
        @closed="onClosed"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
    >
        <!-- 顶部区域 -->
        <div
            v-if="show_header$"
            class="sd-drawer__header"
            :class="{ 'has-close': showClose }"
            :style="headerStyle"
        >
            <slot name="title" v-bind="slot_scope">
                <div class="sd-drawer__header-title" :style="titleStyle">
                    {{ state.title }}
                </div>
            </slot>

            <slot name="header-extra" v-bind="slot_scope" />

            <div v-if="showClose" class="sd-drawer__close" @click="handleCloseButtonClick">
                <ElIcon :size="closeIconSize" :color="closeIconColor">
                    <IconClose />
                </ElIcon>
            </div>
        </div>

        <slot name="header-bottom" v-bind="slot_scope" />
        <slot name="body-top" v-bind="slot_scope" />

        <!-- 内容区域 -->
        <div
            v-if="bodyLockScroll"
            v-loading="state.loading"
            class="sd-drawer__body is-lock"
            :style="[{ backgroundColor: state.background }, bodyStyle || '']"
        >
            <slot v-if="renderOnOpened === true ? state.is_opened : true " v-bind="slot_scope" />
        </div>

        <ElScrollbar
            v-else
            ref="scroll_ref"
            v-bind="scrollbarConfig"
            v-loading="state.loading"
            :style="{ flex: 1, backgroundColor: state.background }"
            @scroll="onScroll"
        >
            <div ref="scroll_content_ref" class="sd-drawer__body" :style="bodyStyle">
                <slot v-if="renderOnOpened === true ? state.is_opened : true" v-bind="slot_scope" />
            </div>
        </ElScrollbar>

        <!-- 内容之后 -->
        <slot name="body-bottom" v-bind="slot_scope" />

        <!-- 底部区域 -->
        <div v-if="showFooter" class="sd-drawer__footer" :style="footerStyle">
            <slot name="footer" v-bind="slot_scope">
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
    </ElDrawer>
</template>
