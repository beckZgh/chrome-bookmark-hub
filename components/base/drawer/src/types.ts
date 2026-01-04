
export namespace SdDrawerTypes {
    // 内部数据
    export interface State {
        is_opened              : boolean
        visible                : boolean
        title                  : string
        background             : string | undefined
        submitting             : boolean
        loading                : boolean
        cancel_button_visible  : boolean
        cancel_button_disabled : boolean
        cancal_button_text     : string
        confirm_button_visible : boolean
        confirm_button_disabled: boolean
        confirm_button_text    : string
    }

    // 组件属性
    export type BeforeClose = (params: { $drawerCtx: SdDrawerContext }) => boolean | Promise<boolean>
}

export interface SdDrawerContext {
    show          : () => void
    hide          : () => void
    scrollToTop   : () => void
    scrollToBottom: () => void
    resetScroll   : () => void
    setOption     : (params: Partial<SdDrawerTypes.State>) => void
    getOption     : <K extends keyof SdDrawerTypes.State>(key: K) => SdDrawerTypes.State[K]
    confirm       : () => void
    cancel        : () => void
}

