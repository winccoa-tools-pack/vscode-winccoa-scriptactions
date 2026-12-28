import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { buildExecutionCommand, executeScript } from '../../extension';
import { ExtensionOutputChannel } from '../../extensionOutput';

suite('Script execution', () => {
    let root: string;
    let previousPathSource: string | undefined;
    let previousInstallPath: string | undefined;
    let previousProjectName: string | undefined;

    suiteSetup(async function () {
        this.timeout(60000);
        const nodeExecutable = process.env.npm_node_execpath;
        assert.ok(nodeExecutable, 'npm must provide its Node executable for the fake controller');
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'scriptactions-unit-'));
        const bin = path.join(root, 'bin');
        fs.mkdirSync(bin);
        const executable = process.platform === 'win32' ? 'WCCOActrl.exe' : 'WCCOActrl';
        fs.copyFileSync(nodeExecutable, path.join(bin, executable));

        const config = vscode.workspace.getConfiguration('winccoa.scriptActions');
        previousPathSource = config.inspect<string>('pathSource')?.globalValue;
        previousInstallPath = config.inspect<string>('installPath')?.globalValue;
        previousProjectName = config.inspect<string>('projectName')?.globalValue;
        await config.update('pathSource', 'static', vscode.ConfigurationTarget.Global);
        await config.update('installPath', root, vscode.ConfigurationTarget.Global);
        await config.update('projectName', 'TestProject', vscode.ConfigurationTarget.Global);
    });

    suiteTeardown(async () => {
        const config = vscode.workspace.getConfiguration('winccoa.scriptActions');
        await config.update('pathSource', previousPathSource, vscode.ConfigurationTarget.Global);
        await config.update('installPath', previousInstallPath, vscode.ConfigurationTarget.Global);
        await config.update('projectName', previousProjectName, vscode.ConfigurationTarget.Global);
        if (root) {
            fs.rmSync(root, { recursive: true, force: true });
        }
    });

    test('builds a quoted command with project, arguments and no-event flag', () => {
        const installPath = path.join(root, 'installation with spaces');
        const scriptPath = path.join(root, 'script with spaces.ctl');
        const command = buildExecutionCommand(
            scriptPath,
            { installPath, projectName: 'TestProject' },
            '  one two  ',
            false,
        );
        const executable = process.platform === 'win32' ? 'WCCOActrl.exe' : 'WCCOActrl';
        const expectedScript =
            process.platform === 'win32' ? scriptPath.replace(/\\/g, '/') : scriptPath;
        assert.strictEqual(
            command,
            `"${path.join(
                installPath,
                'bin',
                executable,
            )}" "${expectedScript}" -proj TestProject -n one two`,
        );
    });

    test('executes a script and forwards arguments without the no-event flag', async () => {
        const marker = path.join(root, 'arguments.json');
        const script = path.join(root, 'script with spaces.ctl');
        fs.writeFileSync(
            script,
            `require('node:fs').writeFileSync(${JSON.stringify(
                marker,
            )}, JSON.stringify(process.argv.slice(2)));`,
        );
        await executeScript(vscode.Uri.file(script), 'one two', true);
        assert.deepStrictEqual(JSON.parse(fs.readFileSync(marker, 'utf8')), [
            '-proj',
            'TestProject',
            'one',
            'two',
        ]);
    });

    test('reports invalid and missing script files', async () => {
        const errors: string[] = [];
        const original = ExtensionOutputChannel.error;
        ExtensionOutputChannel.error = (_source, message) => errors.push(message);
        try {
            await executeScript(vscode.Uri.file(path.join(root, 'invalid.txt')));
            await executeScript(vscode.Uri.file(path.join(root, 'missing.ctl')));
        } finally {
            ExtensionOutputChannel.error = original;
        }
        assert.ok(errors.some((message) => message.includes('Invalid file type')));
        assert.ok(errors.some((message) => message.includes('File not found')));
    });

    test('reports a controller execution failure', async () => {
        const script = path.join(root, 'failure.ctl');
        fs.writeFileSync(script, 'process.exit(3);');
        const errors: string[] = [];
        const original = ExtensionOutputChannel.error;
        ExtensionOutputChannel.error = (_source, message) => errors.push(message);
        try {
            await executeScript(vscode.Uri.file(script), undefined, true);
        } finally {
            ExtensionOutputChannel.error = original;
        }
        assert.ok(errors.some((message) => message.includes('Execution failed')));
    });
});
