// ===================== STATE =====================
let menuItems = JSON.parse(localStorage.getItem('rb_menu') || 'null') || getDefaultMenu();
let orders = JSON.parse(localStorage.getItem('rb_orders') || '[]');
let settings = JSON.parse(localStorage.getItem('rb_settings') || 'null') || {
  name: 'My Restaurant', address: '123 Food Street, City',
  phone: '+91 98765 43210', gstin: '', gst: 5, footer: 'Thank you for dining with us!'
};

let cart = [];
let payMode = 'Cash';
let billCounter = parseInt(localStorage.getItem('rb_billno') || '1000');
let editingItemId = null;
let activeCategory = 'All';
let currentBillOrder = null;

// ===================== DEFAULT MENU =====================
function getDefaultMenu() {
  return [
    { id: uid(), name: 'Butter Chicken', category: 'Main Course', price: 320, available: true },
    { id: uid(), name: 'Paneer Tikka', category: 'Starters', price: 280, available: true },
    { id: uid(), name: 'Dal Makhani', category: 'Main Course', price: 220, available: true },
    { id: uid(), name: 'Naan', category: 'Bread', price: 40, available: true },
    { id: uid(), name: 'Roti', category: 'Bread', price: 25, available: true },
    { id: uid(), name: 'Biryani', category: 'Main Course', price: 350, available: true },
    { id: uid(), name: 'Mango Lassi', category: 'Beverages', price: 120, available: true },
    { id: uid(), name: 'Masala Chai', category: 'Beverages', price: 60, available: true },
    { id: uid(), name: 'Gulab Jamun', category: 'Desserts', price: 100, available: true },
    { id: uid(), name: 'Ice Cream', category: 'Desserts', price: 150, available: true },
    { id: uid(), name: 'Veg Soup', category: 'Starters', price: 130, available: true },
    { id: uid(), name: 'Fried Rice', category: 'Main Course', price: 240, available: true },
  ];
}

function uid() { return Date.now().toString(36) + Math.random().toString(36).substr(2, 5); }

// ===================== INIT =====================
window.onload = () => {
  loadSettings();
  renderMenu();
  renderCart();
  renderOrders();
  renderMenuManager();
  renderDashboard();
  updateClock();
  setInterval(updateClock, 1000);
};

function updateClock() {
  const now = new Date();
  document.getElementById('timeDisplay').textContent =
    now.toLocaleDateString('en-IN') + '  ' + now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

// ===================== NAVIGATION =====================
function showPage(page, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  el.classList.add('active');
  const titles = { billing: 'New Order', orders: 'Order History', menu: 'Menu Manager', dashboard: 'Dashboard', settings: 'Settings' };
  document.getElementById('pageTitle').textContent = titles[page] || page;
  if (page === 'dashboard') renderDashboard();
  if (page === 'orders') renderOrders();
  if (page === 'menu') renderMenuManager();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('collapsed');
}

// ===================== MENU RENDERING =====================
function getCategories() {
  const cats = [...new Set(menuItems.map(i => i.category))];
  return ['All', ...cats];
}

function renderMenu() {
  const cats = getCategories();
  const tabsEl = document.getElementById('categoryTabs');
  tabsEl.innerHTML = cats.map(c =>
    `<div class="cat-tab ${c === activeCategory ? 'active' : ''}" onclick="setCategory('${c}')">${c}</div>`
  ).join('');
  filterMenu();
  updateCategoryDatalist();
}

function setCategory(cat) {
  activeCategory = cat;
  renderMenu();
}

function filterMenu() {
  const q = document.getElementById('menuSearch').value.toLowerCase();
  const grid = document.getElementById('menuGrid');
  const filtered = menuItems.filter(i => {
    const matchCat = activeCategory === 'All' || i.category === activeCategory;
    const matchQ = i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });
  grid.innerHTML = filtered.length ? filtered.map(item => `
    <div class="menu-card ${item.available ? '' : 'unavailable'}" onclick="addToCart('${item.id}')">
      <div class="add-btn">+</div>
      <div class="item-name">${item.name}</div>
      <div class="item-cat">${item.category}</div>
      <div class="item-price">₹${item.price}</div>
    </div>
  `).join('') : `<div style="grid-column:1/-1;text-align:center;color:#4a5568;padding:30px">No items found</div>`;
}

// ===================== CART =====================
function addToCart(id) {
  const item = menuItems.find(i => i.id === id);
  if (!item || !item.available) return;
  const existing = cart.find(c => c.id === id);
  if (existing) existing.qty++;
  else cart.push({ ...item, qty: 1 });
  renderCart();
  showToast(`${item.name} added`, 'success');
}

function updateQty(id, delta) {
  const idx = cart.findIndex(c => c.id === id);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(c => c.id !== id);
  renderCart();
}

function clearCart() {
  cart = [];
  document.getElementById('discountVal').value = 0;
  document.getElementById('tableSelect').value = '';
  updateTableBadge();
  renderCart();
}

function renderCart() {
  const el = document.getElementById('cartItems');
  if (cart.length === 0) {
    el.innerHTML = `<div class="empty-cart"><div class="empty-icon">🛒</div><p>No items added yet</p></div>`;
  } else {
    el.innerHTML = cart.map(c => `
      <div class="cart-item">
        <div class="cart-item-info">
          <div class="cart-item-name">${c.name}</div>
          <div class="cart-item-price">₹${c.price} × ${c.qty} = ₹${(c.price * c.qty).toFixed(2)}</div>
        </div>
        <div class="qty-control">
          <button class="qty-btn" onclick="updateQty('${c.id}',-1)">−</button>
          <span class="qty-val">${c.qty}</span>
          <button class="qty-btn" onclick="updateQty('${c.id}',1)">+</button>
        </div>
        <button class="remove-btn" onclick="removeFromCart('${c.id}')">✕</button>
      </div>
    `).join('');
  }
  document.getElementById('cartCountBadge').textContent = cart.reduce((a, c) => a + c.qty, 0);
  recalc();
}

function recalc() {
  const subtotal = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const discVal = parseFloat(document.getElementById('discountVal').value) || 0;
  const discType = document.getElementById('discountType').value;
  const discount = discType === 'pct' ? subtotal * discVal / 100 : Math.min(discVal, subtotal);
  const gstRate = parseFloat(settings.gst) || 5;
  const taxable = subtotal - discount;
  const tax = taxable * gstRate / 100;
  const total = taxable + tax;
  document.getElementById('subtotal').textContent = `₹${subtotal.toFixed(2)}`;
  document.getElementById('taxAmount').textContent = `₹${tax.toFixed(2)}`;
  document.getElementById('totalAmount').textContent = `₹${total.toFixed(2)}`;
}

function setPayMode(mode, btn) {
  payMode = mode;
  document.querySelectorAll('.pay-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function updateTableBadge() {
  document.getElementById('currentTableBadge').textContent = document.getElementById('tableSelect').value || '—';
}

// ===================== BILL GENERATION =====================
function generateBill() {
  if (cart.length === 0) { showToast('Add items to cart first', 'error'); return; }
  const table = document.getElementById('tableSelect').value || 'Takeaway';
  const subtotal = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const discVal = parseFloat(document.getElementById('discountVal').value) || 0;
  const discType = document.getElementById('discountType').value;
  const discount = discType === 'pct' ? subtotal * discVal / 100 : Math.min(discVal, subtotal);
  const gstRate = parseFloat(settings.gst) || 5;
  const taxable = subtotal - discount;
  const tax = taxable * gstRate / 100;
  const total = taxable + tax;
  const now = new Date();

  currentBillOrder = {
    id: uid(), billNo: ++billCounter, table, items: JSON.parse(JSON.stringify(cart)),
    subtotal, discount, discVal, discType, tax, gstRate, total, payment: payMode,
    date: now.toLocaleDateString('en-IN'), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    timestamp: now.toISOString()
  };

  localStorage.setItem('rb_billno', billCounter);
  populateBillModal(currentBillOrder);
  document.getElementById('billModal').classList.add('open');
}

function populateBillModal(o) {
  document.getElementById('bill-res-name').textContent = settings.name;
  document.getElementById('bill-res-address').textContent = settings.address;
  document.getElementById('bill-res-phone').textContent = settings.phone;
  document.getElementById('bill-res-gstin').textContent = settings.gstin ? `GSTIN: ${settings.gstin}` : '';
  document.getElementById('bill-no').textContent = '#' + o.billNo;
  document.getElementById('bill-date').textContent = `${o.date} ${o.time}`;
  document.getElementById('bill-table').textContent = o.table;
  document.getElementById('bill-payment').textContent = o.payment;
  document.getElementById('bill-items-body').innerHTML = o.items.map(i =>
    `<tr><td>${i.name}</td><td>${i.qty}</td><td>₹${i.price}</td><td>₹${(i.price*i.qty).toFixed(2)}</td></tr>`
  ).join('');
  document.getElementById('bill-subtotal').textContent = `₹${o.subtotal.toFixed(2)}`;
  const discLabel = o.discType === 'pct' ? `Discount (${o.discVal}%)` : `Discount (₹${o.discVal})`;
  document.getElementById('bill-disc-label').textContent = discLabel;
  document.getElementById('bill-discount').textContent = `-₹${o.discount.toFixed(2)}`;
  document.getElementById('bill-tax-label').textContent = `GST (${o.gstRate}%)`;
  document.getElementById('bill-tax').textContent = `₹${o.tax.toFixed(2)}`;
  document.getElementById('bill-total').textContent = `₹${o.total.toFixed(2)}`;
  document.getElementById('bill-footer-msg').textContent = settings.footer;
}

function printBill() { window.print(); }

function saveBillAndClose() {
  if (!currentBillOrder) return;
  orders.unshift(currentBillOrder);
  localStorage.setItem('rb_orders', JSON.stringify(orders));
  closeModal('billModal');
  clearCart();
  showToast(`Bill #${currentBillOrder.billNo} saved!`, 'success');
  currentBillOrder = null;
}

function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ===================== ORDERS PAGE =====================
function renderOrders() {
  const tbody = document.getElementById('ordersBody');
  const empty = document.getElementById('ordersEmpty');
  const q = (document.getElementById('orderSearch')?.value || '').toLowerCase();
  const filtered = orders.filter(o =>
    String(o.billNo).includes(q) || o.table.toLowerCase().includes(q) || o.payment.toLowerCase().includes(q)
  );
  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    tbody.innerHTML = filtered.map(o => `
      <tr>
        <td><strong>#${o.billNo}</strong></td>
        <td>${o.table}</td>
        <td>${o.items.map(i => `${i.name}×${i.qty}`).join(', ')}</td>
        <td>₹${o.subtotal.toFixed(2)}</td>
        <td>₹${o.discount.toFixed(2)}</td>
        <td>₹${o.tax.toFixed(2)}</td>
        <td><strong>₹${o.total.toFixed(2)}</strong></td>
        <td>${o.payment}</td>
        <td>${o.date} ${o.time}</td>
        <td>
          <button class="action-btn view" onclick="viewOrder('${o.id}')">🧾 View</button>
          <button class="action-btn del" onclick="deleteOrder('${o.id}')">🗑️</button>
        </td>
      </tr>
    `).join('');
  }
}

function filterOrders() { renderOrders(); }

function viewOrder(id) {
  const o = orders.find(x => x.id === id);
  if (!o) return;
  populateBillModal(o);
  document.getElementById('billModal').classList.add('open');
  // Hide save button when viewing old bill
  document.querySelectorAll('.btn-success').forEach(b => b.style.display = 'none');
  setTimeout(() => document.querySelectorAll('.btn-success').forEach(b => b.style.display = ''), 100);
}

function deleteOrder(id) {
  if (!confirm('Delete this bill?')) return;
  orders = orders.filter(o => o.id !== id);
  localStorage.setItem('rb_orders', JSON.stringify(orders));
  renderOrders();
  showToast('Bill deleted', 'error');
}

function exportCSV() {
  if (orders.length === 0) { showToast('No orders to export', 'error'); return; }
  const headers = ['Bill#', 'Table', 'Items', 'Subtotal', 'Discount', 'Tax', 'Total', 'Payment', 'Date', 'Time'];
  const rows = orders.map(o => [
    o.billNo, o.table,
    o.items.map(i => `${i.name}x${i.qty}`).join(' | '),
    o.subtotal.toFixed(2), o.discount.toFixed(2), o.tax.toFixed(2), o.total.toFixed(2),
    o.payment, o.date, o.time
  ]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `RestoBill_Orders_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  showToast('CSV exported!', 'success');
}

// ===================== MENU MANAGER =====================
function renderMenuManager() {
  const tbody = document.getElementById('menuBody');
  tbody.innerHTML = menuItems.map((item, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td><strong>${item.name}</strong></td>
      <td>${item.category}</td>
      <td>₹${item.price}</td>
      <td>
        <label class="toggle-switch">
          <input type="checkbox" ${item.available ? 'checked' : ''} onchange="toggleAvailable('${item.id}',this.checked)"/>
          <span class="toggle-slider"></span>
        </label>
      </td>
      <td>
        <button class="action-btn view" onclick="openItemModal('${item.id}')">✏️ Edit</button>
        <button class="action-btn del" onclick="deleteItem('${item.id}')">🗑️</button>
      </td>
    </tr>
  `).join('');
  updateCategoryDatalist();
}

function toggleAvailable(id, val) {
  const item = menuItems.find(i => i.id === id);
  if (item) { item.available = val; saveMenu(); renderMenu(); }
}

function deleteItem(id) {
  if (!confirm('Delete this menu item?')) return;
  menuItems = menuItems.filter(i => i.id !== id);
  saveMenu(); renderMenu(); renderMenuManager();
  showToast('Item deleted', 'error');
}

function openItemModal(id) {
  editingItemId = id || null;
  document.getElementById('itemModalTitle').textContent = id ? 'Edit Menu Item' : 'Add Menu Item';
  if (id) {
    const item = menuItems.find(i => i.id === id);
    document.getElementById('item-name').value = item.name;
    document.getElementById('item-category').value = item.category;
    document.getElementById('item-price').value = item.price;
    document.getElementById('item-available').checked = item.available;
  } else {
    document.getElementById('item-name').value = '';
    document.getElementById('item-category').value = '';
    document.getElementById('item-price').value = '';
    document.getElementById('item-available').checked = true;
  }
  document.getElementById('itemModal').classList.add('open');
}

function saveItem() {
  const name = document.getElementById('item-name').value.trim();
  const category = document.getElementById('item-category').value.trim();
  const price = parseFloat(document.getElementById('item-price').value);
  const available = document.getElementById('item-available').checked;
  if (!name || !category || isNaN(price) || price < 0) { showToast('Fill all fields correctly', 'error'); return; }
  if (editingItemId) {
    const item = menuItems.find(i => i.id === editingItemId);
    Object.assign(item, { name, category, price, available });
  } else {
    menuItems.push({ id: uid(), name, category, price, available });
  }
  saveMenu(); renderMenu(); renderMenuManager();
  closeModal('itemModal');
  showToast(editingItemId ? 'Item updated!' : 'Item added!', 'success');
}

function saveMenu() { localStorage.setItem('rb_menu', JSON.stringify(menuItems)); }

function updateCategoryDatalist() {
  const cats = [...new Set(menuItems.map(i => i.category))];
  document.getElementById('categoryList').innerHTML = cats.map(c => `<option value="${c}"/>`).join('');
}

// ===================== DASHBOARD =====================
function renderDashboard() {
  const today = new Date().toLocaleDateString('en-IN');
  const todayOrders = orders.filter(o => o.date === today);
  const revenue = todayOrders.reduce((a, o) => a + o.total, 0);
  const avg = todayOrders.length ? revenue / todayOrders.length : 0;

  // Top item today
  const itemCount = {};
  todayOrders.forEach(o => o.items.forEach(i => { itemCount[i.name] = (itemCount[i.name] || 0) + i.qty; }));
  const topEntry = Object.entries(itemCount).sort((a, b) => b[1] - a[1])[0];

  document.getElementById('stat-revenue').textContent = `₹${revenue.toFixed(0)}`;
  document.getElementById('stat-orders').textContent = todayOrders.length;
  document.getElementById('stat-avg').textContent = `₹${avg.toFixed(0)}`;
  document.getElementById('stat-top').textContent = topEntry ? `${topEntry[0]} (${topEntry[1]})` : '—';

  // Recent orders
  const recentEl = document.getElementById('recentOrdersList');
  const recent = orders.slice(0, 6);
  recentEl.innerHTML = recent.length ? recent.map(o => `
    <div class="recent-item">
      <div class="ri-left">#${o.billNo} · ${o.table}</div>
      <div class="ri-right">₹${o.total.toFixed(2)}</div>
    </div>
  `).join('') : '<div style="color:#4a5568;font-size:.82rem">No orders yet</div>';

  // Top items all time
  const allItemCount = {};
  orders.forEach(o => o.items.forEach(i => { allItemCount[i.name] = (allItemCount[i.name] || 0) + i.qty; }));
  const topItems = Object.entries(allItemCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const topEl = document.getElementById('topItemsList');
  topEl.innerHTML = topItems.length ? topItems.map(([name, qty]) => `
    <div class="top-item">
      <span class="ti-name">${name}</span>
      <span class="ti-qty">${qty} sold</span>
    </div>
  `).join('') : '<div style="color:#4a5568;font-size:.82rem">No data yet</div>';
}

// ===================== SETTINGS =====================
function loadSettings() {
  document.getElementById('set-name').value = settings.name;
  document.getElementById('set-address').value = settings.address;
  document.getElementById('set-phone').value = settings.phone;
  document.getElementById('set-gstin').value = settings.gstin;
  document.getElementById('set-gst').value = settings.gst;
  document.getElementById('set-footer').value = settings.footer;
}

function saveSettings() {
  settings.name = document.getElementById('set-name').value.trim() || 'My Restaurant';
  settings.address = document.getElementById('set-address').value.trim();
  settings.phone = document.getElementById('set-phone').value.trim();
  settings.gstin = document.getElementById('set-gstin').value.trim();
  settings.gst = parseFloat(document.getElementById('set-gst').value) || 5;
  settings.footer = document.getElementById('set-footer').value.trim() || 'Thank you for dining with us!';
  localStorage.setItem('rb_settings', JSON.stringify(settings));
  showToast('Settings saved!', 'success');
  recalc();
}

// ===================== TOAST =====================
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2500);
}
