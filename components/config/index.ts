import type { App } from 'vue'
import { getDatePickerOptions } from './date-picker-config'
import { plusModalCount, minusModalCount } from '../utils/modal'
import { merge } from 'lodash-es'

export const globalConfig: GlobalConfig & { app: App | null } = {
    // 当前安装应用实例保存
    app: null as null | App,

    // 组件默认属性配置
    components: {
        // 日期选择器配置
        datePicker: {
            year         : getDatePickerOptions('year'),
            month        : getDatePickerOptions('month'),
            monthrange   : getDatePickerOptions('monthrange'),
            week         : getDatePickerOptions('week'),
            date         : getDatePickerOptions('date'),
            daterange    : getDatePickerOptions('daterange'),
            dates        : getDatePickerOptions('dates'),
            datetime     : getDatePickerOptions('datetime'),
            datetimerange: getDatePickerOptions('datetimerange'),
        },
    },

    // 处理相关事件
    event: {
        onModalShow(_type: ModalType, _props?: Record<string, any>) { plusModalCount()  },
        onModalHide(_type: ModalType, _props?: Record<string, any>) { minusModalCount() },
    },

}

type ModalType = 'message-box' | 'dialog' | 'drawer'
export interface GlobalConfig {
    // 组件默认属性配置
    components?: {
        datePicker?: Record<string, any>
    }

    // vxe-table 插件配置
    vxeTable?: {
        cachePrefix?: string | (() => string)
    }

    // 事件相关配置
    event?: {
        onModalShow: (type: ModalType, opts: Record<string, any>) => void
        onModalHide: (type: ModalType, opts: Record<string, any>) => void
    }

    // RequireJS 异步加载
    requireJs?: {
        // 解析别名（用于域名替换，不易开放暴露）
        resolveAlias?: Record<string, string>
        $define      : (name: string, deps: string[], cb: Function) => any
        // 异步加载配置
        $config      : (params: RequireJsConfigParmas) => void
        // 异步加载函数
        $require     : (names: string[], cb: Function) => void
    }
}

export type RequireJsConfigParmas = {
    map  ?: Record<string, Record<string, string>>
    paths?: Record<string, string | string[]>
    shim ?: Record<string, {
        deps   ?: string[]
        exports?: string
        init   ?: Function
    }>
}

export function setupGlobalConfig(app: App, custom_config?: GlobalConfig) {
    // 保存当前安装应用实例
    if (app) globalConfig.app = app

    // 合并全局默认配置
    if (custom_config) merge(globalConfig, custom_config)
}
