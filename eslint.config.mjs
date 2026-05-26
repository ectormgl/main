import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const nextConfig = require('eslint-config-next')

const eslintConfig = [
    { ignores: ['.yarn/**', 'node_modules/**', '.next/**'] },
    ...nextConfig,
    {
        files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
        rules: {
            'react/react-in-jsx-scope': 'off',
            'indent': ['error', 4],
            'linebreak-style': ['error', 'unix'],
            'react-hooks/set-state-in-effect': 'off',
        },
    },
]

export default eslintConfig
