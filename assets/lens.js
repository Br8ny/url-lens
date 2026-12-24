(function (global) {
  'use strict';

  // URL Lens: inspect a URL for common red flags. Everything runs locally;
  // the address is never sent anywhere.

  function splitAuthority(withScheme) {
    const schemeMatch = withScheme.match(/^[a-zA-Z][a-zA-Z0-9+.-]*:/);
    let rest = schemeMatch ? withScheme.slice(schemeMatch.index) : withScheme;
    rest = rest.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '');
    const end = rest.search(/[/?#]/);
    if (end >= 0) rest = rest.slice(0, end);
    const at = rest.lastIndexOf('@');
    let credentials = '';
    if (at >= 0) {
      credentials = rest.slice(0, at);
      rest = rest.slice(at + 1);
    }
    const bracket = rest.indexOf(']');
    let host = rest;
    let port = '';
    if (bracket >= 0 && rest[bracket + 1] === ':') {
      host = rest.slice(0, bracket + 1);
      port = rest.slice(bracket + 2);
    } else {
      const colon = rest.lastIndexOf(':');
      if (colon >= 0 && /^\d+$/.test(rest.slice(colon + 1))) {
        host = rest.slice(0, colon);
        port = rest.slice(colon + 1);
      }
    }
    return { scheme: schemeMatch ? schemeMatch[0].replace(/:$/, '').toLowerCase() : '', host, port, credentials };
  }

  function isIp(host) {
    return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(':');
  }

  const CYRILLIC = /[\u0400-\u04FF]/;
  const GREEK = /[\u0370-\u03FF]/;

  function hasHomoglyph(host) {
    const lower = host.toLowerCase();
    const hasLatin = /[a-z]/.test(lower);
    return hasLatin && (CYRILLIC.test(lower) || GREEK.test(lower));
  }

  function hasNonAscii(host) {
    return /[\u00A0-\u024F\u0370-\u03FF\u0400-\u04FF]/.test(host);
  }

  function findRedirectParam(parsed) {
    const keys = ['redirect', 'url', 'next', 'continue', 'target', 'goto', 'destination'];
    for (const key of keys) {
      if (!parsed.searchParams.has(key)) continue;
      const value = parsed.searchParams.get(key);
      try {
        const target = new URL(value, parsed);
        return { key, host: target.host };
      } catch (err) {
        return null;
      }
    }
    return null;
  }

  function splitLinks(text) {
    return String(text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }

  function analyzeUrl(input) {
    const trimmed = String(input || '').trim();
    if (!trimmed) return { ok: false, error: 'Enter a URL to inspect.' };
    const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : 'https://' + trimmed;
    let parsed;
    try {
      parsed = new URL(withScheme);
    } catch (err) {
      return { ok: false, error: 'That does not look like a valid URL. Include the full address, e.g. https://example.com.' };
    }

    const raw = splitAuthority(withScheme);
    const rawHost = raw.host.toLowerCase();
    const port = raw.port;
    const flags = [];
    const add = (level, code, title, detail) => flags.push({ level, code, title, detail });

    const scheme = parsed.protocol.replace(/:$/, '').toLowerCase();
    const host = parsed.hostname;

    if (!['http', 'https'].includes(scheme)) {
      add('critical', 'non-web-scheme', 'Unusual scheme',
        'This URL uses ' + scheme + '. Only http and https are safe for browsing.');
    }
    if (parsed.username || parsed.password) {
      add('critical', 'credentials', 'Credentials embedded in the URL',
        'The address contains a username and/or password before the @ symbol. Remove them and never paste such links.');
    }
    if (parsed.protocol !== 'https:') {
      add('warning', 'http', 'Not encrypted',
        'This link uses HTTP instead of HTTPS, so traffic can be read or changed on the network.');
    }
    if (isIp(host)) {
      add('warning', 'ip-host', 'IP address instead of a hostname',
        'IP addresses can hide the real destination. Normal websites usually use a name.');
    }
    if (rawHost.startsWith('xn--') || rawHost.split('.').some((label) => label.startsWith('xn--'))) {
      add('warning', 'punycode', 'Punycode domain',
        'This domain is encoded in Punycode, which can disguise characters. Verify the real domain carefully.');
    }
    if (hasHomoglyph(rawHost)) {
      add('critical', 'homoglyph', 'Possible homoglyph attack',
        'The host mixes Latin letters with non-Latin letters, a common trick to imitate a real brand.');
    } else if (hasNonAscii(rawHost)) {
      add('warning', 'idn', 'Non-ASCII domain',
        'The host contains non-ASCII characters. This can be legitimate internationalization, but check it carefully.');
    }
    if (port && !['80', '443'].includes(port)) {
      add('warning', 'port', 'Non-standard port', 'This link uses port ' + port + '.');
    }
    if (parsed.pathname) {
      const percent = (parsed.pathname.match(/%/g) || []).length;
      if (percent / Math.max(1, parsed.pathname.length) > 0.4) {
        add('warning', 'encoded-path', 'Heavy path encoding',
          'The path is heavily percent-encoded, which can hide what is really being requested.');
      }
      if (/%00|%0d|%0a|%2e%2e|\.\.%2f/i.test(parsed.pathname)) {
        add('warning', 'traversal', 'Encoded path trick',
          'The path contains encoded null, newline or traversal sequences that can be used maliciously.');
      }
    }
    if (parsed.pathname.toLowerCase().includes('..')) {
      add('warning', 'dot-segment', 'Parent-directory sequence',
        'The path contains .. segments, which can reach unintended locations.');
    }
    if (host.length > 253) {
      add('warning', 'long-host', 'Very long domain', 'The hostname is unusually long.');
    }
    if ((withScheme.match(/%/g) || []).length > 60) {
      add('warning', 'encoded-url', 'Heavy URL encoding',
        'The URL is heavily encoded, which is sometimes used to hide the real destination.');
    }
    const redirect = findRedirectParam(parsed);
    if (redirect && redirect.host !== parsed.host) {
      add('warning', 'redirect', 'Redirect leaves this site',
        'The ' + redirect.key + ' parameter points to ' + redirect.host + ', not ' + parsed.host + '.');
    }
    if (trimmed.length > 2000) {
      add('warning', 'long-url', 'Very long URL',
        'Extremely long URLs are often used to hide the real destination.');
    }

    const counts = { critical: 0, warning: 0, info: 0 };
    for (const flag of flags) counts[flag.level] += 1;
    const safe = counts.critical === 0 && counts.warning === 0;
    const summary = safe
      ? 'No red flags found'
      : counts.critical + ' critical · ' + counts.warning + ' warning' + (counts.warning === 1 ? '' : 's');

    return {
      ok: true,
      input: trimmed,
      normalized: withScheme,
      parsed: {
        scheme: parsed.protocol, host: parsed.host, hostname: host, port,
        username: parsed.username, password: parsed.password,
        path: parsed.pathname, query: parsed.search, fragment: parsed.hash, href: parsed.href,
      },
      raw,
      flags,
      counts,
      summary,
      safe,
    };
  }

  const api = { analyzeUrl, splitLinks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.UrlLens = api;
})(typeof window !== 'undefined' ? window : globalThis);
