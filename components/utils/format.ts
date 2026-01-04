import dayjs from 'dayjs'
import RelativeTime from 'dayjs/plugin/relativeTime'
dayjs.extend(RelativeTime)

// 格式化日期
export function formatDate(val: dayjs.ConfigType, format = 'YYYY-MM-DD'): string | undefined {
    const  d = dayjs(val)
    return d.isValid() ? d.format(format) : undefined
}

// 格式化日期时间
export function formatDatetime(val: dayjs.ConfigType, format = 'YYYY-MM-DD HH:mm:ss'): string | undefined {
    return formatDate(val, format)
}

// 格式化相对时间
export function formatRelativeTime(val: dayjs.ConfigType): string | undefined {
    const  d = dayjs(val)
    return d.isValid() ? dayjs().from(d) : undefined
}

// 格式化文件大小单位
export function formatFileSize(size: number) {
    if (!size) return ''

    let to_size = ''
    let to_unit = ''

    const num = 1024.00 // byte
    if (size < num     ) {
        to_size = size.toFixed(2)
        to_unit = 'B'
    } else if (size < num ** 2) {
        to_size = (size / num).toFixed(2)
        to_unit = 'KB'
    } else if (size < num ** 3) {
        to_size = (size / num ** 2).toFixed(2)
        to_unit = 'MB'
    } else if (size < num ** 4) {
        to_size = (size / num ** 3).toFixed(2)
        to_unit = 'G'
    } else {
        to_size = (size / num ** 4).toFixed(2)
        to_unit = 'T'
    }

    return `${ to_size.endsWith('00') ? to_size.slice(0, -3) : to_size }${ to_unit }`
}

// 格式化金额
export function formatPrice(
    value: number,
    options?: {
        showSymbol ?: boolean // 金额符号
        spaceNumber?: number  // 千分位
        separator?  : string  // 分位符
        digits?     : number  // 小数位
    },
) {
    // 格式化参数
    const opts = Object.assign({ spaceNumber: 3, separator: ',', digits: 2 }, options)

    // 负数转为正数进行格式化
    const is_negtive = value < 0
    value = is_negtive ? Math.abs(value) : value

    // 整数，小数
    const [int_str, float_str] = String(value.toFixed(opts.digits)).split('.')
    const res = int_str?.replace(new RegExp(`(?=(?!(\\b))(.{${ opts.spaceNumber }})+$)`, 'g'), (opts.separator)) + (float_str ? (`.${ float_str }`) : '')

    return `${ opts?.showSymbol !== false ? '￥' : '' }${ is_negtive ? `-${ res }` : res }`
}

/** 格式化数字: 默认四舍五入，无小数点 */
export function formatNumber(
    value: number,
    options?: {
        spaceNumber?: number // 千分位
        separator?  : string // 分位符
        digits?     : number // 小数位
    },
) {
    const opts = Object.assign({ spaceNumber: 3, separator: ',', digits: 0 }, options)

    // 负数转为正数进行格式化
    const is_negtive = value < 0
    value = is_negtive ? Math.abs(value) : value

    // 整数，小数
    const [int_str, float_str] = String(value.toFixed(opts.digits)).split('.')
    const res = int_str?.replace(new RegExp(`(?=(?!(\\b))(.{${ opts.spaceNumber }})+$)`, 'g'), (opts.separator)) + (float_str ? (`.${ float_str }`) : '')

    return is_negtive ? `-${ res }` : res
}

/** 格式化银行卡 */
export function formatBankcard(
    value: number,
    options?: {
        spaceNumber?: number // 千分位
        separator?  : string // 分位符
    },
) {
    const opts = Object.assign({ spaceNumber: 4, separator: ' ' }, options)
    return `${ String(value).replace(new RegExp(`(?=(?!(\\b))(.{${ opts.spaceNumber }})+$)`, 'g'), (opts.separator))  }`
}
