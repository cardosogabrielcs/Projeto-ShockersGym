// ═══════════════════════════════════════════════════════════
//  SHOCKERS GYM — Home Page
// ═══════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  loadPlanos();
  loadUnidades();
  initNavbarScroll();
  initMobileMenu();
  initSmoothScroll();
});

// ─── Navbar scroll effect ──────────────────────────────────
function initNavbarScroll() {
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.style.background = window.scrollY > 60
      ? 'rgba(10,10,10,.98)'
      : 'rgba(10,10,10,.95)';
  });
}

// ─── Mobile menu ───────────────────────────────────────────
function initMobileMenu() {
  const hamburger = document.querySelector('.navbar-hamburger');
  const menu = document.getElementById('mobileMenu');
  if (!hamburger || !menu) return;
  hamburger.addEventListener('click', () => {
    menu.classList.toggle('open');
    const spans = hamburger.querySelectorAll('span');
    if (menu.classList.contains('open')) {
      spans[0].style.transform = 'rotate(45deg) translate(5px,5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px,-5px)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    menu.classList.remove('open');
  }));
}

// ─── Smooth scroll ─────────────────────────────────────────
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ─── Load Planos ───────────────────────────────────────────
async function loadPlanos() {
  const grid = document.getElementById('plans-grid');
  try {
    const planos = await api.get('/auth/planos');
    renderPlanos(planos);
  } catch {
    // Use mock data if API offline
    renderPlanos([
      { idPlano:1, nome:'Mensal',     descricao:'Acesso por 30 dias corridos.', duracaoDias:30,  valor:99.90  },
      { idPlano:2, nome:'Trimestral', descricao:'Acesso por 90 dias. Economia de 10%.', duracaoDias:90, valor:269.90 },
      { idPlano:3, nome:'Semestral',  descricao:'Acesso por 180 dias. Economia de 15%.', duracaoDias:180, valor:509.90 },
      { idPlano:4, nome:'Anual',      descricao:'Melhor custo-benefício.', duracaoDias:365, valor:959.90 },
    ]);
  }
}

function renderPlanos(planos) {
  const grid = document.getElementById('plans-grid');
  const featured = 2; // Trimestral
  grid.innerHTML = planos.map(p => {
    const isF = p.idPlano === featured;
    const perMonth = (p.valor / (p.duracaoDias / 30)).toFixed(2).replace('.', ',');
    return `
    <div class="plan-card ${isF ? 'featured' : ''}">
      ${isF ? '<div class="plan-badge">⚡ Popular</div>' : ''}
      <div class="plan-name">${p.nome.toUpperCase()}</div>
      <div class="plan-duration">${p.duracaoDias} dias</div>
      <div class="plan-price">
        <span class="plan-currency">R$</span>
        <span class="plan-value">${p.valor.toFixed(2).replace('.', ',').split(',')[0]}</span>
        <small style="color:var(--yellow)">,${p.valor.toFixed(2).split('.')[1]}</small>
        <span class="plan-period">≈ R$${perMonth}/mês</span>
      </div>
      <p class="plan-description">${p.descricao || ''}</p>
      <a href="login.html#cadastro" class="btn ${isF ? 'btn-primary' : 'btn-outline'}" style="width:100%">
        Escolher Plano
      </a>
    </div>`;
  }).join('');
}

// ─── Load Unidades ─────────────────────────────────────────
async function loadUnidades() {
  const grid = document.getElementById('units-grid');
  try {
    const unidades = await api.get('/auth/unidades');
    renderUnidades(unidades);
  } catch {
    renderUnidades([
      { idUnidade:1, nome:'Shockers Gym – Centro',      cidade:'São Paulo', uf:'SP', horarioFunc:'Seg-Sex 05h30–23h | Sáb 07h–20h | Dom 08h–14h', telefone:'(11) 3000-0001' },
      { idUnidade:2, nome:'Shockers Gym – Vila Mariana', cidade:'São Paulo', uf:'SP', horarioFunc:'Seg-Sex 06h–22h | Sáb 08h–18h',                  telefone:'(11) 3000-0002' },
      { idUnidade:3, nome:'Shockers Gym – Moema',        cidade:'São Paulo', uf:'SP', horarioFunc:'Seg-Sex 06h–22h | Sáb 08h–18h | Dom 09h–13h',    telefone:'(11) 3000-0003' },
    ]);
  }
}

function renderUnidades(unidades) {
  const grid = document.getElementById('units-grid');
  grid.innerHTML = unidades.map((u, i) => `
    <div class="unit-card">
      <div class="unit-number">0${i + 1}</div>
      <h4>${u.nome}</h4>
      <div class="unit-detail"><span class="icon">📍</span> ${u.cidade}/${u.uf}</div>
      ${u.horarioFunc ? `<div class="unit-detail"><span class="icon">🕐</span> ${u.horarioFunc}</div>` : ''}
      ${u.telefone ? `<div class="unit-detail"><span class="icon">📞</span> ${u.telefone}</div>` : ''}
      <a href="login.html#cadastro" class="btn btn-outline btn-sm" style="margin-top:16px;width:100%">
        Matricular nesta unidade
      </a>
    </div>
  `).join('');
}
