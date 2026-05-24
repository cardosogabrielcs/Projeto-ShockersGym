// ═══════════════════════════════════════════════════════════
//  SHOCKERS GYM — API Service & Utilities
// ═══════════════════════════════════════════════════════════

const API_URL = 'http://localhost:5000/api';

// ─── Auth helpers ─────────────────────────────────────────
const Auth = {
  setToken: (token, perfil, nome, idUsuario, idProfessor, idAluno) => {
    localStorage.setItem('sg_token', token);
    localStorage.setItem('sg_perfil', perfil);
    localStorage.setItem('sg_nome', nome);
    localStorage.setItem('sg_id_usuario', idUsuario);
    if (idProfessor) localStorage.setItem('sg_id_professor', idProfessor);
    if (idAluno) localStorage.setItem('sg_id_aluno', idAluno);
  },
  getToken: () => localStorage.getItem('sg_token'),
  getPerfil: () => localStorage.getItem('sg_perfil'),
  getNome: () => localStorage.getItem('sg_nome'),
  isLogged: () => !!localStorage.getItem('sg_token'),
  logout: () => {
    localStorage.clear();
    window.location.href = 'login.html';
  },
  requireAuth: (expectedPerfil) => {
    if (!Auth.isLogged()) { window.location.href = 'login.html'; return false; }
    if (expectedPerfil && Auth.getPerfil() !== expectedPerfil && Auth.getPerfil() !== 'admin') {
      Auth.logout(); return false;
    }
    return true;
  }
};

// ─── API Client ────────────────────────────────────────────
const api = {
  async request(method, path, body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = Auth.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`${API_URL}${path}`, options);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) throw new Error(data.message || `Erro ${res.status}`);
    return data;
  },
  get:    (path)        => api.request('GET',    path),
  post:   (path, body)  => api.request('POST',   path, body),
  put:    (path, body)  => api.request('PUT',    path, body),
  delete: (path)        => api.request('DELETE', path),
};

// ─── Toast notifications ───────────────────────────────────
function toast(message, type = 'info') {
  const container = document.getElementById('toast-container')
    || (() => {
      const el = document.createElement('div');
      el.id = 'toast-container';
      document.body.appendChild(el);
      return el;
    })();

  const icons = { success: '✓', error: '✕', info: '⚡' };
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.animation = 'slideInToast .3s ease reverse forwards';
    setTimeout(() => el.remove(), 300);
  }, 3500);
}

// ─── Modal helpers ─────────────────────────────────────────
function openModal(id) {
  document.getElementById(id)?.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id)?.classList.remove('active');
  document.body.style.overflow = '';
}

// ─── Loading state ─────────────────────────────────────────
function setLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn._text = btn.innerHTML;
    btn.innerHTML = '<span class="loading-spinner"></span>';
    btn.disabled = true;
  } else {
    btn.innerHTML = btn._text || btn.innerHTML;
    btn.disabled = false;
  }
}

// ─── Format helpers ────────────────────────────────────────
const fmt = {
  currency: (v) => `R$ ${Number(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`,
  date: (s) => s || '—',
  status: (s) => {
    const map = {
      ativo: '<span class="badge badge-ativo">● Ativo</span>',
      bloqueado: '<span class="badge badge-bloqueado">● Bloqueado</span>',
      pago: '<span class="badge badge-pago">● Pago</span>',
      pendente: '<span class="badge badge-pendente">● Pendente</span>',
      atrasado: '<span class="badge badge-atrasado">● Atrasado</span>',
      cancelado: '<span class="badge badge-bloqueado">● Cancelado</span>',
    };
    return map[s] || `<span class="badge">${s}</span>`;
  }
};

// ─── Libras Panel ──────────────────────────────────────────
function initLibras() {
  const btn = document.getElementById('libras-btn');
  const panel = document.getElementById('libras-panel');
  if (!btn || !panel) return;

  btn.addEventListener('click', () => {
    panel.classList.toggle('show');
  });

  document.addEventListener('click', (e) => {
    if (!btn.contains(e.target) && !panel.contains(e.target)) {
      panel.classList.remove('show');
    }
  });
}

// ─── Sidebar mobile ────────────────────────────────────────
function initSidebar() {
  const hamburger = document.querySelector('.navbar-hamburger');
  const sidebar = document.querySelector('.sidebar');
  if (!hamburger || !sidebar) return;

  hamburger.addEventListener('click', () => sidebar.classList.toggle('open'));

  // Close on nav click
  sidebar.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => sidebar.classList.remove('open')));
}

// ─── Tab switching ─────────────────────────────────────────
function initTabs() {
  document.querySelectorAll('.section-tabs').forEach(tabs => {
    const buttons = tabs.querySelectorAll('.tab-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.tab-pane').forEach(pane => {
          pane.classList.toggle('hidden', pane.id !== target);
        });
      });
    });
  });
}

// ─── Highlight active sidebar link ─────────────────────────
function highlightNav() {
  const page = location.pathname.split('/').pop();
  document.querySelectorAll('.sidebar-nav a, .navbar-nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (href && href.includes(page)) a.classList.add('active');
  });
}

// ─── Init on DOM ready ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initLibras();
  initSidebar();
  initTabs();
  highlightNav();

  // User name display
  const nameEl = document.getElementById('user-name-display');
  if (nameEl && Auth.isLogged()) nameEl.textContent = Auth.getNome();

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });

  // Logout buttons
  document.querySelectorAll('[data-logout]').forEach(btn => {
    btn.addEventListener('click', Auth.logout);
  });
});
