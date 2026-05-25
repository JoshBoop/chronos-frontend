// ════════════════════════════════════════
//  js/products.js  —  CHRONOS (Relojes)
// ════════════════════════════════════════

let currentFilters = { categoria:'', marca:'', minPrecio:'', maxPrecio:'', q:'', sort:'-createdAt', page:1 };
let totalPages = 1;
let wishlist   = JSON.parse(localStorage.getItem(WISH_KEY) || '[]');

// Emoji/símbolo según categoría de reloj
function getCategoryIcon(cat) {
  const map = {
    clasico:       '◇',
    deportivo:     '△',
    complicacion:  '○',
    limitado:      '◈',
    vintage:       '◁',
    buceo:         '▽',
    piloto:        '▷',
  };
  return map[cat] || '◻';
}

// ── Renderizar tarjeta de producto ─────────────
function renderProductCard(p) {
  const enWish = wishlist.includes(p._id || p.id);
  const specs  = p.especificaciones?.movimiento || p.especificaciones?.caja || '';
  return `
    <div class="product-card">
      ${renderBadge(p.badge)}
      <button class="product-wishlist ${enWish ? 'active' : ''}" onclick="toggleWishlist('${p.id || p._id}',this)" title="Favorito">
        ${enWish ? '♥' : '♡'}
      </button>
      <div class="product-img-wrap" onclick="showProductDetail('${p.id || p._id}')">
        ${p.imagen_principal
          ? `<img src="${p.imagen_principal}" alt="${p.nombre}"
               onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
          : ''}
        <div class="product-img-placeholder" style="${p.imagen_principal ? 'display:none' : ''}">
          ${getCategoryIcon(p.categoria)}
        </div>
      </div>
      <div class="product-info" onclick="showProductDetail('${p.id || p._id}')" style="cursor:pointer">
        <div class="product-brand">${p.marca}</div>
        <div class="product-name">${p.nombre}</div>
        <div class="product-ref">${p.especificaciones?.referencia || ''}</div>
        ${specs ? `<div class="product-specs"><span class="spec-chip">${specs}</span></div>` : ''}
        <div class="product-price-row">
          <span class="price">${formatPrice(p.precio)}</span>
          ${p.precio_antes ? `<span class="price-old">${formatPrice(p.precio_antes)}</span>` : ''}
        </div>
      </div>
      <div class="product-actions">
        <button class="btn btn-primary" style="flex:1" onclick="addToCart({
          id:'${p._id || p.id}',
          nombre:'${p.nombre.replace(/'/g,"\\'")}',
          marca:'${p.marca}',
          precio:${p.precio},
          imagen:'${p.imagen_principal || ''}',
          cat:'${p.categoria}'
        })">Agregar</button>
        <button class="btn btn-secondary btn-sm" onclick="showProductDetail('${p.id || p._id}')">Ver</button>
      </div>
    </div>`;
}

// ── Cargar catálogo ────────────────────────────
async function loadCatalog() {
  const container = document.getElementById('catalog-products');
  container.innerHTML = Array(6).fill('<div class="skeleton" style="height:380px"></div>').join('');

  try {
    const params = new URLSearchParams();
    if (currentFilters.categoria) params.set('categoria', currentFilters.categoria);
    if (currentFilters.marca)     params.set('marca',     currentFilters.marca);
    if (currentFilters.minPrecio) params.set('minPrecio', currentFilters.minPrecio);
    if (currentFilters.maxPrecio) params.set('maxPrecio', currentFilters.maxPrecio);
    if (currentFilters.q)         params.set('q',         currentFilters.q);
    params.set('sort',  currentFilters.sort);
    params.set('page',  currentFilters.page);
    params.set('limit', 12);

    const data = await api.get(`/products?${params}`);
    totalPages = data.totalPaginas || 1;

    const catLabels = {
      clasico:'Clásico', deportivo:'Deportivo', complicacion:'Complicaciones',
      limitado:'Ed. Limitada', vintage:'Vintage', buceo:'Buceo', piloto:'Piloto'
    };
    const catName = catLabels[currentFilters.categoria] || 'Toda la Colección';
    const titleEl = document.getElementById('catalog-title');
    const subEl   = document.getElementById('catalog-subtitle');
    if (titleEl) titleEl.innerHTML = `${catName === 'Toda la Colección' ? '' : ''}<span>${catName}</span>`;
    if (subEl)   subEl.textContent = `${data.total} pieza${data.total !== 1 ? 's' : ''} encontrada${data.total !== 1 ? 's' : ''}`;

    if (!data.productos || data.productos.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-state-icon">◻</div>
          <h3>Sin resultados</h3>
          <p>No encontramos relojes con esos filtros.</p>
          <button class="btn btn-secondary mt-2" onclick="resetFilters()">Ver toda la colección</button>
        </div>`;
    } else {
      container.innerHTML = data.productos.map(renderProductCard).join('');
    }
    renderPagination();
  } catch (err) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-state-icon">◻</div>
        <h3>Error al cargar</h3>
        <p>Verifica que el backend esté corriendo.</p>
        <button class="btn btn-secondary mt-2" onclick="loadCatalog()">Reintentar</button>
      </div>`;
  }
}

// ── Destacados en home ─────────────────────────
async function loadFeaturedProducts() {
  try {
    const data = await api.get('/products?badge=destacado&limit=4&sort=-vendidos');
    const el = document.getElementById('featured-products');
    if (el && data.productos) el.innerHTML = data.productos.map(renderProductCard).join('');
  } catch (_) {}
}

async function loadAccessories() {
  try {
    const data = await api.get('/products?badge=limitado&limit=4');
    const el = document.getElementById('accessories-products');
    if (el && data.productos) el.innerHTML = data.productos.map(renderProductCard).join('');
  } catch (_) {}
}

// ── Conteo de categorías ───────────────────────
async function loadCategoryCounts() {
  try {
    const data = await api.get('/categories');
    if (!data.categorias) return;
    data.categorias.forEach(cat => {
      const el = document.getElementById(`cat-count-${cat._id}`);
      if (el) el.textContent = `${cat.total} pieza${cat.total !== 1 ? 's' : ''}`;
    });
  } catch (_) {}
}

// ── Detalle de producto ────────────────────────
async function showProductDetail(id) {
  showPage('product');
  const container = document.getElementById('product-detail-content');
  container.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const data = await api.get(`/products/${id}`);
    const p    = data.producto;
    const specs = p.especificaciones || {};

    const specLabels = {
      movimiento:'Movimiento', referencia:'Referencia', caja:'Caja',
      diametro:'Diámetro', cristal:'Cristal', resistencia_agua:'Resistencia al agua',
      correa:'Correa', reserva_marcha:'Reserva de marcha', complicaciones:'Complicaciones',
      peso:'Peso', garantia:'Garantía', origen:'Origen',
    };

    const specRows = Object.entries(specs)
      .filter(([k, v]) => v && !Array.isArray(v) && specLabels[k])
      .map(([k, v]) => `
        <div class="spec-row">
          <div class="spec-key">${specLabels[k]}</div>
          <div class="spec-val">${v}</div>
        </div>`).join('');

    const colores = specs.colores || specs.color || [];

    container.innerHTML = `
      <div style="padding:.75rem 2.5rem;border-bottom:1px solid var(--border);background:var(--bg2)">
        <button class="btn btn-ghost btn-sm" onclick="showPage('catalog')">← Volver a la Colección</button>
      </div>
      <div class="product-detail-grid">
        <div class="product-gallery">
          ${p.imagen_principal
            ? `<img src="${p.imagen_principal}" alt="${p.nombre}"
                 style="max-height:420px;max-width:100%;object-fit:contain;"
                 onerror="this.style.display='none'">`
            : `<div style="font-size:5rem;color:var(--text-dim)">${getCategoryIcon(p.categoria)}</div>`}
        </div>
        <div style="display:flex;flex-direction:column;gap:1.5rem;padding:1rem 0">
          <div>
            <div style="font-size:.65rem;text-transform:uppercase;letter-spacing:.35em;color:var(--gold);margin-bottom:.5rem">${p.marca}</div>
            <h1 style="font-family:'Playfair Display',serif;font-size:2.4rem;font-weight:400;line-height:1.1;margin-bottom:.4rem">${p.nombre}</h1>
            <div style="font-size:.72rem;color:var(--text-dim);letter-spacing:.15em">${specs.referencia || ''}</div>
          </div>
          <div style="display:flex;align-items:baseline;gap:1rem">
            <span style="font-family:'Playfair Display',serif;font-size:2rem;color:var(--gold)">${formatPrice(p.precio)}</span>
            ${p.precio_antes ? `<span style="font-size:1rem;color:var(--text-dim);text-decoration:line-through">${formatPrice(p.precio_antes)}</span>` : ''}
          </div>
          <p style="color:var(--text-muted);line-height:1.85;font-size:.9rem;border-left:2px solid var(--gold-dk);padding-left:1.25rem">${p.descripcion || ''}</p>
          ${colores.length ? `
            <div>
              <div style="font-size:.67rem;text-transform:uppercase;letter-spacing:.2em;color:var(--text-dim);margin-bottom:.6rem">Disponible en</div>
              <div style="display:flex;flex-wrap:wrap;gap:.5rem">
                ${colores.map(c => `<span class="spec-chip">${c}</span>`).join('')}
              </div>
            </div>` : ''}
          <div style="font-size:.82rem;color:${p.stock > 0 ? 'var(--success)' : 'var(--error)'}">
            ${p.stock > 0 ? `✓ En stock (${p.stock} piezas disponibles)` : '✕ Agotado temporalmente'}
          </div>
          ${specRows ? `
            <div>
              <div style="font-size:.67rem;text-transform:uppercase;letter-spacing:.2em;color:var(--text-dim);margin-bottom:.75rem">Especificaciones Técnicas</div>
              <div class="spec-table">${specRows}</div>
            </div>` : ''}
          <div style="display:flex;gap:.75rem;flex-wrap:wrap">
            <button class="btn btn-primary btn-lg" style="flex:1"
              onclick="addToCart({id:'${p.id}',nombre:'${p.nombre.replace(/'/g,"\\'")}',marca:'${p.marca}',precio:${p.precio},imagen:'${p.imagen_principal||''}',cat:'${p.categoria}'})"
              ${p.stock === 0 ? 'disabled' : ''}>
              Agregar al Carrito
            </button>
            <button class="btn btn-secondary" onclick="toggleWishlist('${p.id}',this)">♡</button>
          </div>
        </div>
      </div>`;
  } catch (err) {
    container.innerHTML = '<div class="empty-state"><h3>Reloj no encontrado</h3></div>';
  }
}

// ── Filtros ────────────────────────────────────
function setFilter(key, value) {
  currentFilters[key] = value;
  currentFilters.page = 1;
  showPage('catalog');
}
function filterCategory(cat) {
  currentFilters.categoria = cat;
  currentFilters.page = 1;
  showPage('catalog');
}
function sortProducts(val) {
  const map = { 'price-asc':'precio', 'price-desc':'-precio', 'name-asc':'nombre', 'default':'-createdAt' };
  currentFilters.sort = map[val] || '-createdAt';
  currentFilters.page = 1;
  loadCatalog();
}
function resetFilters() {
  currentFilters = { categoria:'', marca:'', minPrecio:'', maxPrecio:'', q:'', sort:'-createdAt', page:1 };
  loadCatalog();
}
function doSearch() {
  currentFilters.q = document.getElementById('searchInput').value.trim();
  currentFilters.page = 1;
  showPage('catalog');
}
function handleSearch(e) { if (e.key === 'Enter') doSearch(); }

// ── Paginación ─────────────────────────────────
function renderPagination() {
  const el = document.getElementById('pagination');
  if (!el || totalPages <= 1) { if(el) el.innerHTML=''; return; }
  let html = '';
  if (currentFilters.page > 1)
    html += `<button class="page-btn" onclick="goToPage(${currentFilters.page-1})">← Anterior</button>`;
  for (let i = 1; i <= totalPages; i++)
    html += `<button class="page-btn ${i===currentFilters.page?'active':''}" onclick="goToPage(${i})">${i}</button>`;
  if (currentFilters.page < totalPages)
    html += `<button class="page-btn" onclick="goToPage(${currentFilters.page+1})">Siguiente →</button>`;
  el.innerHTML = html;
}
function goToPage(p) { currentFilters.page = p; loadCatalog(); window.scrollTo({top:0,behavior:'smooth'}); }

// ── Wishlist ───────────────────────────────────
async function toggleWishlist(id, btn) {
  const user = getCurrentUser();
  if (!user) { openModal('loginModal'); return; }
  const idx = wishlist.indexOf(id);
  if (idx > -1) { wishlist.splice(idx,1); if(btn){btn.textContent='♡';btn.classList.remove('active');} }
  else { wishlist.push(id); if(btn){btn.textContent='♥';btn.classList.add('active');} }
  localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  toast(idx > -1 ? 'Eliminado de favoritos' : '♥ Guardado en favoritos', idx > -1 ? 'warning' : 'success');
  try { await api.post(`/users/wishlist/${id}`, {}, true); } catch (_) {}
}
