<script lang="ts">
import type { RadioGroupProps } from 'element-plus'
import type { OptionItem } from '../../../types'

import { defineComponent, computed, h } from 'vue'
import { ElRadioGroup, ElRadio, ElRadioButton, ElBadge, ElCol, ElRow } from 'element-plus'
import { sdRadioGroupProps, sdRadioGroupEmits, sdRadioGroupOmitKeys } from './radio-group'
import { omit } from 'lodash-es'

export default defineComponent({
    name      : 'SdRadioGroup',
    components: { ElRadioGroup, ElRadio, ElRadioButton, ElBadge },
    props     : sdRadioGroupProps,
    emits     : sdRadioGroupEmits,
    setup(props, { emit }) {
        // 内部绑定值
        const internal_value$ = computed({
            get: () => props.modelValue,
            set: (val) => {
                emit('update:modelValue', val as string)
            },
        })

        // el-radio-group 组件属性配置
        const radio_group_props$ = computed(() => omit(props, ...sdRadioGroupOmitKeys) as RadioGroupProps)

        // 渲染徽标
        const renderBadge = (item: OptionItem) => {
            if (!props.showCount) return null // 未开启徽标模式
            if (!props.button   ) return null // 仅单选按钮支持

            const count_key = props.prop?.count || 'count'
            const value     = item[count_key]
            if (props.showCountZero ? value === undefined : !value) return null

            return h(ElBadge, {
                value,
                type : props.badgeType,
                max  : props.badgeMax,
                style: props.badgeStyle || 'position: absolute; z-index: 1; right: 0; transform: translate(50%, -65%);',
            })
        }

        // 渲染单选框
        const renderRadio = (item: OptionItem) => {
            const label_key = props.prop?.label || 'label'
            const value_key = props.prop?.value || 'value'

            return h((!props.vertical && !props.column && props.button) ? ElRadioButton : ElRadio, {
                label   : item[value_key] ?? item[label_key],
                disabled: item.disabled,
                name    : item.name,
                style   : props.radioStyle,
            }, () => [
                item[label_key],
                renderBadge(item),
            ])
        }

        const render = () => {
            return h(ElRadioGroup, {
                ...radio_group_props$.value,
                'modelValue'         : internal_value$.value,
                'onUpdate:modelValue': (value) => { internal_value$.value = value },
                'onChange'           : onChange,
            }, () => {
                const vnodes = props.options.map((item) => {
                    const radio_vnode = renderRadio(item)
                    if (props.column) { // 栅格布局模式
                        return h(ElCol, { span: props.column, style: 'display: flex;' }, () => radio_vnode)
                    } else if (props.vertical) { // 垂直模式
                        return h('div', { style: props.verticalWrapStyle || 'display: flex; width: 100%;' }, radio_vnode)
                    } else {
                        return radio_vnode
                    }
                })

                return props.column ? h(ElRow, { gutter: props.gutter }, () => vnodes) : vnodes
            })
        }

        function onChange(event: any) {
            emit('change', event)
        }

        return render
    },
})
</script>
