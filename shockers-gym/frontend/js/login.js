// ═══════════════════════════════════════════════════════════
//  SHOCKERS GYM — Login & Cadastro
// ═══════════════════════════════════════════════════════════

let currentStep = 1;
let planosData = [];
let unidadesData = [];

// ─── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  // If already logged in, redirect
  if (Auth.isLogged()) {
    redirectByPerfil(Auth.getPerfil());
    return;
  }

  // Check for hash to switch to cadastro
  if (location.hash === '#cadastro') switchTab('cadastro');

  // Load planos and unidades
  await loadSelectData();
  initLibras();
});

function redirectByPerfil(perfil) {
  if (perfil === 'admin') {
    window.location.href = 'admin-dashboard.html';
  } else if (perfil === 'professor') {
    window.location.href = 'professor-dashboard.html';
  } else {
    window.location.href = 'aluno-dashboard.html';
  }
}

// ─── Tab switching ─────────────────────────────────────────
function switchTab(tab) {
  document.getElementById('form-login').classList.toggle('active', tab === 'login');
  document.getElementById('form-cadastro').classList.toggle('active', tab === 'cadastro');
  document.querySelectorAll('.auth-tab').forEach((btn, i) => {
    btn.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'cadastro'));
  });
}

// ─── Cadastro steps ────────────────────────────────────────
function updateStepUI(step) {
  for (let i = 1; i <= 3; i++) {
    const dot = document.getElementById(`step-dot-${i}`);
    if (i < step) {
      dot.className = 'step-dot done';
      dot.textContent = '✓';
    } else if (i === step) {
      dot.className = 'step-dot active';
      dot.textContent = i;
    } else {
      dot.className = 'step-dot';
      dot.textContent = i;
    }
  }
  for (let i = 1; i <= 2; i++) {
    const line = document.getElementById(`step-line-${i}`);
    line.classList.toggle('done', i < step);
  }
  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  document.getElementById(`cad-step-${step}`)?.classList.add('active');
  currentStep = step;
}

function nextStep(to) {
  if (!validateStep(to - 1)) return;
  if (to === 3) buildResumo();
  updateStepUI(to);
}

function prevStep(to) {
  updateStepUI(to);
}

function validateStep(step) {
  if (step === 1) {
    const fields = ['cad-nome','cad-email','cad-senha','cad-cpf','cad-datanasc','cad-sexo'];
    for (const id of fields) {
      const el = document.getElementById(id);
      if (!el.value.trim()) {
        toast('Preencha todos os campos obrigatórios.', 'error');
        el.focus();
        return false;
      }
    }
    const senha = document.getElementById('cad-senha').value;
    if (senha.length < 6) {
      toast('A senha deve ter pelo menos 6 caracteres.', 'error');
      return false;
    }
  }
  if (step === 2) {
    const unidade = document.getElementById('cad-unidade').value;
    const plano   = document.getElementById('cad-plano').value;
    if (!unidade || !plano) {
      toast('Selecione uma unidade e um plano.', 'error');
      return false;
    }
  }
  return true;
}

function buildResumo() {
  const planoId   = document.getElementById('cad-plano').value;
  const unidadeId = document.getElementById('cad-unidade').value;
  const plano     = planosData.find(p => p.idPlano == planoId);
  const unidade   = unidadesData.find(u => u.idUnidade == unidadeId);
  const nome      = document.getElementById('cad-nome').value;
  const email     = document.getElementById('cad-email').value;

  document.getElementById('cad-resumo').innerHTML = `
    <div style="display:grid;gap:8px">
      <div><span style="color:var(--gray-light)">Nome:</span> <strong>${nome}</strong></div>
      <div><span style="color:var(--gray-light)">E-mail:</span> <strong>${email}</strong></div>
      <div><span style="color:var(--gray-light)">Unidade:</span> <strong>${unidade?.nome || '—'}</strong></div>
      <div><span style="color:var(--gray-light)">Plano:</span> <strong>${plano?.nome || '—'}</strong></div>
      <div><span style="color:var(--gray-light)">Valor:</span> <strong style="color:var(--yellow)">${plano ? fmt.currency(plano.valor) : '—'}/mês</strong></div>
    </div>
  `;
}

// ─── Load selects ──────────────────────────────────────────
async function loadSelectData() {
  try {
    [planosData, unidadesData] = await Promise.all([
      api.get('/auth/planos'),
      api.get('/auth/unidades')
    ]);
  } catch {
    // Use mock data if API not available
    planosData = [
      { idPlano: 1, nome: 'Mensal', descricao: 'Acesso 30 dias', duracaoDias: 30, valor: 99.90 },
      { idPlano: 2, nome: 'Trimestral', descricao: 'Acesso 90 dias', duracaoDias: 90, valor: 269.90 },
      { idPlano: 3, nome: 'Semestral', descricao: 'Acesso 180 dias', duracaoDias: 180, valor: 509.90 },
      { idPlano: 4, nome: 'Anual', descricao: 'Melhor custo-benefício', duracaoDias: 365, valor: 959.90 },
    ];
    unidadesData = [
      { idUnidade: 1, nome: 'Shockers Gym – Centro', cidade: 'São Paulo', uf: 'SP' },
      { idUnidade: 2, nome: 'Shockers Gym – Vila Mariana', cidade: 'São Paulo', uf: 'SP' },
      { idUnidade: 3, nome: 'Shockers Gym – Moema', cidade: 'São Paulo', uf: 'SP' },
    ];
  }

  const planoSel = document.getElementById('cad-plano');
  planoSel.innerHTML = '<option value="">Selecione um plano</option>' +
    planosData.map(p =>
      `<option value="${p.idPlano}">${p.nome} — ${fmt.currency(p.valor)}</option>`
    ).join('');

  const unidadeSel = document.getElementById('cad-unidade');
  unidadeSel.innerHTML = '<option value="">Selecione uma unidade</option>' +
    unidadesData.map(u =>
      `<option value="${u.idUnidade}">${u.nome} (${u.cidade}/${u.uf})</option>`
    ).join('');
}

// ─── Handle Login ──────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-login');
  setLoading(btn, true);

  try {
    const data = await api.post('/auth/login', {
      email: document.getElementById('login-email').value,
      senha: document.getElementById('login-senha').value,
    });

    Auth.setToken(data.token, data.perfil, data.nome, data.idUsuario, data.idProfessor, data.idAluno);
    toast(`Bem-vindo, ${data.nome}! ⚡`, 'success');

    setTimeout(() => redirectByPerfil(data.perfil), 800);
  } catch (err) {
    toast(err.message || 'Erro ao entrar.', 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ─── Handle Cadastro ───────────────────────────────────────
async function handleCadastro(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-cadastro');
  setLoading(btn, true);

  try {
    const body = {
      nome:      document.getElementById('cad-nome').value,
      email:     document.getElementById('cad-email').value,
      senha:     document.getElementById('cad-senha').value,
      cpf:       document.getElementById('cad-cpf').value,
      dataNasc:  document.getElementById('cad-datanasc').value,
      sexo:      document.getElementById('cad-sexo').value,
      telefone:  document.getElementById('cad-telefone').value || null,
      idUnidade: parseInt(document.getElementById('cad-unidade').value),
      idPlano:   parseInt(document.getElementById('cad-plano').value),
      pesoKg:    parseFloat(document.getElementById('cad-peso').value) || null,
      alturaCm:  parseFloat(document.getElementById('cad-altura').value) || null,
      objetivo:  document.getElementById('cad-objetivo').value || null,
    };

    await api.post('/auth/cadastro', body);
    toast('Matrícula realizada! Faça login para continuar. ⚡', 'success');

    setTimeout(() => {
      switchTab('login');
      document.getElementById('login-email').value = body.email;
    }, 1200);
  } catch (err) {
    toast(err.message || 'Erro ao cadastrar.', 'error');
  } finally {
    setLoading(btn, false);
  }
}
