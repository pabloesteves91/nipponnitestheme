// ── Warenkorb (Drawer) ────────────────────────────────────────────────────────
// Vertrag mit snippets/cart-drawer.liquid: #cart-drawer, #cart-backdrop, #cart-drawer-items,
// #cart-drawer-subtotal, #cart-drawer-cta, #cart-drawer-ship, [data-cart-count]

function openCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-backdrop');
  if (!drawer) return;
  drawer.classList.remove('translate-x-full');
  if (backdrop) backdrop.classList.remove('opacity-0', 'pointer-events-none');
  document.body.style.overflow = 'hidden';
}

function closeCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-backdrop');
  if (!drawer) return;
  drawer.classList.add('translate-x-full');
  if (backdrop) backdrop.classList.add('opacity-0', 'pointer-events-none');
  document.body.style.overflow = '';
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCartDrawer(); });

function formatMoney(cents) {
  const fmt = window.__moneyFormat || '{{amount}}';
  const amount = (cents / 100).toFixed(2);
  return fmt
    .replace('{{amount}}', amount)
    .replace('{{amount_no_decimals}}', Math.floor(cents / 100))
    .replace('{{amount_with_comma_separator}}', amount.replace('.', ','));
}

function escapeHTML(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Shopify vergibt nach Mengenänderungen neue Artikel-Schlüssel (z. B. wegen Rabatten),
// deshalb wird der Warenkorb nach jeder Änderung komplett neu gerendert.
async function cartUpdateItem(key, quantity) {
  try {
    const res = await fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: key, quantity: Math.max(0, quantity) })
    });
    if (!res.ok) console.warn('Cart change failed:', res.status);
  } catch (e) { console.error('Cart update failed:', e); }
  await refreshAndOpenCart();
}

function cartRemoveItem(key) {
  cartUpdateItem(key, 0);
}

document.addEventListener('cart:updated', openCartDrawer);

function shopifyImgUrl(url, width) {
  if (!url) return '';
  return url + (url.indexOf('?') > -1 ? '&' : '?') + 'width=' + width;
}

// Optionaler Gratisversand-Hinweis (Theme-Einstellung „Versand“)
window.nnRenderShipping = function (total) {
  const el = document.getElementById('cart-drawer-ship');
  const cfg = window.__nnShip || {};
  if (!el) return;
  if (!cfg.enabled || !cfg.threshold || total <= 0) { el.innerHTML = ''; return; }
  const rest = cfg.threshold - total;
  const pct = Math.min(100, Math.round(total / cfg.threshold * 100));
  el.innerHTML = '<div class="nn-ship"><span>' + (rest > 0
    ? 'Noch <b>' + formatMoney(rest) + '</b> bis zum Gratisversand'
    : '<b>Gratisversand</b> für diese Bestellung') + '</span><div class="nn-ship__bar"><i style="width:' + pct + '%"></i></div></div>';
};

function cartLineHTML(item) {
  const img = item.featured_image ? shopifyImgUrl(item.featured_image.url, 200) : '';
  const variant = (item.variant_title && item.variant_title !== 'Default Title')
    ? '<span class="nn-line__var">' + escapeHTML(item.variant_title) + '</span>' : '';
  const key = escapeHTML(item.key);
  return '<div class="nn-line" data-cart-item="' + key + '">'
    + '<a href="' + escapeHTML(item.url) + '" class="nn-line__img">' + (img ? '<img src="' + escapeHTML(img) + '" alt="' + escapeHTML(item.product_title) + '" loading="lazy">' : '') + '</a>'
    + '<div>'
    +   '<div class="nn-line__top"><div><a href="' + escapeHTML(item.url) + '" class="nn-line__title">' + escapeHTML(item.product_title) + '</a>' + variant + '</div>'
    +   '<span class="nn-line__price" data-item-price="' + key + '">' + formatMoney(item.final_line_price) + '</span></div>'
    +   '<div class="nn-line__bottom">'
    +     '<div class="nn-qty">'
    +       '<button type="button" onclick="cartUpdateItem(\'' + key + '\', ' + (item.quantity - 1) + ')" aria-label="Menge verringern">−</button>'
    +       '<span data-item-qty="' + key + '">' + item.quantity + '</span>'
    +       '<button type="button" onclick="cartUpdateItem(\'' + key + '\', ' + (item.quantity + 1) + ')" aria-label="Menge erhöhen">+</button>'
    +     '</div>'
    +     '<button type="button" class="nn-line__remove" onclick="cartRemoveItem(\'' + key + '\')">Entfernen</button>'
    +   '</div>'
    + '</div></div>';
}

function setCartCount(count) {
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = count;
    if (!el.hasAttribute('data-keep-visible')) el.hidden = count === 0;
  });
}

async function refreshAndOpenCart() {
  try {
    const res = await fetch('/cart.js');
    const cart = await res.json();
    setCartCount(cart.item_count);

    const subtotalEl = document.getElementById('cart-drawer-subtotal');
    if (subtotalEl) subtotalEl.textContent = formatMoney(cart.total_price);

    const itemsEl = document.getElementById('cart-drawer-items');
    if (itemsEl) {
      itemsEl.innerHTML = cart.item_count === 0
        ? '<div class="nn-drawer__empty"><p style="margin:0;font-size:15px;">Dein Warenkorb ist leer.</p><a href="/pages/shop" class="nn-btn nn-btn--ghost">Zum Shop</a></div>'
        : cart.items.map(cartLineHTML).join('');
    }

    const ctaEl = document.getElementById('cart-drawer-cta');
    if (ctaEl) ctaEl.innerHTML = cart.item_count > 0 ? '<a href="/checkout" class="nn-btn nn-btn--block">Zur Kasse</a>' : '';

    window.nnRenderShipping(cart.total_price);
  } catch (e) { console.error('Cart refresh failed:', e); }

  openCartDrawer();
}

async function updateCartCount() {
  try {
    const res = await fetch('/cart.js');
    const cart = await res.json();
    setCartCount(cart.item_count);
  } catch (e) {}
}
document.addEventListener('DOMContentLoaded', updateCartCount);

// ── Mobile Navigation ─────────────────────────────────────────────────────────
const menuBtn = document.getElementById('mobile-menu-btn');
const mobileNav = document.getElementById('mobile-nav');
if (menuBtn && mobileNav) {
  menuBtn.addEventListener('click', () => {
    const closed = mobileNav.classList.toggle('hidden');
    menuBtn.setAttribute('aria-expanded', String(!closed));
    menuBtn.textContent = closed ? 'Menü' : 'Schliessen';
  });
}

const dismissBtn = document.getElementById('dismiss-announcement');
const annBar = document.getElementById('announcement-bar');
if (dismissBtn && annBar) {
  dismissBtn.addEventListener('click', () => { annBar.style.display = 'none'; try { sessionStorage.setItem('ann-dismissed', '1'); } catch (_) {} });
  try { if (sessionStorage.getItem('ann-dismissed')) annBar.style.display = 'none'; } catch (_) {}
}

// ── In den Warenkorb (alle Formulare mit action="/cart/add") ─────────────────
document.addEventListener('submit', async (e) => {
  const form = e.target.closest('form[action="/cart/add"]');
  if (!form) return;
  e.preventDefault();
  const btn = form.querySelector('[type="submit"]');
  const orig = btn ? btn.textContent : '';
  if (btn) { btn.textContent = 'Wird hinzugefügt …'; btn.disabled = true; }
  try {
    const res = await fetch('/cart/add.js', { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (btn) { btn.textContent = err.description || 'Nicht verfügbar'; }
      setTimeout(() => { if (btn) { btn.textContent = orig; btn.disabled = false; } }, 2500);
      return;
    }
    await refreshAndOpenCart();
  } catch (_) {}
  if (btn) { btn.textContent = orig; btn.disabled = false; }
});

// ── Nach oben (mobil) ─────────────────────────────────────────────────────────
(function () {
  const btn = document.getElementById('scroll-top-btn');
  if (!btn) return;
  window.addEventListener('scroll', function () {
    const show = window.scrollY > 600 && !document.getElementById('nn-sticky');
    btn.classList.toggle('opacity-0', !show);
    btn.classList.toggle('pointer-events-none', !show);
  }, { passive: true });
})();
