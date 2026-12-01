const screen = document.querySelector('#screen');
const dialog = document.querySelector('#dialog');
const format = new Intl.NumberFormat('ja-JP');
const yen = value => '￥ ' + format.format(value);
const total = 7654;
const categories = ['お菓子', 'ポケカ', 'ママ誕プレ'];
const initial = [1000, 2500, 1500];
const transactions = [
  { day: '11月26日', label: 'おこづかい', value: 3000 },
  { day: '11月25日', label: 'おかし', value: -300 },
  { day: '11月24日', label: '本', value: -1500 }
];

let expanded = false;
let filter = 'all';
let month = 'current';
const currency = [10000, 5000, 1000, 500, 100, 50, 10, 5, 1];
let allocations = initial;
let draft = [];
let selectedCategory = 0;
try {
  const saved = JSON.parse(localStorage.getItem('ponpoko-allocations'));
  if (Array.isArray(saved) && saved.length === categories.length &&
      saved.every(value => Number.isInteger(value) && value >= 0) &&
      saved.reduce((sum, value) => sum + value, 0) <= total) allocations = saved;
} catch {
  // The demo still runs when browser storage is unavailable.
}

function balance() {
  return `<section class="balance"><h2>♧ 残高 ざんだか</h2><strong>${yen(total)}</strong></section>`;
}

function moneyImage(value) {
  return `<img src="./assets/${value}.svg" alt="" decoding="async">`;
}

function money(values) {
  return `<div class="money" aria-hidden="true">${values.map(moneyImage).join('')}</div>`;
}

function home() {
  return `<div class="home">
    <div class="mascot"><img src="./assets/pig.svg" alt="" width="86" height="58"><p>先月から1,231円増えたよ</p></div>
    <section class="card">
      ${balance()}
      <div class="breakdown" id="breakdown">
        <h2>♧ 内訳 うちわけ</h2>
        <dl><dt>現金 げんきん</dt><dd>${yen(5309)}${expanded ? money([5000,100,100,100,5,1,1,1,1]) : ''}</dd>
        <dt>カード</dt><dd>${yen(2345)}${expanded ? money([1000,1000,100,100,100,10,10,10,10,5]) : ''}</dd></dl>
      </div>
      <button class="switch" data-action="expand" aria-expanded="${expanded}" aria-controls="breakdown">タップして表示をきりかえ ♧</button>
    </section>
  </div>
  <button class="primary charge" data-action="charge">チャージをおねがい</button>`;
}

function ledger() {
  const current = month === 'current';
  const rows = current ? transactions.filter(item =>
    filter === 'all' || (filter === 'income' ? item.value > 0 : item.value < 0)) : [];
  return `<div class="ledger">
    <select class="month" id="month" aria-label="表示する月">
      <option value="current" ${current ? 'selected' : ''}>今月</option>
      <option value="previous" ${current ? '' : 'selected'}>先月</option>
    </select>
    <section class="summary">
      <h2>今月のお金のうごき</h2>
      <div class="bar-row"><span>もらった</span><div class="bar"><i style="width:${current ? 100 : 0}%"></i></div><strong class="positive">${yen(current ? 3000 : 0)}</strong></div>
      <div class="bar-row"><span>つかった</span><div class="bar"><i class="spent" style="width:${current ? 60 : 0}%"></i></div><strong class="negative">${yen(current ? 1769 : 0)}</strong></div>
      <div class="net"><span>今月の増減</span><strong class="positive">${current ? '＋1,231' : '0'}</strong></div>
    </section>
    <section class="card records">
      <h2>▤ お金のきろく</h2>
      <div class="filters" aria-label="記録のしぼりこみ">
        ${[['all', 'すべて'], ['income', 'もらった'], ['expense', 'つかった']].map(([key, label]) =>
          `<button data-filter="${key}" aria-pressed="${filter === key}">${label}</button>`).join('')}
      </div>
      ${rows.map(({day,label,value}) =>
        `<div class="record"><span>${day}</span><span>${label}</span><strong class="${value > 0 ? 'positive' : 'negative'}">${value > 0 ? '＋' : '−'}${format.format(Math.abs(value))}</strong></div>`
      ).join('') || '<p>記録がありません</p>'}
    </section>
  </div>
  <button class="primary" data-route="budget">お金のふりわけ<small>まだふりわけてないお金${format.format(remaining())}円</small></button>`;
}

function unallocated(amounts) {
  return total - amounts.reduce((sum, amount) => sum + amount, 0);
}

function remaining() {
  return unallocated(allocations);
}

function denominations(amount) {
  const result = [];
  for (const value of currency) {
    while (amount >= value) {
      result.push(value);
      amount -= value;
    }
  }
  return result;
}

function budget(editing) {
  return `<section class="budget">
    <div class="toolbar">
      <button data-route="${editing ? 'budget' : 'ledger'}">〈 戻る</button>
      ${editing ? '<button type="submit" form="allocation" class="pill">保存</button>' :
        '<button data-route="edit" class="pill">✎ 編集</button>'}
    </div>
    ${balance()}
    <form id="allocation">
      <div class="categories" aria-label="ふりわけ先">
        ${categories.map((label, index) => editing ?
          `<button type="button" class="card bucket category" data-category="${index}" aria-pressed="${index === selectedCategory}">
            <span>▣ ${label}</span><strong data-amount="${index}">${yen(draft[index])}</strong>
          </button>` :
          `<div class="card bucket"><div>▣ ${label}<strong>${yen(allocations[index])}</strong></div>
            ${money(denominations(allocations[index]))}</div>`).join('')}
      </div>
      <div class="card bucket"><div>▣ のこり<strong id="remaining">${yen(editing ? unallocated(draft) : remaining())}</strong></div>${editing ? '' : money(denominations(remaining()))}</div>
      ${editing ? `<fieldset class="money-picker">
        <legend>お金をタップして金額を入力</legend>
        <div class="money-mode">
          <label><input type="radio" name="operation" value="1" checked> 足す</label>
          <label><input type="radio" name="operation" value="-1"> 引く</label>
        </div>
        <div class="denominations">${currency.map(value => `<button type="button" data-value="${value}" aria-label="${format.format(value)}円">
          ${moneyImage(value)}
        </button>`).join('')}</div>
        <p id="allocation-message" role="status" class="message"></p>
      </fieldset>` : ''}
    </form>
  </section>`;
}

function currentRoute() {
  return location.hash.slice(1) || 'home';
}

function render() {
  const route = currentRoute();
  const sections = {
    home, ledger,
    budget: () => budget(false),
    edit: () => budget(true),
    missions: () => '<section class="card records budget"><h1>ミッション</h1><p>いまはミッションがありません</p></section>'
  };
  screen.innerHTML = (Object.hasOwn(sections, route) ? sections[route] : home)();
  const selected = ['budget', 'edit'].includes(route) ? 'ledger' : route;
  for (const button of document.querySelectorAll('nav button')) {
    if (button.dataset.route === selected) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

const messages = {
  charge: ['チャージをおねがい', 'デモ画面です。チャージの操作を試せます。'],
  notifications: ['お知らせ', '新しいお知らせはありません。'],
  menu: ['メニュー', '下のメニューから画面を切りかえられます。']
};

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { route, action, filter: nextFilter } = button.dataset;
  if (route) location.hash = route;
  if (button.dataset.category !== undefined) {
    selectedCategory = Number(button.dataset.category);
    for (const category of screen.querySelectorAll('[data-category]')) {
      category.setAttribute('aria-pressed', String(category === button));
    }
    screen.querySelector('#allocation-message').textContent = '';
  }
  if (button.dataset.value !== undefined) changeAmount(Number(button.dataset.value));
  if (nextFilter) {
    filter = nextFilter;
    render();
    screen.querySelector(`[data-filter="${filter}"]`).focus();
  }
  if (action === 'expand') {
    expanded = !expanded;
    render();
    screen.querySelector('[data-action="expand"]').focus();
  }
  if (Object.hasOwn(messages, action)) {
    const [title, copy] = messages[action];
    document.querySelector('#dialog-title').textContent = title;
    document.querySelector('#dialog-copy').textContent = copy;
    dialog.showModal();
  }
});

screen.addEventListener('change', event => {
  if (event.target.id !== 'month') return;
  month = event.target.value;
  render();
  screen.querySelector('#month').focus();
});

function changeAmount(value) {
  const operation = Number(screen.querySelector('[name="operation"]:checked').value);
  const change = operation * value;
  const next = draft[selectedCategory] + change;
  const message = screen.querySelector('#allocation-message');
  if (next < 0 || change > unallocated(draft)) {
    message.textContent = next < 0 ? 'これ以上は引けません。' : 'のこりのお金が足りません。';
    return;
  }
  draft[selectedCategory] = next;
  screen.querySelector(`[data-amount="${selectedCategory}"]`).textContent = yen(next);
  screen.querySelector('#remaining').textContent = yen(unallocated(draft));
  message.textContent = `${categories[selectedCategory]}は${format.format(next)}円です。`;
}

function beginEditing() {
  draft = [...allocations];
  selectedCategory = 0;
}

screen.addEventListener('submit', event => {
  if (event.target.id !== 'allocation' || currentRoute() !== 'edit') return;
  event.preventDefault();
  allocations = [...draft];
  try {
    localStorage.setItem('ponpoko-allocations', JSON.stringify(allocations));
  } catch {
    // The current session can still use the updated amounts.
  }
  location.hash = 'budget';
});

window.addEventListener('hashchange', () => {
  if (currentRoute() === 'edit') beginEditing();
  render();
  window.scrollTo(0, 0);
  screen.focus();
});
if (currentRoute() === 'edit') beginEditing();
render();
