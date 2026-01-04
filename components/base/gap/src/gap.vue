<script lang="ts">
import { defineComponent, h } from 'vue'
import { sdGapProps         } from './gap'
import { isUndefined, isString, isNumber } from 'lodash-es'

export default defineComponent({
    name : 'SdGap',
    props: sdGapProps,
    setup: (props) => {

        const getUnit = (value?: string | number) => {

            if (isString(value)) return value
            if (isNumber(value)) return `${ value }px`

            return value
        }

        return () => {
            const { width, height } = props

            const style: any = {
                width   : getUnit(width),
                minWidth: getUnit(width),
                height  : getUnit(height),
            }

            if (!isUndefined(width)) {
                style.display = 'inline-block'
                return h('div', { style })
            } else if (!isUndefined(height)) {
                return h('div', { style })
            }
        }
    },
})
</script>
