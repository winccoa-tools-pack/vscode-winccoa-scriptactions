import { defineConfig } from '@vscode/test-cli';

export default defineConfig({
    coverage: {
        exclude: ['**/test/**', '**\\test\\**'],
    },
    tests: [
        {
            label: 'unitTests',
            files: 'dist/test/suite/**/*.test.js',
            version: 'stable',
            skipExtensionDependencies: true,
            mocha: {
                ui: 'tdd',
                timeout: 30000,
            },
        },
    ],
});
