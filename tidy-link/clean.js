// Tidy Link: URL cleaning and link formatting.
// Pure functions, no browser APIs, so they run in the extension and in Node tests.

// Query parameters that only exist to track clicks. Removed on every site.
export const TRACKING_PARAMS = [
  // Google / generic campaign tags
  'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'gad_source', 'srsltid',
  // Meta / Instagram
  'fbclid', 'igshid', 'igsh',
  // Microsoft, Yandex, TikTok, Twitter/X
  'msclkid', 'yclid', 'ttclid', 'twclid', 'ref_src', 'ref_url',
  // Mailchimp, HubSpot, Marketo, Vero, Omeda
  'mc_cid', 'mc_eid', '_hsenc', '_hsmi', '__hstc', '__hssc', '__hsfp',
  'hsctatracking', 'mkt_tok', 'vero_id', 'vero_conv', 'oly_anon_id', 'oly_enc_id',
  // LinkedIn
  'trk', 'trkcampaign', 'trackingid', 'lipi', 'refid',
  // Misc analytics
  '_ga', '_gl', 'spm', 'scm', 'cmpid', 'campaign_id', 'ncid', 'sr_share',
];

// Parameters removed only when they start with one of these prefixes.
export const TRACKING_PREFIXES = ['utm_', 'pk_', 'mtm_', 'hmb_', 'pd_rd_', 'pf_rd_'];

// Parameters that are tracking on specific sites only (they mean something elsewhere).
export const SITE_PARAMS = [
  { host: /(^|\.)youtube\.com$|(^|\.)youtu\.be$/, params: ['si', 'feature', 'pp'] },
  { host: /(^|\.)spotify\.com$/, params: ['si', 'context'] },
  { host: /(^|\.)amazon\.[a-z.]+$/, params: ['ref', 'ref_', 'content-id', 'crid', 'sprefix', 'qid', 'sr', 'dib', 'dib_tag', '_encoding', 'tag', 'linkcode', 'linkid', 'camp', 'creative'] },
  { host: /(^|\.)(twitter|x)\.com$/, params: ['s', 't'] },
  { host: /(^|\.)instagram\.com$/, params: ['img_index'] },
  { host: /(^|\.)reddit\.com$/, params: ['share_id', 'rdt'] },
];

// Redirect wrappers: the real destination is in a query parameter.
const REDIRECTS = [
  { host: /(^|\.)google\.[a-z.]+$/, path: /^\/url$/, param: ['q', 'url'] },
  { host: /^l\.facebook\.com$|^lm\.facebook\.com$/, path: /^\/l\.php$/, param: ['u'] },
  { host: /^l\.instagram\.com$/, path: /^\/$/, param: ['u'] },
  { host: /(^|\.)youtube\.com$/, path: /^\/redirect$/, param: ['q'] },
  { host: /(^|\.)linkedin\.com$/, path: /^\/redir\/redirect/, param: ['url'] },
  { host: /^out\.reddit\.com$/, path: /.*/, param: ['url'] },
];

export const DEFAULT_SETTINGS = {
  defaultFormat: 'markdown',
  customTemplate: '{title} ({domain})\n{url}',
  extraParams: '',
  unwrapRedirects: true,
  shortenAmazon: true,
  stripTextFragment: true,
};

function parseExtra(extra) {
  return String(extra || '')
    .split(/[\s,]+/)
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
}

function isTracking(name, host, extra) {
  const key = name.toLowerCase();
  if (TRACKING_PARAMS.includes(key)) return true;
  if (TRACKING_PREFIXES.some((p) => key.startsWith(p))) return true;
  if (extra.includes(key)) return true;
  return SITE_PARAMS.some((s) => s.host.test(host) && s.params.includes(key));
}

function unwrap(url) {
  for (const r of REDIRECTS) {
    if (!r.host.test(url.hostname) || !r.path.test(url.pathname)) continue;
    for (const p of r.param) {
      const target = url.searchParams.get(p);
      if (target && /^https?:\/\//i.test(target)) {
        try {
          return new URL(target);
        } catch {
          /* not a URL, keep the wrapper */
        }
      }
    }
  }
  return null;
}

/**
 * Clean a URL.
 * @returns {{ url: string, removed: string[], unwrapped: boolean, changed: boolean }}
 */
export function cleanUrl(input, settings = {}) {
  const opts = { ...DEFAULT_SETTINGS, ...settings };
  const original = String(input || '').trim();
  let url;
  try {
    url = new URL(original);
  } catch {
    return { url: original, removed: [], unwrapped: false, changed: false };
  }
  if (!/^https?:$/.test(url.protocol)) {
    return { url: original, removed: [], unwrapped: false, changed: false };
  }

  let unwrapped = false;
  if (opts.unwrapRedirects) {
    // Follow nested wrappers (e.g. a Google link to a Facebook redirect), at most 3 deep.
    for (let i = 0; i < 3; i += 1) {
      const inner = unwrap(url);
      if (!inner) break;
      url = inner;
      unwrapped = true;
    }
  }

  const host = url.hostname.toLowerCase();
  const extra = parseExtra(opts.extraParams);
  const removed = [];

  for (const name of [...new Set(url.searchParams.keys())]) {
    if (isTracking(name, host, extra)) {
      url.searchParams.delete(name);
      removed.push(name);
    }
  }

  // Amazon: /Some-Long-Product-Name/dp/B0ABCDEF12/ref=sr_1_3 -> /dp/B0ABCDEF12
  if (opts.shortenAmazon && /(^|\.)amazon\.[a-z.]+$/.test(host)) {
    const m = url.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:[/?]|$)/i);
    if (m) {
      if (url.pathname !== `/dp/${m[1]}`) removed.push('product path');
      url.pathname = `/dp/${m[1]}`;
      // On a product page only the variant and seller choices change what you see.
      for (const name of [...new Set(url.searchParams.keys())]) {
        if (!['th', 'psc', 'smid'].includes(name.toLowerCase())) {
          url.searchParams.delete(name);
          removed.push(name);
        }
      }
    } else if (/\/ref=[^/]*$/.test(url.pathname)) {
      url.pathname = url.pathname.replace(/\/ref=[^/]*$/, '');
      removed.push('ref');
    }
  }

  // Scroll-to-text fragments (#:~:text=...) are long and rarely wanted in a shared link.
  if (opts.stripTextFragment && url.hash.includes(':~:')) {
    const before = url.hash.split(':~:')[0];
    url.hash = before === '#' ? '' : before;
    removed.push('text fragment');
  }

  let out = url.toString();
  // A bare "?" left behind after removing every parameter.
  if (url.search === '' && out.includes('?#')) out = out.replace('?#', '#');
  if (out.endsWith('?')) out = out.slice(0, -1);
  if (out.endsWith('#')) out = out.slice(0, -1);

  return { url: out, removed, unwrapped, changed: out !== original };
}

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeMarkdown(s) {
  return String(s).replace(/([\\[\]])/g, '\\$1');
}

function markdownUrl(url) {
  // Parentheses and spaces break the (url) part of a Markdown link.
  return url.replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/ /g, '%20');
}

export function domainOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function tidyTitle(title, url) {
  const t = String(title || '').replace(/\s+/g, ' ').trim();
  return t || domainOf(url) || url;
}

export const FORMATS = [
  { id: 'url', label: 'Clean URL', hint: 'Just the link' },
  { id: 'markdown', label: 'Markdown', hint: '[Title](url)' },
  { id: 'rich', label: 'Rich link', hint: 'Titled link for docs, email and chat' },
  { id: 'html', label: 'HTML', hint: '<a href="url">Title</a>' },
  { id: 'titleurl', label: 'Title + URL', hint: 'Two lines, for chat apps' },
  { id: 'custom', label: 'Custom', hint: 'Your own template' },
];

/**
 * Build clipboard content for a format.
 * @returns {{ text: string, html?: string }}
 */
export function formatLink(format, { title, url }, template = DEFAULT_SETTINGS.customTemplate) {
  const t = tidyTitle(title, url);
  switch (format) {
    case 'url':
      return { text: url };
    case 'markdown':
      return { text: `[${escapeMarkdown(t)}](${markdownUrl(url)})` };
    case 'html':
      return { text: `<a href="${escapeHtml(url)}">${escapeHtml(t)}</a>` };
    case 'rich':
      return { text: `${t}\n${url}`, html: `<a href="${escapeHtml(url)}">${escapeHtml(t)}</a>` };
    case 'titleurl':
      return { text: `${t}\n${url}` };
    case 'custom': {
      const today = new Date().toISOString().slice(0, 10);
      const text = String(template || DEFAULT_SETTINGS.customTemplate)
        .replace(/\\n/g, '\n')
        .replace(/\{title\}/g, t)
        .replace(/\{url\}/g, url)
        .replace(/\{domain\}/g, domainOf(url))
        .replace(/\{date\}/g, today);
      return { text };
    }
    default:
      return { text: url };
  }
}
