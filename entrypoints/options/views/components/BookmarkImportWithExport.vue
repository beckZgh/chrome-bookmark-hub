<script lang="ts" setup>
import { ArrowDown as IconArrowDown } from '@element-plus/icons-vue'
import { useAppStore } from '../../stores'
const appStore = useAppStore()

// 处理下拉菜单指令
// - improt-html 导入HTML文件
// - export-html 导出HTML文件
// - export-json 导出JSON文件
async function handleDropdownMenuCommand(command: string) {
    if (!command) return

    // 导入指令
    if (command.startsWith('import-')) {
        const fileType = command.split('-')[1]
        if ( !fileType ) return

        appStore.importData(fileType)
        return
    }

    // 导出指令
    if (command.startsWith('export-')) {
        const fileType = command.split('-')[1]
        if ( !fileType ) return

        appStore.exportData(fileType)
    }
}
</script>

<template>
    <ElDropdown @command="handleDropdownMenuCommand">
        <ElButton>
            <span style="margin-right: 4px;">导入 & 导出</span>
            <ElIcon>
                <IconArrowDown />
            </ElIcon>
        </ElButton>
        <template #dropdown>
            <ElDropdownMenu>
                <ElDropdownItem command="import-html">
                    导入HTML文件
                </ElDropdownItem>
                <ElDropdownItem command="import-json">
                    导入JSON文件
                </ElDropdownItem>
                <ElDropdownItem command="export-html" divided>
                    导出HTML文件
                </ElDropdownItem>
                <ElDropdownItem command="export-json">
                    导出JSON文件
                </ElDropdownItem>
            </ElDropdownMenu>
        </template>
    </ElDropdown>
</template>
