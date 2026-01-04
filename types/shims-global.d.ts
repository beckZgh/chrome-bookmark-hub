import type utils from '../components/utils/init'

declare global {
    export const $utils: typeof utils

    interface Window {
        $utils: typeof utils
    }
}
