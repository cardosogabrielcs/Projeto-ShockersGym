// ═══════════════════════════════════════════════════════════
//  SHOCKERS GYM — Admin Dashboard JS
// ═══════════════════════════════════════════════════════════

// ─── Auth Guard ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth('admin')) return;
  initAdmin();
});

// ─── State ─────────────────────────────────────────────────
let _alunos      = [];   // todos os alunos carregados
let _professores = [];   // todos os professores
let _planos      = [];
let _unidades    = [];
let _formas      = [];
let _currentFilter = 'todos';
let _selectedProfId = null;

// ─── Init ───────────────────────────────────────────────────
async function initAdmin() {
  await loadDashboard();
  await loadProfessores();
  await loadAlunosAll();
  await loadFormasPagamento();
}

// ─── Page switcher ─────────────────────────────────────────
function showPage(name, el) {
  document.querySelectorAll('[id^="page-"]').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${name}`)?.classList.remove('hidden');
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  if (el) el.classList.add('active');

  if (name === 'pagamentos')     loadPagamentos();
  if (name === 'professores')    renderProfessoresGrid();
  if (name === 'inadimplentes')  loadInadimplentes();
  if (name === 'unidades')       loadUnidades();
}

// ═══════════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════════
async function loadDashboard() {
  try {
    const data = await api.get('/admin/dashboard');

    // Stats
    document.getElementById('s-total').textContent   = data.totalAlunos;
    document.getElementById('s-ativos').textContent  = data.alunosAtivos;
    document.getElementById('s-bloq').textContent    = data.alunosBloqueados;
    document.getElementById('s-sem-prof').textContent = data.alunosSemProfessor;
    document.getElementById('s-profs').textContent   = data.totalProfessores;
    document.getElementById('s-receita').textContent = fmt.currency(data.receitaMes);

    // Alertas
    const alertas = document.getElementById('alertas-container');
    alertas.innerHTML = '';

    if (data.alunosSemProfessor > 0) {
      alertas.innerHTML += `
        <div class="alert-banner">
          <span>⚡</span>
          <span>Existem <span class="alert-count">${data.alunosSemProfessor}</span> alunos sem professor atribuído.</span>
          <button class="btn btn-outline btn-sm" onclick="showPage('alunos',null);setAlunoFilter('semProfessor',document.getElementById('btn-filter-semprofessor'))" style="margin-left:auto">
            Resolver agora
          </button>
        </div>`;
    }

    if (data.pagamentosAtrasados > 0) {
      alertas.innerHTML += `
        <div class="alert-banner alert-banner-red">
          <span>💳</span>
          <span>Há <span class="alert-count">${data.pagamentosAtrasados}</span> pagamentos em atraso.</span>
          <button class="btn btn-outline btn-sm" onclick="showPage('pagamentos',null);document.getElementById('pg-filter-status').value='atrasado';loadPagamentos()" style="margin-left:auto">
            Ver cobranças
          </button>
        </div>`;
    }

    // Sem professor badge nos filtros
    const b1 = document.getElementById('badge-sem-prof-count');
    const b2 = document.getElementById('badge-sem-prof2');
    if (b1) b1.textContent = data.alunosSemProfessor;
    if (b2) b2.textContent = data.alunosSemProfessor;

    // Tabela sem professor no dashboard
    const cardSemProf = document.getElementById('card-sem-prof');
    const bodyProf    = document.getElementById('sem-prof-body');
    if (data.alunosSemProfessorLista?.length > 0) {
      cardSemProf.style.display = '';
      bodyProf.innerHTML = data.alunosSemProfessorLista.map(a => `
        <tr>
          <td><strong>${a.nome}</strong><br><small style="color:var(--gray-light)">${a.email}</small></td>
          <td>${a.plano ? `<span class="badge" style="background:rgba(255,214,0,.12);color:var(--yellow);border:1px solid rgba(255,214,0,.3)">${a.plano}</span>` : '<span class="badge">—</span>'}</td>
          <td>${a.unidade ?? '—'}</td>
          <td>${a.dataMatricula}</td>
          <td>
            <button class="btn-assign" onclick="abrirModalAtribuir(${a.idAluno},'${escHtml(a.nome)}','${escHtml(a.unidade ?? '')}')">
              ⚡ Atribuir Professor
            </button>
          </td>
        </tr>`).join('');
    }

    // Recentes
    const recentBody = document.getElementById('recent-body');
    recentBody.innerHTML = (data.alunosRecentes ?? []).map(a => buildAlunoRow(a, 6)).join('') ||
      '<tr><td colspan="6" style="text-align:center;color:var(--gray-light);padding:20px">Nenhum aluno cadastrado</td></tr>';

  } catch (e) {
    toast('Erro ao carregar dashboard: ' + e.message, 'error');
  }
}

// ═══════════════════════════════════════════════════════════
//  ALUNOS
// ═══════════════════════════════════════════════════════════
async function loadAlunosAll() {
  try {
    _alunos = await api.get('/admin/alunos');
    renderAlunosTable();
    populateUnidadeFilter();
  } catch (e) {
    toast('Erro ao carregar alunos: ' + e.message, 'error');
  }
}

function setAlunoFilter(filter, btn) {
  _currentFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderAlunosTable();
}

function setFilter(filter) {
  _currentFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(b => {
    if (b.textContent.toLowerCase().includes('sem professor')) b.classList.add('active');
    else b.classList.remove('active');
  });
  renderAlunosTable();
}

function renderAlunosTable() {
  const q        = (document.getElementById('aluno-search')?.value ?? '').toLowerCase();
  const unidade  = document.getElementById('aluno-filter-unidade')?.value ?? '';

  let list = [..._alunos];

  // Filtros de tab
  if (_currentFilter === 'ativo')          list = list.filter(a => a.status === 'ativo');
  else if (_currentFilter === 'bloqueado') list = list.filter(a => a.status === 'bloqueado');
  else if (_currentFilter === 'semProfessor') list = list.filter(a => !a.idProfessor);
  else if (_currentFilter === 'semTreino')    list = list.filter(a => a.totalTreinos === 0);

  // Busca texto
  if (q) list = list.filter(a =>
    a.nome.toLowerCase().includes(q) ||
    a.cpf.includes(q) ||
    a.email.toLowerCase().includes(q));

  // Unidade
  if (unidade) list = list.filter(a => String(a.idUnidade) === unidade);

  const tbody = document.getElementById('alunos-body');
  tbody.innerHTML = list.length
    ? list.map(a => buildAlunoRow(a, 8)).join('')
    : `<tr><td colspan="8" style="text-align:center;color:var(--gray-light);padding:24px">Nenhum aluno encontrado</td></tr>`;
}

function buildAlunoRow(a, cols) {
  const profBadge = a.idProfessor
    ? `<span style="color:var(--white)">${escHtml(a.nomeProfessor ?? '')}</span>`
    : `<span class="badge badge-sem-prof">Sem professor</span>`;

  const treinosBadge = a.totalTreinos > 0
    ? `<span style="color:var(--green)">${a.totalTreinos}</span>`
    : `<span class="badge badge-sem-treino">0</span>`;

  const assignBtn = `<button class="btn-assign" title="Atribuir / trocar professor"
      onclick="abrirModalAtribuir(${a.idAluno},'${escHtml(a.nome)}','${escHtml(a.unidade ?? '')}')">
      👤${a.idProfessor ? ' Trocar' : ' Atribuir'}
    </button>`;

  const core = `
    <td><strong>${escHtml(a.nome)}</strong><br><small style="color:var(--gray-light)">${a.email}</small></td>
    <td>${a.plano ? `<span class="badge" style="background:rgba(255,214,0,.1);color:var(--yellow);border:1px solid rgba(255,214,0,.25)">${a.plano}</span>` : '—'}</td>`;

  if (cols === 6) {
    // Dashboard recentes: Aluno | Plano | Professor | Status | Matrícula | Ações
    return `<tr>
      ${core}
      <td>${profBadge}</td>
      <td>${fmt.status(a.status)}</td>
      <td>${a.dataMatricula}</td>
      <td style="display:flex;gap:6px;flex-wrap:wrap">
        ${assignBtn}
        <button class="btn btn-ghost btn-sm" onclick="abrirModalStatusAdmin(${a.idAluno},'${escHtml(a.nome)}','${a.status}')">⚙️</button>
      </td>
    </tr>`;
  }

  // Full table (cols=8): Aluno | CPF | Plano | Professor | Treinos | Status | Matrícula | Ações
  return `<tr>
    <td><strong>${escHtml(a.nome)}</strong><br><small style="color:var(--gray-light)">${a.email}</small></td>
    <td><code style="color:var(--gray-light);font-size:.78rem">${a.cpf}</code></td>
    <td>${a.plano ? `<span class="badge" style="background:rgba(255,214,0,.1);color:var(--yellow);border:1px solid rgba(255,214,0,.25)">${a.plano}</span>` : '—'}</td>
    <td>${profBadge}</td>
    <td style="text-align:center">${treinosBadge}</td>
    <td>${fmt.status(a.status)}</td>
    <td>${a.dataMatricula}</td>
    <td style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      ${assignBtn}
      <button class="btn btn-ghost btn-sm" onclick="abrirModalStatusAdmin(${a.idAluno},'${escHtml(a.nome)}','${a.status}')" title="Alterar status">⚙️</button>
      <button class="btn btn-ghost btn-sm" onclick="verDetalheAluno(${a.idAluno})" title="Ver detalhes">🔍</button>
    </td>
  </tr>`;
}

function populateUnidadeFilter() {
  const sel = document.getElementById('aluno-filter-unidade');
  if (!sel) return;
  const ids = [...new Set(_alunos.map(a => a.idUnidade))];
  ids.forEach(id => {
    const a = _alunos.find(x => x.idUnidade === id);
    if (a && a.unidade) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = a.unidade;
      sel.appendChild(opt);
    }
  });
}

// ─── Detalhe aluno ──────────────────────────────────────────
function verDetalheAluno(idAluno) {
  const a = _alunos.find(x => x.idAluno === idAluno);
  if (!a) return;
  const body = document.getElementById('modal-aluno-admin-body');
  body.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px">
      ${field('Nome', a.nome)}
      ${field('E-mail', a.email)}
      ${field('CPF', a.cpf)}
      ${field('Plano', a.plano ?? '—')}
      ${field('Professor', a.nomeProfessor ?? '<span class="badge badge-sem-prof">Sem professor</span>')}
      ${field('Unidade', a.unidade ?? '—')}
      ${field('Status', fmt.status(a.status))}
      ${field('Matrícula', a.dataMatricula)}
      ${field('Objetivo', a.objetivo ?? '—')}
      ${field('Treinos ativos', String(a.totalTreinos))}
      ${a.pesoKg ? field('Peso', `${a.pesoKg} kg`) : ''}
      ${a.alturaCm ? field('Altura', `${a.alturaCm} cm`) : ''}
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <button class="btn-assign" onclick="closeModal('modal-aluno-admin');abrirModalAtribuir(${a.idAluno},'${escHtml(a.nome)}','${escHtml(a.unidade ?? '')}')">
        👤 Atribuir / Trocar Professor
      </button>
      <button class="btn btn-ghost btn-sm" onclick="closeModal('modal-aluno-admin');abrirModalStatusAdmin(${a.idAluno},'${escHtml(a.nome)}','${a.status}')">
        ⚙️ Alterar Status
      </button>
    </div>`;
  openModal('modal-aluno-admin');
}

function field(label, value) {
  return `<div>
    <div style="font-size:.72rem;color:var(--gray-light);font-family:var(--font-title);text-transform:uppercase;letter-spacing:.07em;margin-bottom:4px">${label}</div>
    <div style="font-family:var(--font-title);font-weight:600">${value}</div>
  </div>`;
}

// ─── Status modal ───────────────────────────────────────────
function abrirModalStatusAdmin(idAluno, nome, statusAtual) {
  document.getElementById('sa-aluno-id').value = idAluno;
  document.getElementById('sa-aluno-nome').textContent = nome;
  document.getElementById('sa-status').value = statusAtual;
  document.getElementById('sa-motivo').value = '';
  toggleMotivoAdmin();
  openModal('modal-status-admin');
}

function toggleMotivoAdmin() {
  const s = document.getElementById('sa-status').value;
  document.getElementById('sa-motivo-group').style.display = s === 'bloqueado' ? '' : 'none';
}

async function confirmarStatusAdmin() {
  const idAluno = parseInt(document.getElementById('sa-aluno-id').value);
  const status  = document.getElementById('sa-status').value;
  const motivo  = document.getElementById('sa-motivo').value;
  const btn     = document.getElementById('btn-status-admin');

  if (status === 'bloqueado' && !motivo.trim()) {
    toast('Informe o motivo do bloqueio.', 'error'); return;
  }

  setLoading(btn, true);
  try {
    await api.put('/admin/alunos/atualizar', { idAluno, status, motivo });
    toast('Status atualizado!', 'success');
    closeModal('modal-status-admin');
    await loadAlunosAll();
    await loadDashboard();
  } catch (e) {
    toast(e.message, 'error');
  } finally { setLoading(btn, false); }
}

// ═══════════════════════════════════════════════════════════
//  ATRIBUIR PROFESSOR (feature principal)
// ═══════════════════════════════════════════════════════════
async function abrirModalAtribuir(idAluno, nome, unidade) {
  document.getElementById('ap-aluno-id').value  = idAluno;
  document.getElementById('ap-aluno-nome').textContent = nome;
  document.getElementById('ap-aluno-sub').textContent  = unidade;
  _selectedProfId = null;

  const list = document.getElementById('ap-prof-list');
  list.innerHTML = '<div class="loading-overlay"><div class="loading-spinner"></div></div>';

  openModal('modal-atribuir-prof');

  // garantir que _professores está carregado
  if (_professores.length === 0) await loadProfessores();

  // Carregar contagem de alunos por professor (do state _alunos)
  const contagem = {};
  _alunos.forEach(a => {
    if (a.idProfessor) contagem[a.idProfessor] = (contagem[a.idProfessor] || 0) + 1;
  });

  // Aluno atual
  const alunoAtual = _alunos.find(a => a.idAluno === idAluno);
  const profAtualId = alunoAtual?.idProfessor ?? null;

  list.innerHTML = _professores
    .filter(p => p.ativo)
    .map(p => {
      const qtd = contagem[p.idProfessor] ?? 0;
      const isAtual = p.idProfessor === profAtualId;
      return `
      <label class="prof-select-card${isAtual ? ' selected' : ''}" onclick="selectProf(this, ${p.idProfessor})">
        <input type="radio" name="select-prof" value="${p.idProfessor}" ${isAtual ? 'checked' : ''}>
        <div class="psc-avatar">🏋️</div>
        <div class="psc-info">
          <div class="psc-name">${escHtml(p.nome)} ${isAtual ? '<span class="badge badge-ativo" style="font-size:.65rem;padding:2px 8px">atual</span>' : ''}</div>
          <div class="psc-meta">${p.especialidade ?? 'Educação Física'} · ${p.unidade}</div>
          <div class="psc-load">${qtd} aluno${qtd !== 1 ? 's' : ''} atribuído${qtd !== 1 ? 's' : ''}</div>
        </div>
      </label>`;
    }).join('') +
    // Opção de remover professor
    (profAtualId ? `
    <label class="prof-select-card remove-prof-option" onclick="selectProf(this, 0)">
      <input type="radio" name="select-prof" value="0">
      <div class="psc-avatar">✕</div>
      <div class="psc-info">
        <div class="psc-name" style="color:var(--red)">Remover professor</div>
        <div class="psc-meta">O aluno ficará sem professor atribuído</div>
      </div>
    </label>` : '');

  _selectedProfId = profAtualId;
}

function selectProf(label, profId) {
  _selectedProfId = profId;
  document.querySelectorAll('#ap-prof-list .prof-select-card').forEach(c => c.classList.remove('selected'));
  label.classList.add('selected');
  label.querySelector('input[type=radio]').checked = true;
}

async function confirmarAtribuicao() {
  const idAluno  = parseInt(document.getElementById('ap-aluno-id').value);
  const btn      = document.getElementById('btn-confirmar-atrib');

  if (_selectedProfId === null) {
    toast('Selecione um professor.', 'error'); return;
  }

  setLoading(btn, true);
  try {
    const res = await api.put('/admin/alunos/atribuir-professor', {
      idAluno,
      idProfessor: _selectedProfId
    });
    toast(res.message, 'success');
    closeModal('modal-atribuir-prof');
    await loadAlunosAll();
    await loadDashboard();
  } catch (e) {
    toast(e.message, 'error');
  } finally { setLoading(btn, false); }
}

// ═══════════════════════════════════════════════════════════
//  PROFESSORES
// ═══════════════════════════════════════════════════════════
async function loadProfessores() {
  try {
    _professores = await api.get('/admin/professores');
  } catch (e) {
    toast('Erro ao carregar professores: ' + e.message, 'error');
  }
}

function renderProfessoresGrid() {
  const grid = document.getElementById('professores-grid');
  if (_professores.length === 0) {
    grid.innerHTML = '<div style="text-align:center;color:var(--gray-light);padding:40px">Nenhum professor cadastrado.</div>';
    return;
  }
  grid.innerHTML = _professores.map(p => `
    <div class="prof-card">
      <div class="prof-avatar">🏋️</div>
      <div class="prof-info">
        <div class="prof-name">${escHtml(p.nome)}</div>
        <div class="prof-meta">${p.especialidade ?? 'Educação Física'}</div>
        <div class="prof-meta" style="margin-top:4px">${p.unidade}</div>
        ${p.cref ? `<div class="prof-meta" style="color:var(--yellow);margin-top:2px">${p.cref}</div>` : ''}
      </div>
      <div class="prof-count">
        <div class="num">${p.totalAlunos}</div>
        <div class="lbl">Alunos</div>
      </div>
      <div class="prof-actions">
        <span class="badge ${p.ativo ? 'badge-ativo' : 'badge-bloqueado'}">${p.ativo ? '● Ativo' : '● Inativo'}</span>
        <button class="btn btn-ghost btn-sm" onclick="toggleProfessor(${p.idProfessor}, this)">
          ${p.ativo ? 'Desativar' : 'Ativar'}
        </button>
      </div>
    </div>`).join('');
}

async function toggleProfessor(id, btn) {
  setLoading(btn, true);
  try {
    const res = await api.put(`/admin/professores/${id}/status`, {});
    toast(res.message, 'success');
    await loadProfessores();
    renderProfessoresGrid();
  } catch (e) {
    toast(e.message, 'error');
  } finally { setLoading(btn, false); }
}

async function submitNovoProfessor(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-submit-prof');
  setLoading(btn, true);
  try {
    const res = await api.post('/admin/professores', {
      nome:         document.getElementById('np-nome').value,
      email:        document.getElementById('np-email').value,
      senha:        document.getElementById('np-senha').value,
      cpf:          document.getElementById('np-cpf').value,
      cref:         document.getElementById('np-cref').value || null,
      especialidade:document.getElementById('np-especialidade').value || null,
      formacao:     document.getElementById('np-formacao').value || null,
      idUnidade:    parseInt(document.getElementById('np-unidade').value),
      telefone:     document.getElementById('np-telefone').value || null,
      dataNasc:     document.getElementById('np-datanasc').value || null,
    });
    toast(res.message, 'success');
    closeModal('modal-novo-prof');
    e.target.reset();
    await loadProfessores();
    renderProfessoresGrid();
  } catch (e2) {
    toast(e2.message, 'error');
  } finally { setLoading(btn, false); }
}

// ═══════════════════════════════════════════════════════════
//  PAGAMENTOS
// ═══════════════════════════════════════════════════════════
async function loadPagamentos() {
  const status = document.getElementById('pg-filter-status')?.value ?? '';
  const tbody  = document.getElementById('pagamentos-body');
  tbody.innerHTML = '<tr><td colspan="10"><div class="loading-overlay"><div class="loading-spinner"></div></div></td></tr>';

  try {
    const pags = await api.get(`/admin/pagamentos${status ? '?status=' + status : ''}`);
    tbody.innerHTML = pags.length
      ? pags.map(p => `
          <tr>
            <td><strong>${escHtml(p.nomeAluno)}</strong><br><small style="color:var(--gray-light)">${p.email}</small></td>
            <td>${p.plano}</td>
            <td>${p.referencia}</td>
            <td>${p.vencimento}</td>
            <td>${fmt.currency(p.valorFinal)}</td>
            <td>${fmt.status(p.status)}</td>
            <td>${p.dataPgto ?? '—'}</td>
            <td>${p.formaPagamento ?? '—'}</td>
            <td>${p.unidade ?? '—'}</td>
            <td>
              ${p.status !== 'pago'
                ? `<button class="btn btn-primary btn-sm" onclick="abrirConfirmarPag(${p.idPagamento},'${escHtml(p.nomeAluno)}',${p.valorFinal},'${p.referencia}')">✓ Confirmar</button>`
                : '<span style="color:var(--green);font-family:var(--font-title);font-size:.8rem">Pago</span>'}
            </td>
          </tr>`).join('')
      : '<tr><td colspan="10" style="text-align:center;color:var(--gray-light);padding:24px">Nenhum pagamento encontrado</td></tr>';
  } catch (e) {
    toast('Erro ao carregar pagamentos: ' + e.message, 'error');
  }
}

async function loadFormasPagamento() {
  try {
    _formas = await api.get('/aluno/formas-pagamento');
  } catch (_) {}
}

function abrirConfirmarPag(id, nome, valor, ref) {
  document.getElementById('cpag-id').value = id;
  document.getElementById('cpag-info').innerHTML =
    `<strong style="color:var(--yellow)">${escHtml(nome)}</strong> · ${ref} · <strong>${fmt.currency(valor)}</strong>`;

  const sel = document.getElementById('cpag-forma');
  sel.innerHTML = _formas.map(f => `<option value="${f.idForma}">${f.descricao}</option>`).join('');
  openModal('modal-confirmar-pag');
}

async function confirmarPagamento() {
  const id   = parseInt(document.getElementById('cpag-id').value);
  const forma = parseInt(document.getElementById('cpag-forma').value);
  const btn  = document.getElementById('btn-confirmar-pag');
  setLoading(btn, true);
  try {
    const res = await api.put(`/admin/pagamentos/${id}/confirmar`, { idForma: forma });
    toast(res.message, 'success');
    closeModal('modal-confirmar-pag');
    loadPagamentos();
    loadDashboard();
  } catch (e) {
    toast(e.message, 'error');
  } finally { setLoading(btn, false); }
}

// ─── Gerar cobrança ─────────────────────────────────────────
async function loadPlanos() {
  if (_planos.length > 0) return;
  try {
    _planos = await api.get('/admin/planos');
    const sel = document.getElementById('gc-plano');
    sel.innerHTML = _planos.map(p => `<option value="${p.idPlano}">${p.nome} – ${fmt.currency(p.valor)}</option>`).join('');

    // Unidades no form de professor
    _unidades = await api.get('/admin/unidades');
    const selU = document.getElementById('np-unidade');
    if (selU) selU.innerHTML = _unidades.map(u => `<option value="${u.idUnidade}">${u.nome}</option>`).join('');
  } catch (e) {
    toast('Erro ao carregar planos: ' + e.message, 'error');
  }
}

async function submitGerarCobranca() {
  const btn = document.getElementById('btn-gerar-cob');
  const idAluno  = parseInt(document.getElementById('gc-aluno-id').value);
  const idPlano  = parseInt(document.getElementById('gc-plano').value);
  const ref   = document.getElementById('gc-ref').value;
  const venc  = document.getElementById('gc-venc').value;

  if (!idAluno || !ref || !venc) { toast('Preencha todos os campos.', 'error'); return; }

  setLoading(btn, true);
  try {
    const res = await api.post('/admin/pagamentos/gerar', {
      idAluno, idPlano, referencia: ref, vencimento: venc
    });
    toast(res.message, 'success');
    closeModal('modal-gerar-cobranca');
    loadPagamentos();
  } catch (e) {
    toast(e.message, 'error');
  } finally { setLoading(btn, false); }
}

// ─── Helpers ────────────────────────────────────────────────
function escHtml(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// ─── Init prof modal (loads unidades) ──────────────────────
async function initNovoProfModal() {
  await loadPlanos();  // also loads unidades into _unidades
}

// ═══════════════════════════════════════════════════════════
//  MATRICULAR ALUNO (Admin)
// ═══════════════════════════════════════════════════════════
let _maStep = 1;

async function initMatricularModal() {
  _maStep = 1;
  maUpdateStepUI(1);
  // Reset fields
  ['ma-nome','ma-email','ma-senha','ma-cpf','ma-telefone','ma-restricao',
   'ma-peso','ma-altura'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('ma-sexo').value = '';

  await loadPlanos();

  // Populate unidade select
  const selU = document.getElementById('ma-unidade');
  if (selU) {
    selU.innerHTML = '<option value="">Selecione a unidade</option>' +
      _unidades.map(u => `<option value="${u.idUnidade}">${u.nome}</option>`).join('');
  }
  // Populate plano select
  const selP = document.getElementById('ma-plano');
  if (selP) {
    selP.innerHTML = '<option value="">Selecione o plano</option>' +
      _planos.map(p => `<option value="${p.idPlano}">${p.nome} — ${fmt.currency(p.valor)}</option>`).join('');
  }
}

function maUpdateStepUI(step) {
  _maStep = step;
  for (let i = 1; i <= 3; i++) {
    const dot  = document.getElementById(`ma-dot-${i}`);
    const step_div = dot?.querySelector('div');
    if (!step_div) continue;
    if (i < step) {
      step_div.style.background = 'var(--green)';
      step_div.style.color = '#fff';
      step_div.textContent = '✓';
      dot.querySelector('span').style.color = 'var(--green)';
    } else if (i === step) {
      step_div.style.background = 'var(--yellow)';
      step_div.style.color = 'var(--black)';
      step_div.textContent = i;
      dot.querySelector('span').style.color = 'var(--yellow)';
    } else {
      step_div.style.background = 'var(--gray)';
      step_div.style.color = 'var(--gray-light)';
      step_div.textContent = i;
      dot.querySelector('span').style.color = 'var(--gray-light)';
    }
    const line = document.getElementById(`ma-line-${i}`);
    if (line) line.style.background = i < step ? 'var(--yellow)' : 'var(--gray)';
  }
  for (let i = 1; i <= 3; i++) {
    const el = document.getElementById(`ma-step-${i}`);
    if (el) el.classList.toggle('hidden', i !== step);
  }
}

function maValidateStep(step) {
  if (step === 1) {
    const required = ['ma-nome','ma-email','ma-senha','ma-cpf','ma-datanasc','ma-sexo'];
    for (const id of required) {
      const el = document.getElementById(id);
      if (!el?.value?.trim()) { toast('Preencha todos os campos obrigatórios.', 'error'); el?.focus(); return false; }
    }
    if (document.getElementById('ma-senha').value.length < 6) {
      toast('Senha deve ter pelo menos 6 caracteres.', 'error'); return false;
    }
  }
  if (step === 2) {
    if (!document.getElementById('ma-unidade').value || !document.getElementById('ma-plano').value) {
      toast('Selecione unidade e plano.', 'error'); return false;
    }
  }
  return true;
}

function maNextStep(to) {
  if (to > _maStep && !maValidateStep(_maStep)) return;
  if (to === 3) maBuildResumo();
  maUpdateStepUI(to);
}

function maBuildResumo() {
  const planoId   = document.getElementById('ma-plano').value;
  const unidadeId = document.getElementById('ma-unidade').value;
  const profId    = document.getElementById('ma-professor').value;
  const plano     = _planos.find(p => p.idPlano == planoId);
  const unidade   = _unidades.find(u => u.idUnidade == unidadeId);
  const prof      = _professores.find(p => p.idProfessor == profId);

  document.getElementById('ma-resumo').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      ${maField('Nome',       document.getElementById('ma-nome').value)}
      ${maField('E-mail',     document.getElementById('ma-email').value)}
      ${maField('CPF',        document.getElementById('ma-cpf').value)}
      ${maField('Nascimento', document.getElementById('ma-datanasc').value)}
      ${maField('Unidade',    unidade?.nome ?? '—')}
      ${maField('Plano',      plano ? `${plano.nome} — ${fmt.currency(plano.valor)}` : '—')}
      ${maField('Professor',  prof?.nome ?? '<span style="color:var(--orange)">Sem professor (atribuir depois)</span>')}
      ${maField('Objetivo',   document.getElementById('ma-objetivo').value || '—')}
      ${document.getElementById('ma-peso').value ? maField('Peso', document.getElementById('ma-peso').value + ' kg') : ''}
      ${document.getElementById('ma-altura').value ? maField('Altura', document.getElementById('ma-altura').value + ' cm') : ''}
    </div>`;
}

function maField(label, value) {
  return `<div>
    <div style="font-size:.7rem;color:var(--gray-light);font-family:var(--font-title);text-transform:uppercase;letter-spacing:.07em;margin-bottom:3px">${label}</div>
    <div style="font-family:var(--font-title);font-weight:600">${value}</div>
  </div>`;
}

async function loadProfessorByUnidade() {
  const idUnidade = document.getElementById('ma-unidade')?.value;
  if (!idUnidade) return;
  try {
    const profs = await api.get(`/admin/professores/por-unidade/${idUnidade}`);
    const sel = document.getElementById('ma-professor');
    sel.innerHTML = '<option value="">— Atribuir depois —</option>' +
      profs.map(p => `<option value="${p.idProfessor}">${p.nome}${p.especialidade ? ' · ' + p.especialidade : ''}</option>`).join('');
  } catch (_) {}
}

async function submitMatricularAluno() {
  const btn = document.getElementById('btn-matricular');
  setLoading(btn, true);
  try {
    const res = await api.post('/admin/alunos', {
      nome:        document.getElementById('ma-nome').value,
      email:       document.getElementById('ma-email').value,
      senha:       document.getElementById('ma-senha').value,
      cpf:         document.getElementById('ma-cpf').value,
      dataNasc:    document.getElementById('ma-datanasc').value,
      sexo:        document.getElementById('ma-sexo').value,
      telefone:    document.getElementById('ma-telefone').value || null,
      restricaoMed:document.getElementById('ma-restricao').value || null,
      idUnidade:   parseInt(document.getElementById('ma-unidade').value),
      idPlano:     parseInt(document.getElementById('ma-plano').value) || null,
      idProfessor: parseInt(document.getElementById('ma-professor').value) || null,
      pesoKg:      parseFloat(document.getElementById('ma-peso').value) || null,
      alturaCm:    parseFloat(document.getElementById('ma-altura').value) || null,
      objetivo:    document.getElementById('ma-objetivo').value || null,
    });
    toast(res.message, 'success');
    closeModal('modal-matricular-aluno');
    await loadAlunosAll();
    await loadDashboard();
  } catch (e) {
    toast(e.message, 'error');
  } finally { setLoading(btn, false); }
}

// ═══════════════════════════════════════════════════════════
//  INADIMPLENTES
// ═══════════════════════════════════════════════════════════
async function loadInadimplentes() {
  const tbody = document.getElementById('inadimplentes-body');
  tbody.innerHTML = '<tr><td colspan="9"><div class="loading-overlay"><div class="loading-spinner"></div></div></td></tr>';

  try {
    const data = await api.get('/admin/inadimplentes');

    // Stats
    const statsEl = document.getElementById('inadimplentes-stats');
    const total    = data.length;
    const leves    = data.filter(d => d.diasAtraso <= 10).length;
    const graves   = data.filter(d => d.diasAtraso > 10 && d.diasAtraso <= 30).length;
    const criticos = data.filter(d => d.diasAtraso > 30).length;
    const totalVal = data.reduce((s, d) => s + d.valorFinal, 0);

    statsEl.innerHTML = `
      <div class="stat-card stat-card-inadimplente">
        <div class="stat-icon red">🚨</div>
        <div class="stat-info"><div class="stat-value" style="color:var(--red)">${total}</div><div class="stat-label">Total Inadimplentes</div></div>
      </div>
      <div class="stat-card stat-card-warn">
        <div class="stat-icon orange">⚠</div>
        <div class="stat-info"><div class="stat-value" style="color:var(--orange)">${graves}</div><div class="stat-label">Atraso 10–30 dias</div></div>
      </div>
      <div class="stat-card stat-card-inadimplente">
        <div class="stat-icon red">🔴</div>
        <div class="stat-info"><div class="stat-value" style="color:var(--red)">${criticos}</div><div class="stat-label">Atraso +30 dias</div></div>
      </div>
      <div class="stat-card stat-card-highlight">
        <div class="stat-icon">💰</div>
        <div class="stat-info"><div class="stat-value">${fmt.currency(totalVal)}</div><div class="stat-label">Total a Receber</div></div>
      </div>`;

    tbody.innerHTML = data.length ? data.map(d => {
      const cls = d.diasAtraso > 30 ? 'critico' : d.diasAtraso > 10 ? 'grave' : 'leve';
      const diasLabel = d.diasAtraso === 1 ? '1 dia' : `${d.diasAtraso} dias`;
      return `<tr>
        <td>
          <strong>${escHtml(d.nomeAluno)}</strong>
          ${d.statusAluno === 'bloqueado' ? '<br><span class="badge badge-bloqueado" style="font-size:.65rem">Bloqueado</span>' : ''}
        </td>
        <td>
          <div style="font-size:.82rem">${d.email}</div>
          ${d.telefone ? `<div style="font-size:.78rem;color:var(--gray-light)">${d.telefone}</div>` : ''}
        </td>
        <td style="font-size:.82rem">${escHtml(d.unidade)}</td>
        <td>${d.referencia}</td>
        <td>${d.vencimento}</td>
        <td><span class="dias-atraso-badge ${cls}">${diasLabel}</span></td>
        <td><strong style="color:var(--yellow)">${fmt.currency(d.valorFinal)}</strong></td>
        <td>${fmt.status(d.statusPagamento)}</td>
        <td style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" onclick="abrirConfirmarPag(${d.idPagamento},'${escHtml(d.nomeAluno)}',${d.valorFinal},'${d.referencia}')">✓ Confirmar</button>
          ${d.statusAluno !== 'bloqueado'
            ? `<button class="btn btn-ghost btn-sm" style="color:var(--red)" onclick="abrirModalStatusAdmin(${d.idAluno},'${escHtml(d.nomeAluno)}','ativo')" title="Bloquear aluno">🔒</button>`
            : ''}
        </td>
      </tr>`;
    }).join('') :
    '<tr><td colspan="9" style="text-align:center;color:var(--green);padding:32px;font-family:var(--font-title)">✓ Nenhum inadimplente no momento!</td></tr>';

  } catch (e) {
    toast('Erro ao carregar inadimplentes: ' + e.message, 'error');
  }
}

// ═══════════════════════════════════════════════════════════
//  UNIDADES
// ═══════════════════════════════════════════════════════════
async function loadUnidades() {
  const grid = document.getElementById('unidades-grid');
  grid.innerHTML = '<div class="loading-overlay"><div class="loading-spinner"></div></div>';
  try {
    const data = await api.get('/admin/unidades/stats');
    grid.innerHTML = data.map(u => `
      <div class="unidade-card">
        <div class="unidade-card-header">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
            <div style="font-family:var(--font-display);font-size:1.3rem;color:var(--yellow)">${escHtml(u.nome)}</div>
            <span class="badge badge-ativo">● Ativa</span>
          </div>
          <div style="font-size:.82rem;color:var(--gray-light)">📍 ${u.cidade}/${u.uf}</div>
          ${u.horarioFunc ? `<div style="font-size:.78rem;color:var(--gray-light);margin-top:4px">🕐 ${escHtml(u.horarioFunc)}</div>` : ''}
          ${u.telefone    ? `<div style="font-size:.78rem;color:var(--gray-light);margin-top:2px">📞 ${u.telefone}</div>` : ''}
        </div>
        <div class="unidade-card-body">
          <div class="unidade-stat">
            <span class="label">Total de Alunos</span>
            <span class="value">${u.totalAlunos}</span>
          </div>
          <div class="unidade-stat">
            <span class="label">Alunos Ativos</span>
            <span class="value" style="color:var(--green)">${u.alunosAtivos}</span>
          </div>
          <div class="unidade-stat">
            <span class="label">Professores</span>
            <span class="value">${u.totalProfessores}</span>
          </div>
          <div class="unidade-stat">
            <span class="label">Sem Professor</span>
            <span class="value" style="color:${u.alunosSemProfessor > 0 ? 'var(--orange)' : 'var(--green)'}">
              ${u.alunosSemProfessor}
              ${u.alunosSemProfessor > 0 ? `<button class="btn-assign" style="margin-left:8px;font-size:.7rem" onclick="showPage('alunos',null);setAlunoFilter('semProfessor',null)">Atribuir</button>` : ''}
            </span>
          </div>
          <div class="unidade-stat">
            <span class="label">Receita do Mês</span>
            <span class="value" style="color:var(--yellow)">${fmt.currency(u.receitaMes)}</span>
          </div>
        </div>
      </div>`).join('');
  } catch (e) {
    toast('Erro ao carregar unidades: ' + e.message, 'error');
    grid.innerHTML = '<div style="padding:40px;text-align:center;color:var(--gray-light)">Erro ao carregar unidades.</div>';
  }
}
