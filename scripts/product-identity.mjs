import { readFileSync } from 'node:fs';

import { appEntity, sourceRepository } from './app-entity.mjs';

export function productIdentity(config, lang, escape) {
  if (!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(config.version)) throw new Error('Invalid public release version');
  const version = escape(config.version);
  const en = lang === 'en';
  const prefix = en ? '/en' : '/cn';
  const link = (route, label) => `<a href="${prefix}${route}">${label}</a>`;
  const section = (title, body) => `<section class="reading-section"><h2>${title}</h2>${body}</section>`;
  const about = {
    route: '/about/',
    title: en ? 'About Pi Bot | Official product identity and links' : '关于 Pi Bot｜产品介绍与官方入口',
    heading: en ? 'About Pi Bot' : '关于 Pi Bot',
    description: en
      ? 'Pi Bot is an open-source multi-agent desktop app for macOS, Windows, and Linux. Find its GitHub source, official downloads, and user guides.'
      : 'Pi Bot 是在自己电脑上运行的开源多 Bot 协作桌面应用，支持 macOS、Windows 和 Linux。这里提供 GitHub 源码、官方下载和使用指南。',
    body: en ? [
      section('Which Pi Bot is this?', '<p>This site describes Pi Bot, the desktop app at <strong>pibot.space</strong>. You create named Bots, give them work in private or group chats, and review permissions, task progress, file changes, and activity logs.</p><p>The desktop app works on its own after you configure a model. An Android phone or iPhone and a Runner on another computer are optional connections.</p>'),
      section('Official product links', `<ul><li>${link('/', 'Official website')}</li><li>${link('/download/', 'Download installers')}</li><li>${link('/guides/', 'User manual with screenshots')}</li><li>${link('/releases/', 'Public releases')}</li><li>${link('/guides/updates-and-data/', 'Updates, data, and issue reports')}</li></ul><p>Products and projects may share the name Pi Bot or PiBot. Use the domain, download links, and app screenshots above to identify this product.</p>`),
      section('Public release and source links', `<p>The current public release is <strong>v${version}</strong>. The download page lists the available desktop, Android, and Runner installers and the iOS public beta on TestFlight.</p><p>Pi Bot is open source under the <a href="${sourceRepository}/blob/main/LICENSE">Apache 2.0 license</a>. View the <a href="${sourceRepository}">official Pi Bot source code on GitHub</a>.</p>`),
      section('Where the work and data live', `<p>Chat history, settings, memory, and activity records are stored on your computer. Online model providers receive the content needed for your selected model; using a local model and connecting external services have different data boundaries.</p><p>${link('/guides/privacy-and-security/', 'Read the data flow and security guide')} and ${link('/guides/approvals-and-permissions/', 'learn how permissions and approvals work')}.</p>`),
    ].join('') : [
      section('这是哪个 Pi Bot？', '<p>本站介绍的是官方域名为 <strong>pibot.space</strong> 的 Pi Bot 桌面应用。你可以创建有名字的 Bot，在私聊或群聊中派活，并查看权限、任务进度、文件改动和操作记录。</p><p>桌面应用配置模型后即可独立使用。Android 手机或 iPhone，以及另一台电脑上的执行端，都是按需连接的设备。</p>'),
      section('官方产品入口', `<ul><li>${link('/', '官方网站')}</li><li>${link('/download/', '下载安装包')}</li><li>${link('/guides/', '带截图的使用手册')}</li><li>${link('/releases/', '公开版本与发布说明')}</li><li>${link('/guides/updates-and-data/', '更新、数据与问题反馈')}</li></ul><p>网络上可能存在同样叫 Pi Bot 或 PiBot 的产品、项目。请结合这里列出的域名、下载链接和应用界面辨认本站产品。</p>`),
      section('公开版本与源码入口', `<p>当前公开版本为 <strong>v${version}</strong>。下载页列出桌面版、Android 手机版和执行端的安装包，以及 TestFlight 上的 iOS 公开测试。</p><p>Pi Bot 采用 <a href="${sourceRepository}/blob/main/LICENSE">Apache 2.0 许可证</a>开源。你可以在 GitHub 查看 <a href="${sourceRepository}">Pi Bot 官方源码</a>。</p>`),
      section('任务和数据在哪里运行？', `<p>聊天记录、设置、记忆和操作记录保存在你的电脑上。使用在线模型时，完成任务所需的内容会发给你选定的模型服务商；使用本地模型、连接外部应用时的数据边界各不相同。</p><p>${link('/guides/privacy-and-security/', '查看数据流转与隐私说明')}，以及${link('/guides/approvals-and-permissions/', '了解权限与审批如何工作')}。</p>`),
    ].join(''),
    schema: appEntity(lang),
  };
  const releases = releaseHistoryPage(config, lang, escape, link);
  return [about, releases];
}

const history = JSON.parse(readFileSync(new URL('../public/release-history.json', import.meta.url), 'utf8')).releases;

export function publicReleaseHistory(config) {
  // History is newest-first. A prepared release stays out of the site until it is current.
  const current = history.findIndex(release => release.version === config.version);
  const hasReleaseDate = release => /^\d{4}-\d{2}-\d{2}$/.test(release.date);
  if (current < 0 || !hasReleaseDate(history[current])) {
    throw new Error('The current public release needs a dated history entry');
  }
  return history.slice(current).filter(release =>
    /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(release.version) && hasReleaseDate(release));
}


/** /releases/: unified left-rail timeline with a sticky version index. */
function releaseHistoryPage(config, lang, escape, link) {
  const en = lang === 'en';
  const t = en ? {
    title: 'Pi Bot releases | Changelog and update notes',
    heading: 'Pi Bot releases',
    description: 'Browse every Pi Bot release in chronological order, with highlights, fixes, and upgrade notes.',
    kinds: { fix: 'Fix', feature: 'Feature', beta: 'Beta', first: 'First release' },
    parts: { desktop: 'Desktop', android: 'Android', runner: 'Runner' },
    downloadBtn: (v) => `Download v${v}`,
    installed: 'Already installed: <b>Menu › Check for updates</b>',
    manualInstall: 'Install or upgrade from the download page.',
    allVersions: 'All versions',
    tocTip: 'Desktop updates run in one click via Menu › Check for updates and keep all local chats, Bots, memories, and settings.',
    updatedScope: (xs) => `Updated: ${xs}`,
    moreItems: (n) => `Show ${n} more improvements & fixes`,
    itemCount: (n) => `${n} items`,
    collapse: 'Collapse',
    footnote: 'This timeline is updated with every public release.',
  } : {
    title: 'Pi Bot 版本记录｜更新内容与升级说明',
    heading: '版本记录',
    description: '按时间线浏览 Pi Bot 每个版本的新功能、修复与升级说明。',
    kinds: { fix: '修复版', feature: '功能版', beta: '测试版', first: '首发版' },
    parts: { desktop: '桌面版', android: 'Android', runner: '执行端' },
    downloadBtn: (v) => `下载 v${v}`,
    installed: '已安装：<b>菜单 › 检查更新</b>',
    manualInstall: '从下载页获取对应平台安装包。',
    allVersions: '所有版本',
    tocTip: '桌面版可在「菜单 › 检查更新」一步升级，保留全部聊天、Bot、记忆与设置。',
    updatedScope: (xs) => `本次更新：${xs}`,
    moreItems: (n) => `展开其余 ${n} 项改进与修复`,
    itemCount: (n) => `${n} 项`,
    collapse: '收起',
    footnote: '版本记录会随每次公开发布更新。',
  };

  const list = publicReleaseHistory(config);
  const current = list[0];
  const notesLanguage = en ? 'en' : 'zh';
  const badge = (r) => `<span class="rh-badge rh-${escape(r.kind === 'beta' ? 'feature' : r.kind)}">${escape(t.kinds[r.kind] ?? r.kind)}</span>`;
  const partNames = (keys) => keys.map((k) => t.parts[k]).filter(Boolean).join(' · ');

  const splitLead = (text) => {
    const sep = en ? ': ' : '：';
    const idx = text.indexOf(sep);
    if (idx > 0 && idx < (en ? 38 : 22)) {
      return `<strong>${escape(text.slice(0, idx))}</strong>${escape(sep)}${escape(text.slice(idx + sep.length))}`;
    }
    return escape(text);
  };

  const extractTopics = (r) => {
    if (r.notes.sections) return r.notes.sections.slice(0, 4).map((s) => s.title[notesLanguage]).filter(Boolean);
    const sep = en ? ':' : '：';
    const topics = [];
    for (const line of r.notes[notesLanguage] ?? []) {
      if ((!en && (line.startsWith('升级说明：') || line.startsWith('感谢：'))) ||
          (en && (line.startsWith('Upgrading:') || line.startsWith('Thanks to')))) continue;
      const idx = line.indexOf(sep);
      if (idx > 0 && idx < (en ? 28 : 14)) {
        const label = line.slice(0, idx).trim();
        if (label && !topics.includes(label)) topics.push(label);
      }
      if (topics.length >= 4) break;
    }
    return topics;
  };

  const renderNotes = (r) => {
    if (r.notes.sections) {
      const intro = r.notes.introduction?.[notesLanguage]
        ? `<p class="rh-intro">${escape(r.notes.introduction[notesLanguage])}</p>` : '';
      const sections = r.notes.sections.map((s) => {
        const lines = s.items.map((item) => {
          const body = splitLead(item[notesLanguage]);
          if (!item.pullRequest) return body;
          const { number, author } = item.pullRequest;
          return `${body} <a href="${sourceRepository}/pull/${escape(String(number))}">#${escape(String(number))} · @${escape(author)}</a>`;
        });
        return `<div class="rh-group"><h3>${escape(s.title[notesLanguage])}</h3><ul class="rh-list">${lines.map((l) => `<li>${l}</li>`).join('')}</ul></div>`;
      }).join('');
      return `${intro}${sections}`;
    }

    const raw = r.notes[notesLanguage] ?? [];
    let upgradeNote = null;
    let thanksNote = null;
    const mainItems = [];
    for (const line of raw) {
      if ((!en && line.startsWith('升级说明：')) || (en && line.startsWith('Upgrading:'))) upgradeNote = line;
      else if ((!en && line.startsWith('感谢：')) || (en && line.startsWith('Thanks to'))) thanksNote = line;
      else mainItems.push(line);
    }

    const parts = [];
    if (upgradeNote) parts.push(`<div class="rh-callout">${splitLead(upgradeNote)}</div>`);
    const split = mainItems.length >= 12;
    const topItems = split ? mainItems.slice(0, 6) : mainItems;
    const restItems = split ? mainItems.slice(6) : [];
    parts.push(`<ul class="rh-list">${topItems.map((l) => `<li>${splitLead(l)}</li>`).join('')}</ul>`);
    if (restItems.length) {
      parts.push(`<details class="rh-more"><summary>${escape(t.moreItems(restItems.length))}</summary><ul class="rh-list">${restItems.map((l) => `<li>${splitLead(l)}</li>`).join('')}</ul></details>`);
    }
    if (thanksNote) parts.push(`<p class="rh-thanks">${splitLead(thanksNote)}</p>`);
    return parts.join('');
  };

  const countItems = (r) => r.notes.sections
    ? r.notes.sections.reduce((acc, s) => acc + s.items.length, 0)
    : (r.notes[notesLanguage]?.length ?? 0);

  const nodes = list.map((r, index) => {
    const ver = escape(r.version);
    const scopeText = escape(partNames(r.updated));
    if (index === 0) {
      return `<li class="rh-node is-latest" id="v${ver}">
        <span class="rh-dot" aria-hidden="true"></span>
        <div class="rh-head"><h2>v${ver}</h2>${badge(r)}<time datetime="${escape(r.date)}">${escape(r.date)}</time><span class="rh-scope">${scopeText}</span></div>
        <div class="rh-body">${renderNotes(r)}</div>
      </li>`;
    }
    const topics = extractTopics(r);
    const fallbackLine = r.notes.sections
      ? (r.notes.introduction?.[notesLanguage] ?? '')
      : (r.notes[notesLanguage]?.[0] ?? '');
    const excerpt = topics.length
      ? topics.join(' · ')
      : (fallbackLine.length > (en ? 92 : 52) ? `${fallbackLine.slice(0, en ? 92 : 52)}…` : fallbackLine);
    return `<li class="rh-node" id="v${ver}">
      <span class="rh-dot" aria-hidden="true"></span>
      <details class="rh-fold">
        <summary>
          <div class="rh-head">
            <h2>v${ver}</h2>${badge(r)}<time datetime="${escape(r.date)}">${escape(r.date)}</time>
            <span class="rh-count"><span class="rh-count-open">${escape(t.itemCount(countItems(r)))}</span><span class="rh-count-close">${escape(t.collapse)}</span><span class="rh-chev" aria-hidden="true">▸</span></span>
          </div>
          <p class="rh-excerpt">${escape(excerpt)}</p>
        </summary>
        <div class="rh-body rh-body-old">
          <p class="rh-meta-line">${escape(t.updatedScope(partNames(r.updated)))}</p>
          ${renderNotes(r)}
        </div>
      </details>
    </li>`;
  }).join('\n');

  const tocLinks = list.map((r, index) => {
    const ver = escape(r.version);
    return `<li><a href="#v${ver}"${index === 0 ? ' class="is-current"' : ''}><span>v${ver}</span><small>${escape(r.date.slice(5))}</small></a></li>`;
  }).join('\n');

  const upgradeHint = current.from?.inApp === false ? t.manualInstall : t.installed;
  const downloadHref = `${en ? '/en' : '/cn'}/download/`;

  return {
    route: '/releases/', title: t.title, heading: t.heading, description: t.description,
    body: `<div class="rh-actions">
      <a class="button button-brand" href="${downloadHref}">${escape(t.downloadBtn(current.version))} <span aria-hidden="true">↗</span></a>
      <span class="rh-upgrade-hint">${upgradeHint}</span>
    </div>
    <div class="rh-layout">
      <ol class="rh-timeline">${nodes}</ol>
      <aside class="rh-toc" aria-label="${escape(t.allVersions)}">
        <p class="rh-toc-title">${escape(t.allVersions)}</p>
        <ul>${tocLinks}</ul>
        <p class="rh-toc-tip">${escape(t.tocTip)}</p>
      </aside>
    </div>
    <p class="rh-note">${escape(t.footnote)}</p>`,
  };
}
