/* CVHunt v2 - front-end only prototype
   - Email verification simulated (code shown in UI)
   - Payment collection simulated (do NOT collect real cards in production)
   - PDF generation uses jsPDF (client-side) to create an actual PDF file
*/

// Utils
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// --- Auth: signup & login with email verification and optional payment ---
function getUser(){ return JSON.parse(localStorage.getItem('cvhunt_user')||'null'); }
function setUser(u){ localStorage.setItem('cvhunt_user', JSON.stringify(u)); }

// Login
const loginForm = $('#loginForm');
if (loginForm){
  loginForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const email = $('#loginEmail').value.trim();
    const pwd = $('#loginPassword').value;
    if(!emailRegex.test(email)) return alert('Email invalide');
    if(pwd.length < 6) return alert('Mot de passe trop court (min 6)');
    // Simple: create session local
    const saved = getUser();
    // If account exists and email matches, log in; otherwise create basic session
    const user = saved && saved.email === email ? saved : { email, plan: 'free', verified: true };
    setUser(user);
    alert('Connecté');
    window.location.href = 'cv.html';
  });
}

// Signup
const signupForm = $('#signupForm');
if (signupForm){
  const planSelect = $('#signupPlan');
  const paymentBlock = $('#paymentBlock');
  planSelect.addEventListener('change', ()=>{
    const v = planSelect.value;
    if(v === 'premium' || v === 'pro') paymentBlock.classList.remove('hidden');
    else paymentBlock.classList.add('hidden');
  });

  signupForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const email = $('#signupEmail').value.trim();
    const pwd = $('#signupPassword').value;
    const plan = $('#signupPlan').value;
    if(!emailRegex.test(email)) return alert('Email invalide');
    if(pwd.length < 6) return alert('Mot de passe trop court (min 6)');
    // Simulate sending verification code
    const code = String(Math.floor(100000 + Math.random()*900000));
    // store pending user
    localStorage.setItem('cvhunt_pending', JSON.stringify({email, pwd, plan, code, payment: null}));
    // Show code box (simulated "sent" message)
    const entry = document.createElement('div');
    entry.className = 'card';
    entry.innerHTML = `<h3>Vérification d'email (simulation)</h3>
      <p>Un code de vérification a été envoyé à <strong>${email}</strong> (simulation).</p>
      <p>Code (simulation) : <strong id="simCode">${code}</strong></p>
      <label>Entrez le code :</label><input id="verifyCode" placeholder="123456" />
      <div style="margin-top:8px"><button id="confirmVerify" class="btn">Vérifier</button></div>`;
    signupForm.parentNode.appendChild(entry);
    // Confirm handler
    $('#confirmVerify').addEventListener('click', ()=>{
      const val = $('#verifyCode').value.trim();
      const pending = JSON.parse(localStorage.getItem('cvhunt_pending')||'null');
      if(!pending) return alert('Aucune inscription en cours');
      if(val !== pending.code) return alert('Code incorrect');
      // If premium/pro, collect payment (simulation)
      if(pending.plan === 'premium' || pending.plan === 'pro'){
        const cardNumber = $('#cardNumber').value.trim();
        const cardExp = $('#cardExp').value.trim();
        const cardCvc = $('#cardCvc').value.trim();
        if(!cardNumber || !cardExp || !cardCvc) return alert('Veuillez remplir les informations de carte (simulation)');
        pending.payment = {cardNumber, cardExp, cardCvc, at: new Date().toISOString()};
      }
      // finalize account
      const user = { email: pending.email, plan: pending.plan, verified: true, createdAt: new Date().toISOString() };
      setUser(user);
      localStorage.removeItem('cvhunt_pending');
      alert('Inscription complétée. Vous êtes connecté.');
      window.location.href = 'cv.html';
    });
  });
}

// --- CV editor & preview ---
const saveBtn = $('#saveCv');
const previewEl = $('#cvPreview');
const inputs = {
  firstName: $('#cvFirstName'),
  lastName : $('#cvLastName'),
  title    : $('#cvTitle'),
  summary  : $('#cvSummary'),
  exp      : $('#cvExperience'),
  edu      : $('#cvEducation'),
  font     : $('#cvFont')
};

function loadCV(){ return JSON.parse(localStorage.getItem('cvhunt_cv')||'null'); }
function saveCV(data){ localStorage.setItem('cvhunt_cv', JSON.stringify(data)); }
function renderPreview(data){
  if(!previewEl) return;
  previewEl.style.fontFamily = data.font || 'Inter, system-ui, Arial';
  previewEl.innerHTML = `
    <div class="doc">
      <h1>${(data.firstName||'') + ' ' + (data.lastName||'')}</h1>
      <p><em>${data.title||''}</em></p>
      <h3>Résumé</h3>
      <p>${(data.summary||'').replace(/\n/g,'<br>')}</p>
      <h3>Expériences</h3>
      <p>${(data.exp||'').replace(/\n/g,'<br>')}</p>
      <h3>Formations</h3>
      <p>${(data.edu||'').replace(/\n/g,'<br>')}</p>
    </div>`;
}

if (saveBtn){
  const cv = loadCV();
  if(cv){
    if(inputs.firstName) inputs.firstName.value = cv.firstName||'';
    if(inputs.lastName)  inputs.lastName.value  = cv.lastName||'';
    if(inputs.title)     inputs.title.value     = cv.title||'';
    if(inputs.summary)   inputs.summary.value   = cv.summary||'';
    if(inputs.exp)       inputs.exp.value       = cv.exp||'';
    if(inputs.edu)       inputs.edu.value       = cv.edu||'';
    if(inputs.font)      inputs.font.value      = cv.font||'Inter, system-ui, Arial';
    renderPreview(cv);
  }
  saveBtn.addEventListener('click', ()=>{
    const data = {
      firstName: inputs.firstName?.value||'',
      lastName: inputs.lastName?.value||'',
      title: inputs.title?.value||'',
      summary: inputs.summary?.value||'',
      exp: inputs.exp?.value||'',
      edu: inputs.edu?.value||'',
      font: inputs.font?.value||'Inter, system-ui, Arial'
    };
    saveCV(data);
    renderPreview(data);
    alert('CV sauvegardé (local)');
  });
} else if (previewEl){
  const cv = loadCV()||{};
  renderPreview(cv);
}

// --- Actualité / viewers (local simulation) ---
function getAnalytics(){ return JSON.parse(localStorage.getItem('cvhunt_analytics')||'{}'); }
function setAnalytics(a){ localStorage.setItem('cvhunt_analytics', JSON.stringify(a)); }
function recordView(viewerName){
  const u = getUser();
  const key = u?u.email:'public';
  const all = getAnalytics();
  if(!all[key]) all[key] = {views:0, viewers:[]};
  all[key].views += 1;
  all[key].viewers.push({name: viewerName||'Visiteur anonyme', at: new Date().toISOString()});
  setAnalytics(all);
}
function renderAnalyticsUI(){
  const u = getUser();
  if(!u) return;
  const a = getAnalytics()[u.email]||{views:0, viewers:[]};
  $('#viewsToday') && ($('#viewsToday').textContent = a.views);
  $('#viewsTotal') && ($('#viewsTotal').textContent = a.views);
  const ul = $('#viewerList');
  if(ul){
    ul.innerHTML = '';
    (a.viewers||[]).slice().reverse().forEach(v=>{
      const li = document.createElement('li');
      li.textContent = `${v.name} — ${new Date(v.at).toLocaleString()}`;
      ul.appendChild(li);
    });
  }
}

// --- Download PDF (using jsPDF) ---
const downloadPdfBtn = $('#downloadPdf');
if (downloadPdfBtn){
  downloadPdfBtn.addEventListener('click', async ()=>{
    const cv = loadCV() || {
      firstName: inputs.firstName?.value, lastName: inputs.lastName?.value,
      title: inputs.title?.value, summary: inputs.summary?.value,
      exp: inputs.exp?.value, edu: inputs.edu?.value
    };
    // Use jsPDF to build a simple PDF with the CV content
    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({unit:'pt', format:'a4'});
      let y = 40;
      doc.setFontSize(18); doc.text(`${cv.firstName||''} ${cv.lastName||''}`, 40, y); y += 24;
      doc.setFontSize(12); doc.setFont('helvetica','normal');
      doc.text(`${cv.title||''}`, 40, y); y += 20;
      doc.setFontSize(12); doc.text('Résumé:', 40, y); y += 16;
      const split = doc.splitTextToSize((cv.summary||''), 520);
      doc.text(split, 40, y); y += split.length*14 + 8;
      doc.text('Expériences:', 40, y); y += 16;
      const split2 = doc.splitTextToSize((cv.exp||''), 520);
      doc.text(split2, 40, y); y += split2.length*14 + 8;
      doc.text('Formations:', 40, y); y += 16;
      const split3 = doc.splitTextToSize((cv.edu||''), 520);
      doc.text(split3, 40, y);
      // Save
      doc.save('CV.pdf');
    } catch (err){
      alert('Erreur génération PDF : ' + err.message);
    }
  });
}

// --- Download Word (.doc) ---
const downloadDocBtn = $('#downloadDoc');
if (downloadDocBtn){
  downloadDocBtn.addEventListener('click', ()=>{
    const cv = loadCV() || currentCVFromInputs();
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>CV</title></head><body>
      <h1>${(cv.firstName||'') + ' ' + (cv.lastName||'')}</h1>
      <p><em>${cv.title||''}</em></p>
      <h3>Résumé</h3><p>${(cv.summary||'').replace(/\n/g,'<br>')}</p>
      <h3>Expériences</h3><p>${(cv.exp||'').replace(/\n/g,'<br>')}</p>
      <h3>Formations</h3><p>${(cv.edu||'').replace(/\n/g,'<br>')}</p>
    </body></html>`;
    const blob = new Blob([html], {type: 'application/msword'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'CV.doc';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  });
}

// --- Navigation helpers (Actualité / Compte) ---
$('#navActualite')?.addEventListener('click', (e)=>{ e.preventDefault(); $('#actualiteSection').classList.toggle('hidden'); renderAnalyticsUI(); });
$('#navCompte')?.addEventListener('click', (e)=>{ e.preventDefault(); alert('Compte: ' + JSON.stringify(getUser())); });

// On load render analytics
renderAnalyticsUI();

// If viewing as recruiter simulate a view
// For demo only: when visiting cv.html from another browser one can call recordView('Recruteur X') via console
window.recordView = recordView;
