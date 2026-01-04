
import {
    chooseMedia,
    successMsg,
    warningMsg,
    infoMsg   ,
    errorMsg  ,
    successNotice,
    warningNotice,
    infoNotice   ,
    errorNotice  ,
    showAlert,
    showConfirm,
    showPrompt,
    showLoading,
    hideLoading,
} from '../services'

import {
    downloadJson,
    downloadHtml,
} from './download'

import ContextMenu from '@imengyu/vue3-context-menu'

// 读取文件
export function readFile(file: File): Promise<{ ok: true; data: string } | { ok: false; err: string }> {
    return new Promise((resolve) => {
        const fr = new FileReader()
        fr.readAsText(file, 'utf-8')
        fr.onload = () => {
            resolve({ ok: true, data: fr.result as string })
        }
        fr.onerror = () => {
            resolve({ ok: false, err: '读取文件失败' })
        }
    })
}

const utils = {
    chooseMedia,
    readFile,
    downloadJson,
    downloadHtml,
    successMsg,
    warningMsg,
    infoMsg   ,
    errorMsg  ,
    successNotice,
    warningNotice,
    infoNotice   ,
    errorNotice  ,
    showAlert,
    showConfirm,
    showPrompt,
    sleep,
    showLoading,
    hideLoading,
    showContextMenu: (options: any, slots?: any) => {
        return ContextMenu.showContextMenu({
            ...options,
            zIndex: 3000, // element-plus 弹窗类从 2000 起
        }, slots)
    },
}

function sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

window.$utils = utils

export default utils


