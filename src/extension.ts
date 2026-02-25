// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import * as crypto from 'crypto';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "md-translator" is now active!');

	// The command has been defined in the package.json file
	// Now provide the implementation of the command with registerCommand
	// The commandId parameter must match the command field in package.json
	// const disposable = vscode.commands.registerCommand('md-translator.helloWorld', () => {
		// The code you place here will be executed every time your command is executed
		// Display a message box to the user
	// 	vscode.window.showInformationMessage('Hello World from md-translator!');
	// });

	// context.subscriptions.push(disposable);
	const disposable = vscode.commands.registerCommand('mdTranslator.translate', async () => {
		// 读取用户自己填写的 Key
		const config = vscode.workspace.getConfiguration('mdTranslator');
		const appId = config.get<string>('baiduAppId', '');
		const secretKey = config.get<string>('baiduSecretKey', '');

		if (!appId || !secretKey) {
		// 引导用户去设置
		const action = await vscode.window.showErrorMessage(
			'请先配置百度翻译 API Key！',
			'去设置'
		);
		if (action === '去设置') {
			vscode.commands.executeCommand('workbench.action.openSettings', 'mdTranslator');
		}
		return;
		}
		const editor = vscode.window.activeTextEditor;
		if (!editor) return;
		const text = editor.document.getText(editor.selection);
		if (!text.trim()) {
		vscode.window.showWarningMessage('请先选中要翻译的文字！');
		return;
		}

		// 显示加载状态
		await vscode.window.withProgress(
			{ location: vscode.ProgressLocation.Notification, title: '翻译中...' },
			async () => {
				try {
				const result = await baiduTranslate(text, appId, secretKey);
				vscode.window.showInformationMessage(`📖 ${result}`);
				} catch (e: any) {
				vscode.window.showErrorMessage(`翻译失败：${e.message}`);
				}
			}
		);
  	});
  context.subscriptions.push(disposable);
}

async function baiduTranslate(text: string, appId: string, secretKey: string): Promise<string> {
  const salt = Date.now().toString();
  const sign = crypto
    .createHash('md5')
    .update(appId + text + salt + secretKey)
    .digest('hex');

  const params = new URLSearchParams({
    q: text,
    from: 'en',
    to: 'zh',
    appid: appId,
    salt,
    sign,
  });

  const res = await fetch(`https://fanyi-api.baidu.com/api/trans/vip/translate?${params}`);
  const data = await res.json() as any;

  if (data.error_code) {
    throw new Error(`百度API错误 ${data.error_code}: ${data.error_msg}`);
  }

  return data.trans_result.map((r: any) => r.dst).join('\n');
}

// This method is called when your extension is deactivated
export function deactivate() {}
