import type { ExtractPublicPropTypes, PropType } from 'vue'

export const sdGapProps = {
    width : { type: [Number, String] as PropType<string | number> },
    height: { type: [Number, String] as PropType<string | number> },
}

export type SdGapProps = ExtractPublicPropTypes<typeof sdGapProps>
