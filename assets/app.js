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
    copy.hidden = true;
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

  function emptyFlag(title, detailText, level) {
    const item = document.createElement('div');
    item.className = 'flag ' + level;

    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = LEVEL_TEXT[level] || level;

    const body = document.createElement('div');
    const titleEl = document.createElement('strong');
    titleEl.textContent = title;
    const detail = document.createElement('p');
    detail.textContent = detailText;
    body.append(titleEl, detail);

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

  function batchReportText(results) {
    const lines = ['URL Lens batch report', '===================', ''];
    results.forEach((data, index) => {
      lines.push('[' + (index + 1) + '] ' + (data.ok ? data.input : data.error));
      lines.push('    ' + (data.ok ? data.summary : 'Could not inspect this URL'));
      if (data.ok) {
        for (const flag of data.flags) {
          lines.push('    - [' + LEVEL_TEXT[flag.level].toUpperCase() + '] ' + flag.title);
        }
      }
      lines.push('');
    });
    lines.push('URL Lens runs entirely in the browser and does not send these URLs anywhere.');
    return lines.join('\n');
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      return false;
    }
  }

  function showSingle(data) {
    if (!data.ok) {
      output.hidden = false;
      summary.textContent = 'Could not inspect that URL';
      summary.className = 'summary warning';
      flags.innerHTML = '';
      flags.append(emptyFlag('Not a valid URL', data.error, 'warning'));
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
      flags.append(emptyFlag(
        'Nothing alarming found',
        'No common red flags were detected. This is not a guarantee that a site is safe.',
        'info'
      ));
    }
    for (const flag of data.flags) flags.append(flagElement(flag));

    details.innerHTML = '';
    details.append(detailGrid(data.parsed, data.raw));
  }

  function showBatch(results) {
    const safe = results.filter((r) => r.ok && r.safe).length;
    const warnings = results.filter((r) => r.ok && !r.safe && r.counts.warning > 0 && r.counts.critical === 0).length;
    const critical = results.filter((r) => r.ok && r.counts.critical > 0).length;
    const errors = results.filter((r) => !r.ok).length;

    summary.textContent =
      results.length + (results.length === 1 ? ' link' : ' links') +
      ' · ' + safe + ' safe · ' + warnings + ' warning' + (warnings === 1 ? '' : 's') +
      ' · ' + critical + ' critical' +
      (errors ? ' · ' + errors + ' error' + (errors === 1 ? '' : 's') : '');
    summary.className = 'summary ' + (critical ? 'critical' : warnings ? 'warning' : safe ? 'safe' : 'warning');

    flags.innerHTML = '';
    details.innerHTML = '';
    copy.hidden = false;

    const scroll = document.createElement('div');
    scroll.className = 'table-scroll';

    const table = document.createElement('table');
    table.className = 'batch-table';

    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const label of ['#', 'Link', 'Result', 'Flags', '']) {
      const th = document.createElement('th');
      th.textContent = label;
      headRow.append(th);
    }
    thead.append(headRow);
    table.append(thead);

    const tbody = document.createElement('tbody');
    results.forEach((data, index) => {
      const tr = document.createElement('tr');

      const num = document.createElement('td');
      num.textContent = String(index + 1);
      tr.append(num);

      const linkCell = document.createElement('td');
      const link = document.createElement('span');
      link.className = 'batch-link';
      link.textContent = data.ok ? data.input : data.error;
      linkCell.append(link);
      tr.append(linkCell);

      const resultCell = document.createElement('td');
      const pill = document.createElement('span');
      pill.className = 'pill ' + (data.ok ? (data.safe ? 'safe' : data.counts.critical ? 'critical' : 'warning') : 'error');
      pill.textContent = data.ok ? (data.safe ? 'Safe' : data.counts.critical ? 'Critical' : 'Warning') : 'Error';
      resultCell.append(pill);
      tr.append(resultCell);

      const flagsCell = document.createElement('td');
      flagsCell.className = 'batch-flags';
      if (data.ok && data.flags.length > 0) {
        for (const flag of data.flags) {
          const chip = document.createElement('span');
          chip.className = 'chip ' + flag.level;
          chip.textContent = flag.title;
          flagsCell.append(chip);
        }
      } else if (data.ok) {
        flagsCell.textContent = 'None';
      } else {
        flagsCell.textContent = 'Invalid URL';
      }
      tr.append(flagsCell);

      const actions = document.createElement('td');
      if (data.ok) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'secondary small';
        btn.textContent = 'Details';
        btn.addEventListener('click', () => {
          input.value = data.input;
          showSingle(UrlLens.analyzeUrl(data.input));
          output.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        actions.append(btn);
      }
      tr.append(actions);

      tbody.append(tr);
    });

    table.append(tbody);
    scroll.append(table);
    flags.append(scroll);
  }

  function run() {
    const lines = UrlLens.splitLinks(input.value);
    if (lines.length === 0) {
      clearOutput();
      return;
    }
    if (lines.length === 1) {
      showSingle(UrlLens.analyzeUrl(lines[0]));
    } else {
      showBatch(lines.map((line) => UrlLens.analyzeUrl(line)));
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    run();
  });

  copy.addEventListener('click', async () => {
    const lines = UrlLens.splitLinks(input.value);
    if (lines.length === 0) return;

    let text;
    if (lines.length === 1) {
      const data = UrlLens.analyzeUrl(lines[0]);
      if (!data.ok) return;
      text = reportText(data);
    } else {
      text = batchReportText(lines.map((line) => UrlLens.analyzeUrl(line)));
    }

    const ok = await copyText(text);
    copy.textContent = ok ? 'Copied!' : 'Copy blocked';
    setTimeout(() => { copy.textContent = 'Copy report'; }, 1800);
  });

  input.addEventListener('input', () => {
    if (input.value.trim() === '') clearOutput();
  });
})();
