// Token Launch Radar — the page. Renders window.RADAR (written by main.ts from
// the sealed snapshot), with no fetch and no network: board, filters, sorting,
// a detail view per protocol, the comparables and the method, all from the data.
//
// Hash routes, so a view is a link: #detail=<slug> opens one protocol,
// #cat=<category>, #chain=<chain>, #watchlist=1, #q=<text>, #sort=<key>.

(function () {
  'use strict';
  var R = window.RADAR;
  if (!R || !Array.isArray(R.rows)) {
    document.body.insertAdjacentHTML('beforeend', '<p style="padding:20px">No radar data was loaded.</p>');
    return;
  }

  var $ = function (id) { return document.getElementById(id); };
  var rows = R.rows;
  var bySlug = {};
  rows.forEach(function (r) { bySlug[r.slug] = r; });

  // ---------- formatting ----------
  function money(n) {
    if (n === null || n === undefined) return '—';
    var abs = Math.abs(n);
    if (abs >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (abs >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function moneyFull(n) {
    if (n === null || n === undefined) return '—';
    return '$' + Math.round(n).toLocaleString('en-US');
  }
  function pct(v) {
    if (v === null || v === undefined) return '<span class="flat">n/a</span>';
    var cls = v > 0 ? 'up' : v < 0 ? 'down' : 'flat';
    var sign = v > 0 ? '+' : '';
    return '<span class="' + cls + '">' + sign + v.toFixed(1) + '%</span>';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function ageText(days) {
    if (days === null || days === undefined) return 'n/a';
    if (days < 30) return days + 'd';
    if (days < 365) return Math.round(days / 30) + 'mo';
    return (days / 365).toFixed(1) + 'y';
  }
  function catName(r) { return r.category || 'Uncategorised'; }

  // ---------- header stats ----------
  var top = rows[0];
  $('stats').innerHTML =
    '<div class="stat"><b>' + R.board_size + '</b><span>protocols ranked</span></div>' +
    '<div class="stat"><b>' + R.watchlist_size + '</b><span>on the watchlist</span></div>' +
    '<div class="stat"><b>' + R.early_size + '</b><span>early finds below the floor</span></div>' +
    '<div class="stat"><b>' + money(R.total_implied_usd) + '</b><span>total implied value</span></div>' +
    '<div class="stat"><b>' + money(R.median_implied_usd) + '</b><span>median implied value</span></div>' +
    '<div class="stat"><b>' + R.overall_multiple.toFixed(2) + '×</b><span>overall mcap / TVL</span></div>';
  $('srcLine').textContent = 'Snapshot: ' + R.source + ' · as of ' + R.as_of +
    ' · floor $' + R.floor_usd.toLocaleString('en-US') + ' · top of the board: ' +
    (top ? top.name + ' at ' + money(top.implied_value_usd) : '—');
  $('modelVer').textContent = R.model_version;
  $('asOf').textContent = R.as_of;
  $('setAside').textContent = R.set_aside_size + ' pre-token protocols are set aside, not ranked: wrapped, ' +
    'staked or bridged products of a token that already trades (the snapshot\u2019s own rule), versioned ' +
    'pools and exchanges. They are not tokens that do not exist yet.';

  // ---------- comparables table ----------
  var compBody = R.comparables.map(function (c) {
    return '<tr><td>' + esc(c.category) + '</td><td class="num">' + c.multiple.toFixed(3) + '×</td>' +
      '<td class="num">' + c.comps + '</td><td class="num">' + money(c.median_tvl_usd) + '</td>' +
      '<td class="num">' + money(c.median_mcap_usd) + '</td></tr>';
  }).join('');
  compBody += '<tr><td><strong>All live protocols (fallback)</strong></td><td class="num"><strong>' +
    R.overall_multiple.toFixed(3) + '×</strong></td><td class="num">' + R.overall_comps +
    '</td><td class="num">' + money(R.overall_median_tvl_usd) + '</td><td class="num">' + money(R.overall_median_mcap_usd) + '</td></tr>';
  document.querySelector('#compTable tbody').innerHTML = compBody;

  // ---------- charts ----------
  function barChart(el, items, gold) {
    var max = 0;
    items.forEach(function (it) { if (it.value > max) max = it.value; });
    el.innerHTML = items.map(function (it) {
      var w = max > 0 ? (it.value / max) * 100 : 0;
      return '<div class="bar-row"><span class="lbl">' + esc(it.label) + '</span>' +
        '<span class="bar-track"><span class="bar-fill' + (gold ? ' gold' : '') +
        '" style="display:block;width:' + w.toFixed(1) + '%"></span></span>' +
        '<span class="val">' + money(it.value) + '</span></div>';
    }).join('');
  }
  barChart($('chartTop'), rows.slice(0, 10).map(function (r) {
    return { label: '#' + r.rank + ' ' + r.name, value: r.implied_value_usd };
  }), true);
  var byCat = {};
  rows.forEach(function (r) {
    var c = catName(r);
    byCat[c] = (byCat[c] || 0) + r.implied_value_usd;
  });
  var catItems = Object.keys(byCat).map(function (c) { return { label: c, value: byCat[c] }; })
    .sort(function (a, b) { return b.value - a.value; }).slice(0, 8);
  barChart($('chartCat'), catItems, false);

  // ---------- live comparables ----------
  document.querySelector('#liveTable tbody').innerHTML = R.live.map(function (p) {
    return '<tr><td><span class="name">' + esc(p.name) + '</span></td><td>' + esc(catName(p)) +
      '</td><td class="num">' + money(p.tvl_usd) + '</td><td class="num">' + money(p.mcap_usd) +
      '</td><td class="num">' + (p.mcap_per_tvl === null ? '—' : p.mcap_per_tvl.toFixed(3) + '×') +
      '</td><td class="num">' + pct(p.change_7d) + '</td></tr>';
  }).join('');

  // ---------- board: filter, sort, render ----------
  var state = { q: '', cat: '', chain: '', minTvl: 0, watchOnly: false, sort: 'implied', dir: -1, shown: 50 };
  var SORTS = {
    implied: function (a, b) { return b.implied_value_usd - a.implied_value_usd; },
    rank: function (a, b) { return a.rank - b.rank; },
    tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
    growth: function (a, b) { return (b.change_7d || 0) - (a.change_7d || 0); },
    age: function (a, b) { return (b.age_days || 0) - (a.age_days || 0); },
    readiness: function (a, b) { return b.readiness - a.readiness; },
    name: function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; },
  };
  var HEADER_KEYS = { rank: 'rank', name: 'name', category: 'name', chains: 'name', tvl: 'tvl', growth: 'growth', age: 'age', multiple: 'implied', implied: 'implied', readiness: 'readiness' };

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return rows.filter(function (r) {
      if (state.watchOnly && !r.on_watchlist) return false;
      if (state.cat && catName(r) !== state.cat) return false;
      if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
      if (r.tvl_usd < state.minTvl) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) {
      var c = SORTS[state.sort](a, b);
      return state.dir === -1 ? c : -c;
    });
  }

  function farmCell(r) {
    return '<button class="ghost" type="button" data-detail="' + esc(r.slug) + '">Farm $' +
      r.farm_capital_usd + ' · ' + r.farm_hold_days + 'd</button>';
  }

  function renderBoard() {
    var list = filtered();
    var show = list.slice(0, state.shown);
    document.querySelector('#board tbody').innerHTML = show.map(function (r) {
      var chains = r.chains.slice(0, 1).join(', ') + (r.chains.length > 1 ? ' +' + (r.chains.length - 1) : '');
      return '<tr data-slug="' + esc(r.slug) + '"><td class="num">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span><br><span class="slug">' + esc(r.slug) + '</span>' +
        (r.on_watchlist ? ' <span class="tag">WATCHLIST</span>' : '') + '</td>' +
        '<td>' + esc(catName(r)) + '</td><td>' + esc(chains || '—') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td><td class="num">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageText(r.age_days) + '</td><td class="num">' + r.multiple.toFixed(2) + '×</td>' +
        '<td class="num"><strong>' + money(r.implied_value_usd) + '</strong></td>' +
        '<td class="num">' + r.readiness + '</td><td>' + farmCell(r) + '</td></tr>';
    }).join('');
    $('rowCount').textContent = '— ' + list.length + ' of ' + rows.length + ' shown';
    $('boardNote').textContent = list.length === 0
      ? 'No protocol matches this filter. Loosen it to see the board again.'
      : 'Click any row for its detail view and farm plan. Ranks are by implied value; sorting reorders the view only.';
    $('more').style.display = list.length > state.shown ? '' : 'none';
  }

  // ---------- detail view ----------
  function stepHtml(step) {
    var cut = step.indexOf(' Cost: ');
    if (cut < 0) return '<li>' + esc(step) + '</li>';
    var action = step.slice(0, cut);
    var meta = step.slice(cut + 1);
    return '<li>' + esc(action) + '<br><span class="meta">' + esc(meta) + '</span></li>';
  }

  function openDetail(slug) {
    var r = bySlug[slug];
    var wrap = $('detailWrap');
    if (!r) { wrap.classList.add('hidden'); wrap.innerHTML = ''; return; }
    var growth = r.change_7d === null ? 'no 7-day reading (counted as flat)' : r.change_7d.toFixed(2) + '%';
    wrap.innerHTML =
      '<section class="panel detail"><div class="closebar"><button class="ghost" type="button" id="closeDetail">Close ✕</button></div>' +
      '<h2>#' + r.rank + ' · ' + esc(r.name) + (r.on_watchlist ? ' <span class="tag">WATCHLIST</span>' : '') + '</h2>' +
      '<p class="fine">' + esc(catName(r)) + ' · ' + esc(r.chains.join(', ') || 'no chain listed') +
      ' · tracked since ' + (r.listed_at || 'unknown') + ' · records no token</p>' +
      '<div class="dgrid">' +
      '<div class="dcell"><b>' + moneyFull(r.implied_value_usd) + '</b><span>implied value</span></div>' +
      '<div class="dcell"><b>' + moneyFull(r.tvl_usd) + '</b><span>TVL</span></div>' +
      '<div class="dcell"><b>' + r.multiple.toFixed(2) + '×</b><span>category multiple</span></div>' +
      '<div class="dcell"><b>' + r.readiness + ' / 100</b><span>launch readiness</span></div>' +
      '</div>' +
      '<h3>How the number is built</h3>' +
      '<table class="kv"><tbody>' +
      '<tr><td>Base — TVL × multiple</td><td>' + moneyFull(r.tvl_usd) + ' × ' + r.multiple.toFixed(6) + ' = ' + moneyFull(r.tvl_usd * r.multiple) + '</td></tr>' +
      '<tr><td>Multiple source</td><td>' + esc(r.multiple_source) + '</td></tr>' +
      '<tr><td>Growth — 7-day TVL change</td><td>' + esc(growth) + ' → ×' + r.growth_multiplier.toFixed(4) + '</td></tr>' +
      '<tr><td>Maturity — age ' + ageText(r.age_days) + '</td><td>×' + r.maturity_multiplier.toFixed(4) + '</td></tr>' +
      '<tr><td>Chains — ' + r.chains.length + ' counted</td><td>×' + r.chain_multiplier.toFixed(4) + '</td></tr>' +
      '<tr><td>Implied value</td><td><strong>' + moneyFull(r.implied_value_usd) + '</strong></td></tr>' +
      '</tbody></table>' +
      '<h3>Farm plan — $' + r.farm_capital_usd + ' of capital, hold at least ' + r.farm_hold_days + ' days</h3>' +
      '<ol class="steps">' + r.farm_steps.map(stepHtml).join('') + '</ol>' +
      '<p class="fine">An implied value is this radar\u2019s own claim from the snapshot\u2019s figures, never a ' +
      'promise of a token, an airdrop or a price. Never pay to claim, and never trust a link that is not ' +
      'the protocol\u2019s own.</p></section>';
    wrap.classList.remove('hidden');
    $('closeDetail').addEventListener('click', function () {
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      setHash({ detail: null });
    });
    wrap.scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  // ---------- controls ----------
  var cats = [];
  rows.forEach(function (r) { if (cats.indexOf(catName(r)) < 0) cats.push(catName(r)); });
  cats.sort();
  cats.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c; o.textContent = c;
    $('cat').appendChild(o);
  });
  var chains = [];
  rows.forEach(function (r) { r.chains.forEach(function (ch) { if (chains.indexOf(ch) < 0) chains.push(ch); }); });
  chains.sort();
  chains.forEach(function (ch) {
    var o = document.createElement('option');
    o.value = ch; o.textContent = ch;
    $('chain').appendChild(o);
  });

  function setHash(patch) {
    var h = new URLSearchParams(location.hash.slice(1));
    Object.keys(patch).forEach(function (k) {
      if (patch[k] === null || patch[k] === '' || patch[k] === false) h.delete(k);
      else h.set(k, String(patch[k]));
    });
    var s = h.toString();
    history.replaceState(null, '', s ? '#' + s : location.pathname + location.search);
  }

  function readHash() {
    var h = new URLSearchParams(location.hash.slice(1));
    return {
      detail: h.get('detail') || null,
      cat: h.get('cat') || '',
      chain: h.get('chain') || '',
      watchlist: h.get('watchlist') === '1',
      q: h.get('q') || '',
      sort: h.get('sort') || 'implied',
    };
  }

  function applyHash() {
    var h = readHash();
    state.q = h.q; state.cat = h.cat; state.chain = h.chain;
    state.watchOnly = h.watchlist; state.sort = SORTS[h.sort] ? h.sort : 'implied';
    $('q').value = h.q; $('cat').value = h.cat; $('chain').value = h.chain;
    $('minTvl').value = String(state.minTvl);
    $('watchOnly').checked = h.watchlist; $('sort').value = state.sort;
    state.shown = 50;
    renderBoard();
    if (h.detail) openDetail(h.detail);
    else if (h.q || h.cat || h.chain || h.watchlist) $('boardPanel').scrollIntoView();
  }

  var debounce = null;
  $('q').addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(function () {
      state.q = $('q').value; state.shown = 50;
      setHash({ q: $('q').value });
      renderBoard();
    }, 150);
  });
  $('cat').addEventListener('change', function () {
    state.cat = $('cat').value; state.shown = 50;
    setHash({ cat: state.cat });
    renderBoard();
  });
  $('chain').addEventListener('change', function () {
    state.chain = $('chain').value; state.shown = 50;
    setHash({ chain: state.chain });
    renderBoard();
  });
  $('minTvl').addEventListener('change', function () {
    state.minTvl = Number($('minTvl').value); state.shown = 50;
    renderBoard();
  });
  $('watchOnly').addEventListener('change', function () {
    state.watchOnly = $('watchOnly').checked; state.shown = 50;
    setHash({ watchlist: state.watchOnly ? '1' : null });
    renderBoard();
  });
  $('sort').addEventListener('change', function () {
    state.sort = $('sort').value; state.dir = -1; state.shown = 50;
    setHash({ sort: state.sort });
    renderBoard();
  });
  $('reset').addEventListener('click', function () {
    state = { q: '', cat: '', chain: '', minTvl: 0, watchOnly: false, sort: 'implied', dir: -1, shown: 50 };
    history.replaceState(null, '', location.pathname + location.search);
    $('q').value = ''; $('cat').value = ''; $('chain').value = '';
    $('minTvl').value = '0'; $('watchOnly').checked = false; $('sort').value = 'implied';
    $('detailWrap').classList.add('hidden');
    $('detailWrap').innerHTML = '';
    renderBoard();
  });
  $('more').addEventListener('click', function () {
    state.shown += 100;
    renderBoard();
  });

  document.querySelectorAll('#board thead th').forEach(function (th) {
    th.addEventListener('click', function () {
      var key = HEADER_KEYS[th.getAttribute('data-k')] || 'implied';
      if (state.sort === key) state.dir = -state.dir;
      else { state.sort = key; state.dir = -1; }
      state.shown = 50;
      setHash({ sort: state.sort });
      renderBoard();
    });
  });
  document.querySelector('#board tbody').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-detail]');
    if (btn) { openDetail(btn.getAttribute('data-detail')); setHash({ detail: btn.getAttribute('data-detail') }); return; }
    var tr = ev.target.closest('tr[data-slug]');
    if (tr) { openDetail(tr.getAttribute('data-slug')); setHash({ detail: tr.getAttribute('data-slug') }); }
  });
  window.addEventListener('hashchange', applyHash);

  applyHash();
})();
