// ════════════════════════════════════════
//  js/app.js  —  CHRONOS (rutas y cuenta)
// ════════════════════════════════════════

const PAGES=['home','catalog','product','checkout','account','wishlist'];

function showPage(page){
  PAGES.forEach(p=>{
    const el=document.getElementById(`page-${p}`);
    if(el) el.style.display=p===page?'block':'none';
  });
  document.querySelectorAll('.nav-link').forEach(l=>l.classList.remove('active'));
  window.scrollTo({top:0,behavior:'smooth'});

  if(page==='home')     { loadFeaturedProducts(); loadAccessories(); loadCategoryCounts(); }
  if(page==='catalog')  { loadCatalog(); }
  if(page==='checkout') {
    const u=getCurrentUser();
    if(!u){ openModal('loginModal'); showPage('home'); return; }
    loadCheckoutPage();
  }
  if(page==='account')  {
    const u=getCurrentUser();
    if(!u){ openModal('loginModal'); showPage('home'); return; }
    loadAccountSection('perfil');
  }
  if(page==='wishlist') { loadWishlistPage(); }
}

// ── Secciones de mi cuenta ─────────────────────
function loadAccountSection(tab){
  document.querySelectorAll('.account-nav-item').forEach(i=>i.classList.remove('active'));

  const u=getCurrentUser();
  const nameEl=document.getElementById('accName');
  const emailEl=document.getElementById('accEmail');
  if(nameEl)  nameEl.textContent=`${u?.nombre||''} ${u?.apellido||''}`.trim();
  if(emailEl) emailEl.textContent=u?.email||'';

  const content=document.getElementById('account-content');

  if(tab==='perfil'){
    content.innerHTML=`
      <div class="account-card">
        <div class="account-card-title">Mi Perfil</div>
        <div class="grid-2" style="margin-bottom:1rem">
          <div class="form-group">
            <label class="form-label">Nombre</label>
            <input type="text" class="form-input" id="prof-nombre" value="${u?.nombre||''}">
          </div>
          <div class="form-group">
            <label class="form-label">Apellido</label>
            <input type="text" class="form-input" id="prof-apellido" value="${u?.apellido||''}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input type="email" class="form-input" value="${u?.email||''}" disabled>
        </div>
        <div class="form-group">
          <label class="form-label">Teléfono</label>
          <input type="tel" class="form-input" id="prof-tel" value="${u?.telefono||''}" placeholder="+52 000 000 0000" maxlength="12" oninput="this.value=this.value.replace(/[^0-9]/g,'').slice(0,12)">
        </div>
        <button class="btn btn-primary" onclick="updateProfile()">Guardar cambios</button>
      </div>`;
  }

  if(tab==='pedidos'){
    content.innerHTML=`
      <div class="account-card">
        <div class="account-card-title">Mis Pedidos</div>
        <div id="orders-list"><div class="loading-spinner"></div></div>
      </div>`;
    loadOrders();
  }

  if(tab==='seguridad'){
    content.innerHTML=`
      <div class="account-card">
        <div class="account-card-title">Cambiar Contraseña</div>
        <div id="security-msg" style="display:none;padding:.75rem;margin-bottom:1rem;font-size:.83rem"></div>
        <div class="form-group">
          <label class="form-label">Contraseña actual</label>
          <input type="password" class="form-input" id="sec-current" placeholder="••••••••">
        </div>
        <div class="form-group">
          <label class="form-label">Nueva contraseña</label>
          <input type="password" class="form-input" id="sec-new" placeholder="Mín. 8 caracteres" oninput="checkPasswordStrength(this.value)">
          <div id="passwordStrength" style="height:2px;margin-top:.4rem;background:var(--border);transition:all .3s"></div>
          <div id="passwordStrengthText" class="form-hint"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Confirmar nueva contraseña</label>
          <input type="password" class="form-input" id="sec-confirm" placeholder="Repite la contraseña">
        </div>
        <button class="btn btn-primary" onclick="updatePassword()">Actualizar contraseña</button>
      </div>`;
  }
}

// ── Cargar pedidos ─────────────────────────────
async function loadOrders(){
  const el=document.getElementById('orders-list'); if(!el) return;
  try {
    const data=await api.getAuth('/orders/mis-ordenes');
    if(!data||!data.ordenes||data.ordenes.length===0){
      el.innerHTML=`
        <div class="empty-state">
          <div class="empty-state-icon">◻</div>
          <h3>Sin pedidos aún</h3>
          <p>Cuando compres un reloj aparecerá aquí.</p>
          <button class="btn btn-primary mt-2" onclick="showPage('catalog')">Explorar Colección</button>
        </div>`;
      return;
    }
    el.innerHTML=data.ordenes.map(o=>`
      <div style="border:1px solid var(--border);padding:1.25rem;margin-bottom:.75rem">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:.5rem;margin-bottom:.75rem">
          <div>
            <div style="font-family:'Playfair Display',serif;font-size:1rem">CHR-${o.id.slice(-8).toUpperCase()}</div>
            <div style="font-size:.72rem;color:var(--text-dim);margin-top:.15rem">
              ${new Date(o.created_at).toLocaleDateString('es-MX',{year:'numeric',month:'long',day:'numeric'})}
            </div>
          </div>
          <span class="order-status status-${o.estado}">${o.estado.toUpperCase()}</span>
          <div style="font-family:'Playfair Display',serif;color:var(--gold)">${formatPrice(o.total)}</div>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:.75rem">
          ${(o.order_items||[]).map(item=>`
            <div style="font-size:.8rem;color:var(--text-muted);margin-bottom:.2rem">
              · ${item.nombre} × ${item.cantidad} — ${formatPrice(item.precio*item.cantidad)}
            </div>`).join('')}
        </div>
      </div>`).join('');
  } catch(err){
    el.innerHTML=`<div class="empty-state"><div class="empty-state-icon">◻</div><h3>Error al cargar</h3><p>${err.message}</p></div>`;
  }
}

// ── Actualizar perfil ──────────────────────────
async function updateProfile(){
  try {
    const data=await api.put('/users/perfil',{
      nombre:  document.getElementById('prof-nombre').value,
      apellido:document.getElementById('prof-apellido').value,
      telefono:document.getElementById('prof-tel').value,
    });
    const u=getCurrentUser();
    saveSession(localStorage.getItem(TOKEN_KEY),{...u,...data.usuario});
    updateNavAuth(data.usuario);
    toast('Perfil actualizado');
  } catch(err){ toast(err.message,'error'); }
}

// ── Actualizar contraseña ──────────────────────
async function updatePassword(){
  const current=document.getElementById('sec-current')?.value;
  const newPass =document.getElementById('sec-new')?.value;
  const confirm =document.getElementById('sec-confirm')?.value;
  const msgDiv  =document.getElementById('security-msg');
  if(newPass!==confirm){ toast('Las contraseñas no coinciden','error'); return; }
  try {
    await api.put('/auth/update-password',{passwordActual:current,passwordNuevo:newPass});
    if(msgDiv){
      msgDiv.style.cssText='display:block;padding:.75rem;background:rgba(39,174,96,.08);border:1px solid var(--success);color:var(--success)';
      msgDiv.textContent='Contraseña actualizada exitosamente';
    }
    toast('Contraseña actualizada');
  } catch(err){ toast(err.message,'error'); }
}

// ── Wishlist ───────────────────────────────────
async function loadWishlistPage(){
  const el=document.getElementById('wishlist-products'); if(!el) return;
  if(wishlist.length===0){
    el.innerHTML=`<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-state-icon">♡</div>
      <h3>Sin favoritos aún</h3>
      <p>Agrega relojes a tus favoritos para verlos aquí.</p></div>`;
    return;
  }
  try {
    const results=await Promise.all(wishlist.map(id=>api.get(`/products/${id}`)));
    el.innerHTML=results.map(r=>renderProductCard(r.producto)).join('');
  } catch(_){
    el.innerHTML='<div style="grid-column:1/-1;text-align:center;color:var(--text-muted)">Error al cargar favoritos</div>';
  }
}
function openWishlist(){ showPage('wishlist'); }

// ── Navbar scroll ──────────────────────────────
window.addEventListener('scroll',()=>{
  document.getElementById('navbar')?.classList.toggle('scrolled',window.scrollY>20);
});

// ── INIT ───────────────────────────────────────
window.addEventListener('DOMContentLoaded',()=>{ initAuth(); showPage('home'); });
