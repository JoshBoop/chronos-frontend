// ════════════════════════════════════════
//  js/auth.js  —  CHRONOS (autenticación)
// ════════════════════════════════════════

function openModal(id)  { document.getElementById(id).classList.add('active'); document.body.style.overflow='hidden'; }
function closeModal(id) { document.getElementById(id).classList.remove('active'); document.body.style.overflow=''; }
function switchModal(from,to){ closeModal(from); openModal(to); }

document.querySelectorAll('.overlay').forEach(o => {
  o.addEventListener('click', e => { if(e.target===o) closeModal(o.id); });
});

function togglePassword(id) {
  const i=document.getElementById(id); i.type=i.type==='password'?'text':'password';
}

function checkPasswordStrength(val) {
  const bar=document.getElementById('passwordStrength');
  const txt=document.getElementById('passwordStrengthText');
  if(!bar) return;
  let s=0;
  if(val.length>=8) s++;
  if(/[A-Z]/.test(val)) s++;
  if(/[0-9]/.test(val)) s++;
  if(/[^A-Za-z0-9]/.test(val)) s++;
  const lvls=[
    {w:'0%',  color:'var(--border)',   label:''},
    {w:'25%', color:'var(--error)',    label:'Muy débil'},
    {w:'50%', color:'var(--warning)',  label:'Débil'},
    {w:'75%', color:'var(--gold)',     label:'Buena'},
    {w:'100%',color:'var(--success)',  label:'Muy fuerte'},
  ];
  const l=lvls[s];
  bar.style.width=l.w; bar.style.background=l.color;
  txt.textContent=l.label; txt.style.color=l.color;
}

function validarEmail(email) {
  const ok=/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
  if(!ok) return {valido:false,mensaje:'Formato de email no válido'};
  return {valido:true};
}

// ── REGISTRAR ─────────────────────────────────
async function handleRegister(e) {
  e.preventDefault();
  const btn=document.getElementById('registerBtn');
  const err=document.getElementById('registerError');
  err.style.display='none';

  const nombre  =document.getElementById('regNombre').value.trim();
  const apellido=document.getElementById('regApellido').value.trim();
  const email   =document.getElementById('regEmail').value.trim();
  const telefono=document.getElementById('regTelefono').value.trim();
  const password=document.getElementById('regPassword').value;
  const confirm =document.getElementById('regPasswordConfirm').value;

  const ec=validarEmail(email);
  if(!ec.valido){ err.textContent=ec.mensaje; err.style.display='block'; return; }
  if(password!==confirm){ err.textContent='Las contraseñas no coinciden'; err.style.display='block'; return; }
  if(password.length<8){ err.textContent='La contraseña debe tener al menos 8 caracteres'; err.style.display='block'; return; }

  btn.disabled=true; btn.textContent='Creando cuenta...';
  try {
    const data=await api.post('/auth/register',{nombre,apellido,email,password,telefono});
    saveSession(data.token,data.usuario);
    closeModal('registerModal');
    toast(`Bienvenido a CHRONOS, ${data.usuario.nombre}`);
    updateNavAuth(data.usuario);
  } catch(ex){ err.textContent=ex.message; err.style.display='block'; }
  finally{ btn.disabled=false; btn.textContent='Crear cuenta'; }
}

// ── INICIAR SESIÓN ────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  const btn=document.getElementById('loginBtn');
  const err=document.getElementById('loginError');
  err.style.display='none';

  const email   =document.getElementById('loginEmail').value.trim();
  const password=document.getElementById('loginPassword').value;

  const ec=validarEmail(email);
  if(!ec.valido){ err.textContent=ec.mensaje; err.style.display='block'; return; }

  btn.disabled=true; btn.textContent='Verificando...';
  try {
    const data=await api.post('/auth/login',{email,password});
    saveSession(data.token,data.usuario);
    closeModal('loginModal');
    toast(`Bienvenido, ${data.usuario.nombre}`);
    updateNavAuth(data.usuario);
  } catch(ex){ err.textContent=ex.message; err.style.display='block'; }
  finally{ btn.disabled=false; btn.textContent='Iniciar Sesión'; }
}

// ── OLVIDÉ CONTRASEÑA ─────────────────────────
async function handleForgotPassword(e) {
  e.preventDefault();
  const btn=document.getElementById('forgotBtn');
  const msg=document.getElementById('forgotMsg');
  const email=document.getElementById('forgotEmail').value.trim();
  btn.disabled=true; btn.textContent='Enviando...';
  try {
    await api.post('/auth/forgot-password',{email});
    msg.style.display='block';
    msg.style.cssText='display:block;padding:.75rem;background:rgba(39,174,96,.08);border:1px solid var(--success);color:var(--success);font-size:.83rem';
    msg.textContent='Enlace enviado. Revisa tu correo.';
    document.getElementById('forgotForm').style.display='none';
  } catch(ex){
    msg.style.cssText='display:block;padding:.75rem;background:rgba(192,57,43,.08);border:1px solid var(--error);color:var(--error);font-size:.83rem';
    msg.textContent=ex.message;
  }
  finally{ btn.disabled=false; btn.textContent='Enviar enlace'; }
}

// ── CERRAR SESIÓN ─────────────────────────────
function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(CART_KEY);
  localStorage.removeItem(WISH_KEY);
  // Reiniciar estado del carrito en memoria
  if (typeof cart !== 'undefined') { cart.length = 0; if (typeof updateCartUI === 'function') updateCartUI(); }
  updateNavAuth(null);
  toast('Sesión cerrada', 'info');
  showPage('home');
  closeUserMenu();
}

function saveSession(token,usuario) {
  localStorage.setItem(TOKEN_KEY,token);
  localStorage.setItem(USER_KEY,JSON.stringify(usuario));
}
function getCurrentUser() {
  const u=localStorage.getItem(USER_KEY); return u?JSON.parse(u):null;
}
function updateNavAuth(usuario) {
  document.getElementById('navGuest').style.display=usuario?'none':'block';
  document.getElementById('navUser').style.display=usuario?'block':'none';
  if(usuario) document.getElementById('navUserName').textContent=usuario.nombre;
}
function toggleUserMenu(){
  const d=document.getElementById('userDropdown');
  d.style.display=d.style.display==='none'?'block':'none';
}
function closeUserMenu(){
  const d=document.getElementById('userDropdown'); if(d) d.style.display='none';
}
document.addEventListener('click',e=>{
  const btn=document.getElementById('userMenuBtn');
  if(btn&&!btn.contains(e.target)) closeUserMenu();
});
function initAuth(){
  const u=getCurrentUser(); if(u) updateNavAuth(u);
}
