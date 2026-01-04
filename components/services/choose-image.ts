/**
 * 选择图片文件 v24.10.31
 */

interface ChooseImageOptions {
    accept  ?: string   // 可选择的文件类型
    multiple?: boolean  // 是否支持选择多个文件
}

type ChooseImageData<T extends ChooseImageOptions> = T extends ChooseImageOptions
    ? T['multiple'] extends true ? File[] : File
    : File

export async function chooseImage<T extends ChooseImageOptions>(options?: T): Promise<ChooseImageData<T> | null> {
    return new Promise((resolve) => {
        const input_el = document.createElement('input')

        input_el.type = 'file'
        input_el.style.display = 'none'
        input_el.accept   = options?.accept   || 'image/*'
        input_el.multiple = options?.multiple || false

        input_el.addEventListener('change', () => {
            const files = input_el.files
            if (files) {
                const arr = Array.from(files)
                resolve((options?.multiple ? arr : arr[0]) as any)
            }
        }, { once: true })

        input_el.addEventListener('cancel', () => {
            resolve(null)
        }, { once: true })

        input_el.click()
    })
}
