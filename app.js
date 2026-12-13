(() => {
  const categories = [
    { name: 'Food & drink', color: '#e9a46f', icon: '☕', tint: '#fbf0e7' },
    { name: 'Transport', color: '#78a5d3', icon: '↗', tint: '#edf4fa' },
    { name: 'Shopping', color: '#a58ad6', icon: '◇', tint: '#f3effa' },
    { name: 'Bills', color: '#6eaa83', icon: '⌂', tint: '#edf5ef' },
    { name: 'Health', color: '#df7e79', icon: '♡', tint: '#fbefed' },
    { name: 'Entertainment', color: '#d4b657', icon: '✦', tint: '#f8f4e8' },
    { name: 'Other', color: '#9ca6a0', icon: '•', tint: '#f0f2f0' }
  ];
  const STORAGE_KEY = 'mint-expenses-v1';
  const today = new Date();
  const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const shiftDay = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return isoDate(d); };
  const sample = [
    ['Coffee & pastry', 'Food & drink', 8.50, -1], ['Weekly groceries', 'Food & drink', 64.28, -2],
    ['Metro card', 'Transport', 25.00, -3], ['New headphones', 'Shopping', 89.99, -5],
    ['Electricity bill', 'Bills', 74.60, -7], ['Yoga class', 'Health', 18.00, -9],
    ['Dinner with friends', 'Food & drink', 42.75, -3], ['Movie tickets', 'Entertainment', 31.00, -4],
    ['Ride share', 'Transport', 16.40, -6], ['Pharmacy', 'Health', 12.35, -8],
    ['Home supplies', 'Shopping', 37.90, -9], ['Internet plan', 'Bills', 49.00, -10]
  ].map((x, i) => ({ id: `demo-${i}`, name: x[0], category: x[1], amount: x[2], date: shiftDay(x[3]) }));
  let expenses;
  try { expenses = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (_) { expenses = null; }
  if (!Array.isArray(expenses)) { expenses = sample; save(); }
  let selectedMonth = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`;
  let toastTimer;
  const $ = (id) => document.getElementById(id);
  const money = (value, digits = 2) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  const cat = (name) => categories.find(c => c.name === name) || categories[categories.length - 1];
  const monthOf = (date) => date.slice(0, 7);
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses)); }
  function seedFilters() {
    $('todayLabel').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(today);
    const monthSelect = $('monthSelect');
    for (let i = 0; i < 12; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      const opt = document.createElement('option'); opt.value = val; opt.textContent = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(d); monthSelect.append(opt);
    }
    monthSelect.value = selectedMonth;
    categories.forEach(c => {
      const option = document.createElement('option'); option.value = c.name; option.textContent = c.name; $('categoryFilter').append(option);
      const formOption = option.cloneNode(true); $('expenseCategory').append(formOption);
      const link = document.createElement('button'); link.className = 'cat-link'; link.type = 'button'; link.dataset.category = c.name;
      link.innerHTML = `<span class="cat-dot" style="--cat:${c.color}"></span>${c.name}`;
      link.addEventListener('click', () => { $('categoryFilter').value = $('categoryFilter').value === c.name ? 'all' : c.name; renderTable(); });
      $('categoryNav').append(link);
    });
    $('expenseDate').value = isoDate(today);
    $('expenseDate').max = isoDate(today);
  }
  function currentMonthExpenses() { return expenses.filter(e => monthOf(e.date) === selectedMonth); }
  function renderSummary() {
    const list = currentMonthExpenses(), total = list.reduce((a,e) => a + Number(e.amount), 0);
    const [year, month] = selectedMonth.split('-').map(Number);
    const isCurrent = year === today.getFullYear() && month === today.getMonth()+1;
    const daysElapsed = isCurrent ? today.getDate() : new Date(year, month, 0).getDate();
    const budget = 2500, remaining = Math.max(0, budget - total), pct = Math.min(100, total / budget * 100);
    $('monthTitle').textContent = isCurrent ? 'This month' : new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(year, month-1, 1));
    $('totalSpent').textContent = money(total); $('monthCount').textContent = `${list.length} ${list.length === 1 ? 'expense' : 'expenses'}`;
    $('budgetValue').textContent = money(budget); $('budgetRemaining').textContent = total > budget ? `${money(total-budget)} over budget` : `${money(remaining)} left`;
    $('budgetPercent').textContent = `${Math.round(pct)}% used`; $('budgetBar').style.width = `${pct}%`;
    $('dailyAverage').textContent = money(daysElapsed ? total / daysElapsed : 0); $('averageDays').textContent = `${daysElapsed} ${daysElapsed === 1 ? 'day' : 'days'}`;
    $('categoryTotal').textContent = money(total, 0);
    const totals = categories.map(c => ({ ...c, total: list.filter(e => e.category === c.name).reduce((a,e) => a + Number(e.amount), 0) })).filter(c => c.total > 0).sort((a,b) => b.total-a.total);
    let offset = 0;
    const slices = totals.map(c => { const start = offset; offset += total ? c.total/total*100 : 0; return `${c.color} ${start}% ${offset}%`; });
    $('donut').style.background = slices.length ? `conic-gradient(${slices.join(',')})` : 'conic-gradient(#e8ece8 0 100%)';
    $('categoryLegend').innerHTML = totals.length ? totals.slice(0,5).map(c => `<div class="legend-row"><i class="cat-dot" style="--cat:${c.color}"></i><span>${c.name}</span><strong>${Math.round(c.total/total*100)}%</strong></div>`).join('') : '<div class="legend-row">No spending yet</div>';
    renderChart(list, year, month);
  }
  function renderChart(list, year, month) {
    const maxDay = new Date(year, month, 0).getDate();
    const values = Array.from({ length: maxDay }, (_,i) => list.filter(e => Number(e.date.slice(8)) === i+1).reduce((a,e) => a+Number(e.amount),0));
    const max = Math.max(20, ...values);
    $('yLabels').innerHTML = [max, max*.66, max*.33, 0].map(v => `<span>${money(v,0)}</span>`).join('');
    $('chartBars').innerHTML = values.map((v,i) => `<div class="bar-group"><div class="bar" style="--height:${v ? Math.max(3,v/max*100) : 0}%" title="${i+1}: ${money(v)}"></div></div>`).join('');
    const labels = [1, Math.ceil(maxDay/4), Math.ceil(maxDay/2), Math.ceil(maxDay*3/4), maxDay].filter((v,i,a) => a.indexOf(v)===i);
    $('xLabels').innerHTML = labels.map(d => `<span>${d}</span>`).join('');
  }
  function renderTable() {
    const term = $('searchInput').value.trim().toLowerCase(), category = $('categoryFilter').value;
    document.querySelectorAll('.cat-link').forEach(el => el.classList.toggle('selected', el.dataset.category === category));
    const list = currentMonthExpenses().filter(e => (category === 'all' || e.category === category) && (!term || `${e.name} ${e.category}`.toLowerCase().includes(term))).sort((a,b) => b.date.localeCompare(a.date));
    $('expenseRows').innerHTML = list.map(e => {
      const c = cat(e.category), date = new Date(`${e.date}T12:00:00`);
      return `<tr class="expense-row"><td><div class="expense-title"><span class="expense-icon" style="--tint:${c.tint};--tone:${c.color}">${c.icon}</span>${escapeHTML(e.name)}</div></td><td><span class="category-badge" style="--tint:${c.tint};--tone:${c.color}"><i class="cat-dot" style="--cat:${c.color}"></i>${escapeHTML(e.category)}</span></td><td>${new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'}).format(date)}</td><td class="amount">${money(Number(e.amount))}</td><td><button class="delete-button" data-id="${escapeHTML(e.id)}" aria-label="Delete ${escapeHTML(e.name)}" title="Delete expense">×</button></td></tr>`;
    }).join('');
    $('expenseRows').querySelectorAll('.delete-button').forEach(button => button.addEventListener('click', () => deleteExpense(button.dataset.id)));
    $('emptyState').hidden = list.length > 0; $('resultCount').textContent = `Showing ${list.length} ${list.length === 1 ? 'expense' : 'expenses'}`;
  }
  function escapeHTML(value) { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
  function notify(message) { const toast = $('toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2200); }
  function render() { renderSummary(); renderTable(); }
  function deleteExpense(id) { const old = expenses.length; expenses = expenses.filter(e => e.id !== id); if (expenses.length !== old) { save(); render(); notify('Expense deleted'); } }
  $('monthSelect').addEventListener('change', e => { selectedMonth = e.target.value; render(); });
  $('categoryFilter').addEventListener('change', renderTable);
  $('searchInput').addEventListener('input', renderTable);
  $('clearFilters').addEventListener('click', () => { $('searchInput').value = ''; $('categoryFilter').value = 'all'; renderTable(); });
  $('allCategoriesBtn').addEventListener('click', () => { $('categoryFilter').value = 'all'; renderTable(); });
  $('addExpenseBtn').addEventListener('click', () => $('expenseDialog').showModal());
  $('closeDialog').addEventListener('click', () => $('expenseDialog').close());
  $('cancelDialog').addEventListener('click', () => $('expenseDialog').close());
  $('expenseDialog').addEventListener('click', e => { if (e.target === $('expenseDialog')) $('expenseDialog').close(); });
  $('expenseForm').addEventListener('submit', e => {
    e.preventDefault(); const form = e.currentTarget;
    const entry = { id: (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`), name: $('expenseName').value.trim(), category: $('expenseCategory').value, amount: Number($('expenseAmount').value), date: $('expenseDate').value };
    if (!entry.name || !Number.isFinite(entry.amount) || entry.amount <= 0 || !entry.date) return;
    expenses.push(entry); save(); form.reset(); $('expenseDate').value = isoDate(today); $('expenseDialog').close(); selectedMonth = monthOf(entry.date); $('monthSelect').value = selectedMonth;
    if (![...$('monthSelect').options].some(o => o.value === selectedMonth)) { const d = new Date(`${selectedMonth}-01T12:00:00`), opt = document.createElement('option'); opt.value = selectedMonth; opt.textContent = new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(d); $('monthSelect').add(opt, 0); $('monthSelect').value = selectedMonth; }
    render(); notify('Expense added');
  });
  seedFilters(); render();
})();
