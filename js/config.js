// ════════════════════════════════════════════════
//  js/config.js  —  CHRONOS Store  (Relojes)
// ════════════════════════════════════════════════

// ┌─────────────────────────────────────────────┐
// │  1. URL DE TU BACKEND EN RENDER             │
// │  Cámbiala cuando hagas deploy               │
// └─────────────────────────────────────────────┘
const API_BASE = 'https://chronos-store-api.onrender.com/api';

// ┌─────────────────────────────────────────────┐
// │  2. STRIPE PUBLISHABLE KEY                  │
// │  Cámbiala por tu clave real de Stripe       │
// └─────────────────────────────────────────────┘
const STRIPE_PK = 'pk_test_51TZfpFLKE5HVWJA2ARLXwTztmwf9EMFiUMrWpwkab4Rzv73lsRyxGv1eBO3u60PAdSgUUIbEp9r9FP9qiV6gEhGN00vzkCk306';

// Claves de localStorage
const TOKEN_KEY   = 'chronos_token';
const USER_KEY    = 'chronos_user';
const CART_KEY    = 'chronos_cart';
const WISH_KEY    = 'chronos_wishlist';

// ── Helpers de fetch ──────────────────────────
const api = {
  get: async (endpoint) => {
    const res  = await fetch(`${API_BASE}${endpoint}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error en la petición');
    return data;
  },
  getAuth: async (endpoint) => {
    const token = localStorage.getItem(TOKEN_KEY);
    const res   = await fetch(`${API_BASE}${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) { logout(); return; }
      throw new Error(data.error || 'Error en la petición');
    }
    return data;
  },
  post: async (endpoint, body, useAuth = false) => {
    const headers = { 'Content-Type': 'application/json' };
    if (useAuth) headers.Authorization = `Bearer ${localStorage.getItem(TOKEN_KEY)}`;
    const res  = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST', headers, body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error en la petición');
    return data;
  },
  put: async (endpoint, body) => {
    const token = localStorage.getItem(TOKEN_KEY);
    const res   = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error');
    return data;
  },
};

// ── Toast notifications ───────────────────────
function toast(message, type = 'success', duration = 3400) {
  const container = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${message}</span>`;
  container.appendChild(t);
  setTimeout(() => {
    t.style.animation = 'toastIn .28s ease reverse';
    setTimeout(() => t.remove(), 260);
  }, duration);
}

// ── Formateo de precio ────────────────────────
function formatPrice(price) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(price);
}

// ── Renderizar badge ──────────────────────────
function renderBadge(badge) {
  if (!badge) return '';
  const map    = { nuevo: 'badge-new', oferta: 'badge-sale', destacado: 'badge-hot', limitado: 'badge-limited' };
  const labels = { nuevo: 'NUEVO', oferta: 'OFERTA', destacado: 'SELECTED', limitado: 'ED. LIMITADA' };
  return `<span class="product-badge ${map[badge] || 'badge-new'}">${labels[badge] || badge.toUpperCase()}</span>`;
}

// ── Stars (rating) ────────────────────────────
function renderStars(rating) {
  const full = Math.floor(rating);
  return '★'.repeat(full) + '☆'.repeat(5 - full) +
    ` <span style="color:var(--text-dim);font-size:.75rem">(${rating})</span>`;
}
