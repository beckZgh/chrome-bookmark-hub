
export namespace SdDialogTypes {
    // 内部数据
    export interface State {
        visible                : boolean
        title                  : string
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
    export type BeforeClose = (params: { $dialogCtx: SdDialogContext }) => boolean | Promise<boolean>
}

export interface SdDialogContext {
    show          : () => void
    hide          : () => void
    scrollToTop   : () => void
    scrollToBottom: () => void
    resetScroll   : () => void
    setOption     : (params: Partial<SdDialogTypes.State>) => void
    getOption     : <K extends keyof SdDialogTypes.State>(key: K) => SdDialogTypes.State[K]
    confirm       : () => void
    cancel        : () => void
    commit        : (name: string) => void
}
