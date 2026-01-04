import type { SdFormRenderTypes } from './types'
import { merge } from 'lodash-es'

const INPUT_PLACEHOLDER  = '请输入{{ label }}'
const SELECT_PLACEHOLDER = '请选择{{ label }}'

// 原始标签标记
export const RAW_HTML_TAGS_SET = new Set(['div', 'span', 'p'])

// 表单生成器：全局组件配置
const widgetConfig: Record<string, SdFormRenderTypes.WidgetConfig> = {
    // ---------------------------------------------------------------------------------------------
    // 操作按钮
    // ---------------------------------------------------------------------------------------------
    'primary-button'     : { component: 'ElButton', defaultProps: { type: 'primary' } },
    'success-button'     : { component: 'ElButton', defaultProps: { type: 'success' } },
    'warning-button'     : { component: 'ElButton', defaultProps: { type: 'warning' } },
    'danger-button'      : { component: 'ElButton', defaultProps: { type: 'danger'  } },
    // ---------------------------------------------------------------------------------------------
    // 用于强调文本
    // ---------------------------------------------------------------------------------------------
    'primary-text'       : { component: 'div' , defaultProps: { style: 'color: var(--primary-color); width: 100%;' } },
    'success-text'       : { component: 'div' , defaultProps: { style: 'color: var(--success-color); width: 100%;' } },
    'warning-text'       : { component: 'div' , defaultProps: { style: 'color: var(--warning-color); width: 100%;' } },
    'danger-text'        : { component: 'div' , defaultProps: { style: 'color: var(--danger-color) ; width: 100%;' } },
    'inline-primary-text': { component: 'span', defaultProps: { style: 'color: var(--primary-color); width: 100%;' } },
    'inline-success-text': { component: 'span', defaultProps: { style: 'color: var(--success-color); width: 100%;' } },
    'inline-warning-text': { component: 'span', defaultProps: { style: 'color: var(--warning-color); width: 100%;' } },
    'inline-danger-text' : { component: 'span', defaultProps: { style: 'color: var(--danger-color) ; width: 100%;' } },
    // ---------------------------------------------------------------------------------------------
    // 用于排版间隙
    // ---------------------------------------------------------------------------------------------
    'gap'                : { component: 'SdGap'                               },
    'gap-w-12'           : { component: 'SdGap', defaultProps: { width: 12  } },
    'gap-w-15'           : { component: 'SdGap', defaultProps: { width: 15  } },
    'gap-w-20'           : { component: 'SdGap', defaultProps: { width: 20  } },
    'gap-h-10'           : { component: 'SdGap', defaultProps: { height: 10 } },
    'gap-h-15'           : { component: 'SdGap', defaultProps: { height: 12 } },
    'gap-h-20'           : { component: 'SdGap', defaultProps: { height: 20 } },
    // ---------------------------------------------------------------------------------------------
    // 容器类
    // ---------------------------------------------------------------------------------------------
    'row'                : { component: 'ElRow'  , defaultProps: { gutter: 15 } },
    'col'                : { component: 'ElCol'  , defaultProps: { span: 24   } },
    'space'              : { component: 'ElSpace', defaultProps: { size: 12   } },
    'card'               : { component: 'ElCard'     },
    'title-bar'          : { component: 'SdTitleBar' },
    'alert'              : { component: 'ElAlert' , defaultProps: { type: 'warning', closable: false } },
    'divider'            : { component: 'ElDivider'  },
    // ---------------------------------------------------------------------------------------------
    // 基础类
    // ---------------------------------------------------------------------------------------------
    'input'              : {
        component         : 'ElInput',
        defaultProps      : { maxlength: 100, clearable: true },
        defaultPlaceholder: INPUT_PLACEHOLDER,
    },
    'password': {
        component         : 'ElInput',
        defaultProps      : { type: 'password', maxlength: 100, clearable: true },
        defaultPlaceholder: INPUT_PLACEHOLDER,
    },
    'textarea': {
        component         : 'ElInput',
        defaultProps      : { type: 'textarea', clearable: true },
        defaultPlaceholder: INPUT_PLACEHOLDER,
    },
    'price'         : { component: 'SdInputPrice'  , defaultPlaceholder: INPUT_PLACEHOLDER  },
    'number'        : { component: 'ElInputNumber' , defaultPlaceholder: INPUT_PLACEHOLDER  },
    'select'        : { component: 'SdSelect'      , defaultPlaceholder: SELECT_PLACEHOLDER },
    'cascader'      : { component: 'ElCascader'    , defaultProps: { filterable: true }, defaultPlaceholder: INPUT_PLACEHOLDER  },
    'autocomplete'  : { component: 'ElAutocomplete', defaultProps: { clearable: true }, defaultPlaceholder: INPUT_PLACEHOLDER  },
    'color'         : { component: 'ElColorPicker'    },
    'slider'        : { component: 'ElSlider'         },
    'rate'          : { component: 'ElRate'           },
    'switch'        : { component: 'ElSwitch'      , defaultProps: { activeValue: 1, inactiveValue: 0 } },
    'switch-bool'   : { component: 'ElSwitch'         },
    'checkbox'      : { component: 'ElCheckbox'       },
    'checkbox-group': { component: 'SdCheckboxGroup'  },
    'radio'         : { component: 'ElRadio'          },
    'radio-group'   : { component: 'SdRadioGroup'     },
    'transfer'      : { component: 'ElTransfer'       },
    // ---------------------------------------------------------------------------------------------
    // 日期时间类
    // ---------------------------------------------------------------------------------------------
    'year'          : { component: 'SdDatePicker', defaultProps: { type: 'year'          } },
    'month'         : { component: 'SdDatePicker', defaultProps: { type: 'month'         } },
    'week'          : { component: 'SdDatePicker', defaultProps: { type: 'week'          } },
    'date'          : { component: 'SdDatePicker', defaultProps: { type: 'date'          } },
    'dates'         : { component: 'SdDatePicker', defaultProps: { type: 'dates'         } },
    'daterange'     : { component: 'SdDatePicker', defaultProps: { type: 'daterange'     } },
    'monthrange'    : { component: 'SdDatePicker', defaultProps: { type: 'monthrange'    } },
    'datetime'      : { component: 'SdDatePicker', defaultProps: { type: 'datetime'      } },
    'datetimerange' : { component: 'SdDatePicker', defaultProps: { type: 'datetimerange' } },
    'time'          : {
        component   : 'ElTimePicker',
        defaultProps: {
            format     : 'HH:mm',
            valueFormat: 'HH:mm',
        },
    },
    'time-picker-range': {
        component   : 'ElTimePicker',
        defaultProps: {
            startPlaceholder: '开始时间',
            endPlaceholder  : '结束时间',
            format          : 'HH:mm',
            valueFormat     : 'HH:mm',
            isRange         : true,
        },
    },
    'time-select': {
        component   : 'ElTimeSelect',
        defaultProps: {
            start : '09:00',
            end   : '18:00',
            step  : '00:30',
            format: 'HH:mm',
        },
        defaultPlaceholder: SELECT_PLACEHOLDER,
    },
    // ---------------------------------------------------------------------------------------------
    // 自定义复杂组件
    // ---------------------------------------------------------------------------------------------
    'image-upload'    : { component: 'SdImageUpload'    },
    'week-time-select': { component: 'SdWeekTimeSelect' },
}

// 表单生成器：错误提示配置
export const validMessages = {
    required  : (label: string) => `${ label }是必填项`,
    whitespace: (label: string) => `${ label }不能为空`,
    type      : (label: string, type: string) => {
        switch (type) {
            case 'string'  : return `${ label }必须是字符`
            case 'method'  : return `${ label }必须是函数`
            case 'array'   : return `${ label }必须是数组`
            case 'object'  : return `${ label }必须是对象`
            case 'number'  : return `${ label }必须是数字`
            case 'date'    : return `${ label }必须是日期`
            case 'boolean' : return `${ label }必须是布尔值`
            case 'interger': return `${ label }必须是整数`
            case 'float'   : return `${ label }必须是浮点数`
            case 'regexp'  : return `${ label }必须是正则表达式`
            case 'email'   : return `${ label }必须是有效邮箱`
            case 'url'     : return `${ label }必须是有效链接`
            case 'hex'     : return `${ label }必须是有效十六进制数`
        }
        return undefined
    },
    string: {
        len  : (label: string, len: number) => `${ label }必须是${ len }个字符`,
        min  : (label: string, min: number) => `${ label }最小${ min }个字符`,
        max  : (label: string, max: number) => `${ label }最多${ max }个字符`,
        range: (label: string, min: number, max: number) => `${ label }不能小于${ min }或者大于${ max }`,
    },
    number: {
        len  : (label: string, len: number) => `${ label }必须等于${ len }`,
        min  : (label: string, min: number) => `${ label }不能小于${ min }`,
        max  : (label: string, max: number) => `${ label }不能大于${ max }`,
        range: (label: string, min: number, max: number) => `${ label }需要在${ min }到${ max }个字符`,
    },
    array: {
        len  : (label: string, len: number) => `${ label }必须是${ len }个元素`,
        min  : (label: string, min: number) => `${ label }不能小于${ min }个元素`,
        max  : (label: string, max: number) => `${ label }不能大于${ max }个元素`,
        range: (label: string, min: number, max: number) => `${ label }长度必须在${ min }和${ max }之间`,
    },
    pattern: (label: string) => `${ label }模式不匹配`,
    enum   : (label: string, enums: Array<string | number | boolean | null | undefined>) => `${ label }必须是${ enums.join('、') }其中之一`,
}

// 设置全局表单生成器组件配置
export function configureFormRenderer(
    config: {
        widgetConfig   ?: Record<string, SdFormRenderTypes.WidgetConfig>
        validMessages  ?: Partial<typeof validMessages>
        allowedHtmlTags?: string[]  // 允许的 HTML 标签声明
    },
) {
    if (config.widgetConfig ) merge(widgetConfig , config.widgetConfig)
    if (config.validMessages) merge(validMessages, config.validMessages)

    if (config.allowedHtmlTags) {
        config.allowedHtmlTags.forEach((name) => {
            RAW_HTML_TAGS_SET.add(name)
        })
    }
}

// 解析全局配置的表单组件
export function resolveFormWidget(name: string) {
    return widgetConfig[name]
}

