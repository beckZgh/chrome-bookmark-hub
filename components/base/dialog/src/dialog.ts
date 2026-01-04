import type { ExtractPublicPropTypes, PropType, CSSProperties } from 'vue'
import type { ScrollbarProps } from 'element-plus'
import type { SdDialogTypes } from './types'

import { dialogProps, dialogEmits } from 'element-plus'

const extraProps = {
    height               : { type: [String, Number] as PropType<string | number>, default: 'auto' }, // 内容高度：设置后内容超出指定高度则滚动显示
    maxHeight            : { type: [String, Number] as PropType<string | number>                  }, // 最大内容高度
    closeIconSize        : { type: Number, default: 18                                            }, // 关闭按钮图标大小
    closeIconColor       : { type: String                                                         }, // 关闭按钮图标颜色
    showFooter           : { type: Boolean, default: true                                         }, // 显示弹窗底部
    headerStyle          : { type: Object as PropType<CSSProperties>                              }, // 顶部区域自定义样式
    titleStyle           : { type: Object as PropType<CSSProperties>                              }, // 标题自定义样式
    bodyStyle            : { type: Object as PropType<CSSProperties>                              }, // 内容区域自定义样式
    footerStyle          : { type: Object as PropType<CSSProperties>                              }, // 底部区域自定义样式
    beforeClose          : { type: Function as PropType<SdDialogTypes.BeforeClose>                }, // 关闭弹窗前钩子
    loading              : { type: Boolean                                                        }, // 内容加载中
    submitting           : { type: Boolean, default: false                                        }, // 提交中
    showCancelButton     : { type: Boolean, default: true                                         }, // 显示取消按钮
    disabledCancelButton : { type: Boolean, default: false                                        }, // 显示取消按钮
    cancelButtonText     : { type: String , default: '取消'                                       }, // 取消按钮文字
    showConfirmButton    : { type: Boolean, default: true                                         }, // 显示确认按钮
    disabledConfirmButton: { type: Boolean, default: false                                        }, // 禁用确认按钮
    confirmButtonText    : { type: String , default: '确认'                                       }, // 确认按钮文字
    scrollbarConfig      : { type: Object as PropType<Partial<ScrollbarProps>>                    }, // 滚动组件属性配置
}

export const sdDialogProps = {
    ...dialogProps,
    // ------------------------------------------------------------------------------------------
    alignCenter      : { ...dialogProps.alignCenter      , default: true  }, // 可否拖拽
    draggable        : { ...dialogProps.draggable        , default: true  }, // 可否拖拽
    appendToBody     : { ...dialogProps.appendToBody     , default: true  }, // 距离顶部的位置
    destroyOnClose   : { ...dialogProps.destroyOnClose   , default: true  }, // 弹窗关闭时，销毁内部元素
    closeOnClickModal: { ...dialogProps.closeOnClickModal, default: false }, // 点击模态框默认不关闭
    // ------------------------------------------------------------------------------------------
    ...extraProps,
}

export const sdDialogEmits = {
    'update:modelValue': dialogEmits['update:modelValue'],
    'open'             : null,
    'opened'           : null,
    'close'            : null,
    'closed'           : null,
    'cancel'           : null,
    'confirm'          : null,
    'commit'           : null,
    'scroll'           : null,
    'openAutoFocus'    : null,
    'closeAutoFocus'   : null,
}

export const sdDialogOmitKeys = [
    'update:modelValue',
    'title',
    // --------------------------
    ...Object.keys(extraProps),
]

export type SdDialogProps = ExtractPublicPropTypes<typeof sdDialogProps>
