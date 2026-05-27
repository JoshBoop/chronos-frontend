// ════════════════════════════════════════
//  js/cart.js  —  CHRONOS (carrito)
// ════════════════════════════════════════

let cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');

function saveCart() { localStorage.setItem(CART_KEY,JSON.stringify(cart)); updateCartUI(); }

function addToCart(product) {
  const idx=cart.findIndex(i=>i.id===product.id);
  if(idx>-1) cart[idx].qty=Math.min(cart[idx].qty+1,5);
  else cart.push({...product,qty:1});
  saveCart();
  toast(`${product.nombre} — agregado al carrito`);
  const b=document.getElementById('cartBadge');
  b.style.transform='scale(1.5)'; setTimeout(()=>b.style.transform='scale(1)',220);
}
function removeFromCart(id){ cart=cart.filter(i=>i.id!==id); saveCart(); toast('Reloj eliminado','warning'); }
function changeQty(id,delta){
  const item=cart.find(i=>i.id===id); if(!item) return;
  item.qty+=delta;
  if(item.qty<=0) removeFromCart(id); else saveCart();
}
function clearCart(){ cart=[]; saveCart(); }

function getCartTotals(){
  const subtotal=cart.reduce((s,i)=>s+i.precio*i.qty,0);
  const envio=subtotal>=10000?0:299;   // envío gratis en compras >$10,000
  const impuestos=Math.round(subtotal*0.16*100)/100;
  const total=subtotal+envio+impuestos;
  return {subtotal,envio,impuestos,total};
}

function toggleCart(){
  const s=document.getElementById('cartSidebar');
  const bg=document.getElementById('cartOverlayBg');
  const isOpen=s.classList.contains('open');
  s.classList.toggle('open');
  bg.style.display=isOpen?'none':'block';
  document.body.style.overflow=isOpen?'':'hidden';
}

function updateCartUI(){
  const badge=document.getElementById('cartBadge');
  const total=cart.reduce((s,i)=>s+i.qty,0);
  badge.textContent=total; badge.style.display=total>0?'flex':'none';

  const content=document.getElementById('cartContent');
  const footer=document.getElementById('cartFooter');

  if(cart.length===0){
    content.innerHTML=`
      <div class="cart-empty">
        <div class="cart-empty-icon"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" style="opacity:.35"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg></div>
        <p style="color:var(--text-muted);margin-bottom:1.5rem;font-size:.88rem">Tu carrito está vacío</p>
        <button class="btn btn-secondary btn-sm" onclick="toggleCart();showPage('catalog')">
          Explorar Colección
        </button>
      </div>`;
    footer.style.display='none';
    return;
  }

  content.innerHTML=cart.map(item=>`
    <div class="cart-item">
      <div class="cart-item-img">
        ${item.imagen
          ? `<img src="${item.imagen}" alt="${item.nombre}" onerror="this.style.display='none'">`
          : getCategoryIcon(item.cat||'clasico')}
      </div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.nombre}</div>
        <div class="cart-item-variant">${item.marca}</div>
        <div class="cart-item-price">${formatPrice(item.precio*item.qty)}</div>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="changeQty('${item.id}',-1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty('${item.id}',1)">+</button>
          <button class="cart-item-remove" onclick="removeFromCart('${item.id}')">Eliminar</button>
        </div>
      </div>
    </div>`).join('');

  const t=getCartTotals();
  document.getElementById('cartSubtotal').textContent=formatPrice(t.subtotal);
  document.getElementById('cartEnvio').textContent=t.envio===0?'Cortesía':formatPrice(t.envio);
  document.getElementById('cartTotal').textContent=formatPrice(t.total);
  footer.style.display='block';
}

function goToCheckout(){
  const user=getCurrentUser();
  const token=localStorage.getItem(TOKEN_KEY);
  if(!user||!token){ toggleCart(); toast('Inicia sesión para continuar','warning'); openModal('loginModal'); return; }
  if(cart.length===0){ toast('Tu carrito está vacío','warning'); return; }
  toggleCart(); showPage('checkout');
}

updateCartUI();
