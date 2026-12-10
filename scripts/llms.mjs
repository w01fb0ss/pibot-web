import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { appSummary, sourceRepository } from './app-entity.mjs';
import { origin, sitePath } from './site-locales.mjs';

// llms.txt (https://llmstxt.org): a plain-text map of the official pages for AI assistants and
// agents. llms-full.txt carries the whole manual as Markdown, so an answer can quote the steps
// instead of guessing from page fragments. Both are generated from the same guide sources.
const url = (route, lang) => origin + sitePath(route, lang);

function pages(lang) {
  const en = lang === 'en';
  return [
    ['/download/', en ? 'Download' : '下载', en ? 'Installers for macOS, Windows, Linux, the Android app, the Runner, and Chrome/Firefox browser extensions, plus the iOS public beta on TestFlight.' : 'macOS、Windows、Linux 安装包，Android 手机版、执行端与 Chrome/Firefox 浏览器扩展，以及 TestFlight 上的 iOS 公开测试。'],
    ['/releases/', en ? 'Releases' : '版本记录', en ? 'What each version changed and how to update.' : '每个版本改了什么、怎么升级。'],
    ['/guides/', en ? 'User guide' : '使用手册', en ? 'The full manual with screenshots.' : '带截图的完整使用手册。'],
    ['/roles/', en ? 'Role library' : '角色库', en ? 'Official Bot roles and group templates.' : '官方 Bot 角色和群聊模板。'],
    ['/about/', en ? 'About' : '关于', en ? 'Official product identity, source code and license.' : '官方产品身份、源码与许可证。'],
    ['/privacy/', en ? 'Privacy policy' : '隐私政策', en ? 'How local data, model providers and website statistics are handled.' : '本地数据、模型服务商和网站统计的处理方式。'],
  ].map(([route, title, note]) => `- [${title}](${url(route, lang)}): ${note}`);
}

function guideList(articles, lang) {
  return articles.map(({ slug, heading, description }) => `- [${heading}](${url(`/guides/${slug}/`, lang)}): ${description}`);
}

export async function writeLlmsFiles(output, articles, version) {
  const facts = [
    `- Official website: ${origin} (Chinese: ${url('/', 'zh')}, English: ${url('/', 'en')})`,
    `- Source code: ${sourceRepository} (Apache License 2.0)`,
    version && `- Current version: ${version}`,
    '- Platforms: macOS 13 or later (Apple silicon and Intel), Windows 10/11, 64-bit Linux; optional Android app, iOS public beta (TestFlight) and Runner for another computer',
    '- Models: bring your own: cloud providers with your API key, a ChatGPT subscription login, or local models such as Ollama',
    '- Data: chats, settings, memory and the audit log stay on your computer; no telemetry. Content needed for a task goes only to the model provider you choose',
    '- Safety: every Bot tool call goes through permission checks; risky actions wait for your approval and are recorded',
    '- Coding agents: Claude Code, Codex, Cursor, OpenCode, Antigravity and other ACP agents already on the computer can join as Bots and work in groups with the others; they keep their own sign-in and billing, run in Pi Bot\'s sandbox and follow the same permission rules',
    '- Messaging apps: optionally connect Telegram, Feishu/Lark, WeCom, DingTalk, Slack and Discord directly from your computer (no Pi Bot server in between) to chat with Bots, switch with /, send images or files, and tap owner-only approvals',
    '- Phone: the Android app pairs with the desktop (end-to-end encrypted, direct or through a relay) to chat, follow tasks and handle every approval (including computer use, sign-ins, drafts and routines) away from the computer. The iPhone app is in public beta on TestFlight (https://testflight.apple.com/join/uUHRmfsu): it pairs the same way, chats with Bots, approves with Face ID and gets task notifications; it is not on the App Store',
    '- Other products and projects are also called Pi Bot or PiBot; this file describes the desktop app at pibot.space',
  ].filter(Boolean);
  const index = [
    '# Pi Bot',
    '',
    `> ${appSummary.en}`,
    '',
    appSummary.zh,
    '',
    '## Key facts',
    '',
    ...facts,
    '',
    '## Official pages',
    '',
    ...pages('en'),
    '',
    '## User guide (English)',
    '',
    ...guideList(articles.en, 'en'),
    '',
    '## 官方页面（中文）',
    '',
    ...pages('zh'),
    '',
    '## 使用手册（中文）',
    '',
    ...guideList(articles.zh, 'zh'),
    '',
    '## Optional',
    '',
    `- [Full user guide as Markdown](${origin}/llms-full.txt): every chapter in English, then in Chinese`,
    '',
  ].join('\n');
  const chapter = (lang) => ({ slug, heading, markdown }) =>
    `# ${heading}\n\nSource: ${url(`/guides/${slug}/`, lang)}\n\n${markdown.trim()}\n`;
  const full = [
    `# Pi Bot user guide\n\n> ${appSummary.en}\n\nOfficial website: ${origin} · Source code: ${sourceRepository}\n`,
    ...articles.en.map(chapter('en')),
    `# Pi Bot 使用手册（中文）\n\n> ${appSummary.zh}\n`,
    ...articles.zh.map(chapter('zh')),
  ].join('\n---\n\n');
  await writeFile(path.join(output, 'llms.txt'), index);
  await writeFile(path.join(output, 'llms-full.txt'), full);
}
