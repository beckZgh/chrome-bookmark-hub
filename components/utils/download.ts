// 下载 json 数据
function downloadJson(filename: string, json: Record<string, unknown> | unknown[]): { ok: boolean; err: string } {
    try {
        if (json === null || json === undefined) {
            return { ok: false, err: '无效的JSON数据' }
        }

        const jsonStr = JSON.stringify(json, null, 4) // 格式化JSON数据

        const blob = new Blob([jsonStr], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        a.click()
        URL.revokeObjectURL(url) // 释放URL对象

        return { ok: true, err: '' }
    } catch (error) {
        return { ok: false, err: `下载JSON数据失败：${ error }` }
    }
}

// 下载 html 文件
function downloadHtml(filename: string, htmlContent: string): { ok: boolean; err: string } {
    try {
        // 检查输入内容是否有效
        if (!htmlContent || typeof htmlContent !== 'string') {
            return { ok: false, err: '无效的Html内容' }
        }

        // 创建 Blob 对象，指定 MIME 类型为 text/html
        const blob = new Blob([htmlContent], { type: 'text/html' })

        // 创建下载链接
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename    // 设置下载文件名
        a.style.display = 'none' // 隐藏 <a> 标签

        // 触发点击事件以下载文件
        document.body.appendChild(a) // 将 <a> 标签添加到 DOM 中
        a.click()

        // 清理资源
        document.body.removeChild(a) // 移除 <a> 标签
        URL.revokeObjectURL(url)     // 释放 Blob URL

        return { ok: true, err: '' }
    } catch (error) {
        return  { ok: false, err: `下载HTML文件失败：${ error }` }
    }
}

export {
    downloadJson,
    downloadHtml,
}
