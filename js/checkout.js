// ════════════════════════════════════════
//  js/checkout.js  —  CHRONOS (pagos)
// ════════════════════════════════════════

let stripeInstance=null, stripeElements=null, cardElement=null;

function initStripe(){
  if(!stripeInstance && typeof Stripe!=='undefined'){
    stripeInstance=Stripe(STRIPE_PK);
  }
}

function loadCheckoutPage(){
  initStripe();
  const user=getCurrentUser();
  if(user){
    const n=document.getElementById('ship-nombre'); if(n) n.value=`${user.nombre} ${user.apellido||''}`.trim();
  }

  // Items en el resumen
  const container=document.getElementById('checkout-items');
  if(container){
    container.innerHTML=cart.map(item=>`
      <div class="order-item">
        <div class="order-item-img">
          ${item.imagen
            ? `<img src="${item.imagen}" alt="${item.nombre}" onerror="this.style.display='none'">`
            : getCategoryIcon(item.cat||'clasico')}
        </div>
        <div class="order-item-name">${item.nombre}<br><span style="color:var(--text-dim);font-size:.72rem">× ${item.qty}</span></div>
        <div class="order-item-price">${formatPrice(item.precio*item.qty)}</div>
      </div>`).join('');
  }

  // Totales
  const t=getCartTotals();
  document.getElementById('co-subtotal').textContent=formatPrice(t.subtotal);
  document.getElementById('co-envio').textContent=t.envio===0?'Cortesía':formatPrice(t.envio);
  document.getElementById('co-iva').textContent=formatPrice(t.impuestos);
  document.getElementById('co-total').textContent=formatPrice(t.total);

  // Montar Stripe Elements
  if(stripeInstance){
    const appearance={
      theme:'night',
      variables:{
        colorPrimary:'#c9a84c',
        colorBackground:'#1a1714',
        colorText:'#ede8df',
        colorDanger:'#c0392b',
        fontFamily:'Inter, system-ui, sans-serif',
        borderRadius:'0px',
      }
    };
    stripeElements=stripeInstance.elements({appearance});
    cardElement=stripeElements.create('card',{hidePostalCode:true});
    const mountEl=document.getElementById('stripe-card-element');
    if(mountEl){ mountEl.innerHTML=''; cardElement.mount('#stripe-card-element'); }
    cardElement.on('change',e=>{
      const errDiv=document.getElementById('stripe-card-error');
      if(errDiv) errDiv.textContent=e.error?e.error.message:'';
    });
  } else {
    const el=document.getElementById('stripe-card-element');
    if(el) el.innerHTML='<p style="color:var(--warning);font-size:.82rem">⚠ Configura STRIPE_PK en js/config.js</p>';
  }
}

// ── Procesar pago ──────────────────────────────
async function procesarPago(){
  const btn=document.getElementById('payBtn');
  const token=localStorage.getItem(TOKEN_KEY);
  if(!token){ toast('Inicia sesión para comprar','warning'); openModal('loginModal'); return; }

  // Validar campos de envío
  const campos=[
    {id:'ship-nombre',label:'Nombre'},
    {id:'ship-calle', label:'Dirección'},
    {id:'ship-ciudad',label:'Ciudad'},
    {id:'ship-estado',label:'Estado'},
    {id:'ship-cp',    label:'Código Postal'},
  ];
  for(const c of campos){
    const el=document.getElementById(c.id);
    if(!el||!el.value.trim()){ toast(`Campo "${c.label}" es obligatorio`,'error'); return; }
  }

  if(!stripeInstance||!cardElement){ toast('Error con Stripe. Verifica tu clave pública.','error'); return; }

  btn.disabled=true; btn.textContent='Procesando...';

  try {
    const direccionEnvio={
      calle: document.getElementById('ship-calle').value.trim(),
      ciudad:document.getElementById('ship-ciudad').value.trim(),
      estado:document.getElementById('ship-estado').value.trim(),
      cp:    document.getElementById('ship-cp').value.trim(),
    };
    const itemsCarrito=cart.map(i=>({productoId:i.id,nombre:i.nombre,cantidad:i.qty}));

    // 1. Crear PaymentIntent en el backend
    const response=await fetch(`${API_BASE}/payments/create-payment-intent`,{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},
      body:JSON.stringify({items:itemsCarrito,direccionEnvio}),
    });
    const data=await response.json();
    if(!response.ok){ toast(data.error||'Error al procesar','error'); return; }

    const {clientSecret,orderId}=data;

    // 2. Confirmar pago con Stripe.js
    const cardName=document.getElementById('card-name')?.value||'Cliente CHRONOS';
    const {paymentIntent,error}=await stripeInstance.confirmCardPayment(clientSecret,{
      payment_method:{card:cardElement,billing_details:{name:cardName}},
    });

    if(error){
      document.getElementById('stripe-card-error').textContent=error.message;
      toast(error.message,'error');
      return;
    }

    if(paymentIntent.status==='succeeded'){
      // 3. Confirmar en el backend
      await fetch(`${API_BASE}/payments/confirmar`,{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},
        body:JSON.stringify({paymentIntentId:paymentIntent.id,orderId}),
      });
      clearCart();
      showSuccessPage(orderId);
    }
  } catch(err){
    toast(err.message,'error');
  } finally{
    btn.disabled=false; btn.textContent='Confirmar Pedido';
  }
}

// ── Página de éxito ────────────────────────────
function showSuccessPage(orderId){
  showPage('home');
  const overlay=document.createElement('div');
  overlay.className='overlay active';
  overlay.innerHTML=`
    <div class="modal" style="text-align:center;max-width:420px">
      <div style="font-family:'Playfair Display',serif;font-size:3rem;color:var(--gold);margin-bottom:1rem">◈</div>
      <div class="modal-title">Pedido Confirmado</div>
      <div class="modal-subtitle">Tu reloj está siendo preparado con el máximo cuidado</div>
      <p style="color:var(--text-muted);font-size:.83rem;margin-bottom:1.75rem;line-height:1.7">
        Recibirás un email de confirmación con los detalles de envío.<br>
        Número de orden: <strong style="color:var(--gold)">CHR-${orderId?.slice(-8).toUpperCase()}</strong>
      </p>
      <button class="btn btn-primary btn-full" onclick="this.closest('.overlay').remove();showPage('account')">
        Ver mis pedidos
      </button>
      <button class="btn btn-ghost btn-full mt-1" onclick="this.closest('.overlay').remove()">
        Seguir explorando
      </button>
    </div>`;
  document.body.appendChild(overlay);
}
