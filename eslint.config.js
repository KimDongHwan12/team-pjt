import pluginVue from 'eslint-plugin-vue'

export default [
    {
        ignores: [
            'dist/**',
            'node_modules/**',
            'coverage/**',
            'public/data/**',
        ],
    },

    ...pluginVue.configs['flat/essential'],

    {
        files: [
            '**/*.js',
            '**/*.vue',
        ],

        rules: {
            'vue/multi-word-component-names': 'off',
        },
    },
]