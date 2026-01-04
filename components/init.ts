import type { App } from 'vue'
import { type GlobalConfig , setupGlobalConfig } from './config'

import { SdCheckboxGroup } from './base/checkbox-group'
import { SdDatePicker    } from './base/date-picker'
import { SdDialog        } from './base/dialog'
import { SdDrawer        } from './base/drawer'
import { SdGap           } from './base/gap'
import { SdInput         } from './base/input'
import { SdRadioGroup    } from './base/radio-group'
import { SdSelect        } from './base/select'
import { SdImageUpload   } from './base/image-upload'
import SvgIcon             from './base/SvgIcon.vue'

export * from './services'

const components = [
    SdCheckboxGroup,
    SdGap,
    SdDatePicker,
    SdDialog,
    SdDrawer,
    SdInput,
    SdRadioGroup,
    SdSelect,
    SdImageUpload,
]

export { getModalCount, hasVisibleModal } from './utils/modal'

export default {
    install: (app: App, config?: GlobalConfig) => {
        // 设置安装应用实例及全局配置
        setupGlobalConfig(app, config)

        app.component(SvgIcon.name!, SvgIcon)

        // 注册组件
        components.forEach(c => app.use(c))
    },
}
