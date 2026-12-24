(function () {
  'use strict';

  const form = document.getElementById('inspect-form');
  const input = document.getElementById('url');
  const output = document.getElementById('output');
  const summary = document.getElementById('summary');
  const flags = document.getElementById('flags');
  const details = document.getElementById('details');
  const copy = document.getElementById('copy');

  const LEVEL_TEXT = {
    critical: 'Critical',
    warning: 'Warning',
    info: 'Note',
  };

  function clearOutput() {
    output.hidden = true;
    flags.innerHTML = '';
    details.innerHTML = '';
    summary.textContent = '';
    summary.className = 'summary empty';
  }

  function flagElement(flag) {
    const item = document.createElement('div');
    item.className = 'flag ' + flag.level;

    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = LEVEL_TEXT[flag.level] || flag.level;

    const body = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = flag.title;
    const detail = document.createElement('p');
    detail.textContent = flag.detail;
    body.append(title, detail);

    item.append(badge, body);
    return item;
  }

  function detailGrid(parsed, raw) {
    const rows = [
      ['Scheme', parsed.scheme],
      ['Host', parsed.host],
      ['Port', parsed.port || 'default'],
      ['Path', parsed.path || '/'],
      ['Query', parsed.query || 'none'],
      ['Fragment', parsed.fragment || 'none'],
      ['Credentials', raw.credentials || 'none'],
      ['Raw authority', raw.host + (raw.port ? ':' + raw.port : '')],
    ];
    const grid = document.createElement('div');
    grid.className = 'details';
    for (const [label, value] of rows) {
      const row = document.createElement('div');
      row.className = 'detail';
      const key = document.createElement('span');
      key.className = 'detail-key';
      key.textContent = label;
      const val = document.createElement('span');
      val.className = 'detail-value';
      val.textContent = value;
      row.append(key, val);
      grid.append(row);
    }
    return grid;
  }

  function show(data) {
    if (!data.ok) {
      output.hidden = false;
      summary.textContent = 'Could not inspect that URL';
      summary.className = 'summary warning';
      flags.innerHTML = '';
      const empty = document.createElement('div');
      empty.className = 'flag warning';
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = 'Error';
      const body = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = 'Not a valid URL';
      const detail = document.createElement('p');
      detail.textContent = data.error;
      body.append(title, detail);
      empty.append(badge, body);
      flags.append(empty);
      details.innerHTML = '';
      copy.hidden = true;
      return;
    }

    output.hidden = false;
    copy.hidden = false;
    summary.textContent = data.summary;
    summary.className = 'summary ' + (data.safe ? 'safe' : data.counts.critical ? 'critical' : 'warning');

    flags.innerHTML = '';
    if (data.flags.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'flag info';
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = 'Info';
      const body = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = 'Nothing alarming found';
      const detail = document.createElement('p');
      detail.textContent = 'No common red flags were detected. This is not a guarantee that a site is safe.';
      body.append(title, detail);
      empty.append(badge, body);
      flags.append(empty);
    }
    for (const flag of data.flags) flags.append(flagElement(flag));

    details.innerHTML = '';
    details.append(detailGrid(data.parsed, data.raw));
  }

  function reportText(data) {
    if (!data.ok) return 'URL Lens: could not inspect URL\n\n' + data.error;
    const lines = [
      'URL Lens',
      '========',
      'Input: ' + data.input,
      'Result: ' + data.summary,
      '',
    ];
    for (const flag of data.flags) {
      lines.push('[' + LEVEL_TEXT[flag.level].toUpperCase() + '] ' + flag.title);
      lines.push(flag.detail);
      lines.push('');
    }
    lines.push('Details:');
    lines.push('  Scheme: ' + data.parsed.scheme);
    lines.push('  Host: ' + data.parsed.host);
    lines.push('  Port: ' + (data.parsed.port || 'default'));
    lines.push('  Path: ' + (data.parsed.path || '/'));
    lines.push('  Query: ' + (data.parsed.query || 'none'));
    lines.push('  Credentials: ' + (data.raw.credentials || 'none'));
    lines.push('');
    lines.push('URL Lens runs entirely in the browser and does not send this URL anywhere.');
    return lines.join('\n');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    show(window.UrlLens.analyzeUrl(input.value));
  });

  copy.addEventListener('click', async () => {
    const data = window.UrlLens.analyzeUrl(input.value);
    if (!data.ok) return;
    try {
      await navigator.clipboard.writeText(reportText(data));
      copy.textContent = 'Copied!';
    } catch (err) {
      copy.textContent = 'Copy blocked';
    }
    setTimeout(() => { copy.textContent = 'Copy report'; }, 1800);
  });

  input.addEventListener('input', () => {
    if (input.value.trim() === '') clearOutput();
  });
})();
