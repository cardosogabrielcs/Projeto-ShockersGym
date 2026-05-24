// ═══════════════════════════════════════════════════════════
//  SHOCKERS GYM — Professor Dashboard
// ═══════════════════════════════════════════════════════════

let allAlunos = [];
let allTreinos = [];
let allPagamentos = [];
let allExercicios = [];
let exercicioRows = 0;

// ─── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth('professor')) return;
  loadDashboard();
  document.getElementById('treino-data').valueAsDate = new Date();
  document.getElementById('status-novo').addEventListener('change', function () {
    document.getElementById('motivo-group').style.display =
      this.value === 'bloqueado' ? 'block' : 'none';
  });
  document.getElementById('motivo-group').style.display = 'none';
});

// ─── Page navigation ───────────────────────────────────────
function showPage(page, linkEl) {
  document.querySelectorAll('[id^="page-"]').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${page}`).classList.remove('hidden');
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  if (linkEl) linkEl.classList.add('active');
  if (page === 'alunos' && !allAlunos.length) loadAlunos();
  if (page === 'treinos' && !allTreinos.length) loadTreinos();
  if (page === 'pagamentos' && !allPagamentos.length) loadPagamentos();
}

// ─── Dashboard ─────────────────────────────────────────────
async function loadDashboard() {
  try {
    const data = await api.get('/professor/dashboard');
    document.getElementById('stat-total').textContent      = data.totalAlunos;
    document.getElementById('stat-ativos').textContent     = data.alunosAtivos;
    document.getElementById('stat-bloqueados').textContent = data.alunosBloqueados;
    document.getElementById('stat-treinos').textContent    = data.treinosCriados;
    document.getElementById('stat-pendentes').textContent  = data.pagamentosPendentes;

    allAlunos = data.alunos || [];
    renderRecentAlunos(allAlunos.slice(0, 5));
  } catch (err) {
    toast('Erro ao carregar dashboard: ' + err.message, 'error');
  }
}

function renderRecentAlunos(alunos) {
  const tbody = document.getElementById('recent-alunos-body');
  if (!alunos.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">👥</div><h3>Nenhum aluno</h3><p>Seus alunos aparecerão aqui.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = alunos.map(a => `
    <tr>
      <td><strong>${a.nome}</strong><br><small style="color:var(--gray-light)">${a.email}</small></td>
      <td>${a.plano || '<span style="color:var(--gray-light)">—</span>'}</td>
      <td>${fmt.status(a.status)}</td>
      <td><small>${a.dataMatricula}</small></td>
      <td>
        <button class="btn btn-ghost btn-sm" onclick="verAluno(${a.idAluno})">Ver</button>
        <button class="btn btn-outline btn-sm" onclick="abrirStatus(${a.idAluno},'${a.status}')">Status</button>
      </td>
    </tr>
  `).join('');
}

// ─── Alunos ────────────────────────────────────────────────
async function loadAlunos() {
  try {
    allAlunos = await api.get('/professor/alunos');
    renderAlunos(allAlunos);
    populateAlunoFilter();
  } catch (err) {
    toast('Erro ao carregar alunos: ' + err.message, 'error');
  }
}

function renderAlunos(alunos) {
  const tbody = document.getElementById('alunos-body');
  if (!alunos.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">👥</div><h3>Nenhum aluno encontrado</h3></div></td></tr>`;
    return;
  }
  tbody.innerHTML = alunos.map(a => `
    <tr>
      <td>
        <strong>${a.nome}</strong><br>
        <small style="color:var(--gray-light)">${a.email}</small>
      </td>
      <td><small>${a.cpf}</small></td>
      <td>${a.plano || '—'} ${a.valorPlano ? `<br><small style="color:var(--yellow)">${fmt.currency(a.valorPlano)}</small>` : ''}</td>
      <td><small>${a.unidade || '—'}</small></td>
      <td><small style="color:var(--gray-light)">${a.objetivo || '—'}</small></td>
      <td>
        ${fmt.status(a.status)}
        ${a.motivoBloq ? `<br><small style="color:var(--red);font-size:.72rem">${a.motivoBloq}</small>` : ''}
      </td>
      <td><small>${a.dataMatricula}</small></td>
      <td style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" onclick="verAluno(${a.idAluno})" title="Ver perfil">👁</button>
        <button class="btn btn-outline btn-sm" onclick="abrirStatus(${a.idAluno},'${a.status}')" title="Alterar status">⚙</button>
        <button class="btn btn-ghost btn-sm" onclick="verTreinosAluno(${a.idAluno},'${a.nome}')" title="Ver treinos">🏋️</button>
      </td>
    </tr>
  `).join('');
}

function filterAlunos() {
  const q      = document.getElementById('aluno-search').value.toLowerCase();
  const status = document.getElementById('aluno-filter-status').value;
  const filtered = allAlunos.filter(a => {
    const matchQ = !q || a.nome.toLowerCase().includes(q) || a.cpf.includes(q);
    const matchS = !status || a.status === status;
    return matchQ && matchS;
  });
  renderAlunos(filtered);
}

function populateAlunoFilter() {
  const sel = document.getElementById('treino-filter-aluno');
  sel.innerHTML = '<option value="">Todos os alunos</option>' +
    allAlunos.map(a => `<option value="${a.idAluno}">${a.nome}</option>`).join('');

  const sel2 = document.getElementById('treino-aluno');
  sel2.innerHTML = '<option value="">Selecione o aluno</option>' +
    allAlunos.map(a => `<option value="${a.idAluno}">${a.nome}</option>`).join('');
}

// ─── Ver aluno detalhe ─────────────────────────────────────
async function verAluno(id) {
  try {
    const a = await api.get(`/professor/aluno/${id}`);
    const u = a.usuario || {};
    document.getElementById('modal-aluno-body').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:.9rem">
        <div><span style="color:var(--gray-light)">Nome</span><br><strong>${u.nome || '—'}</strong></div>
        <div><span style="color:var(--gray-light)">E-mail</span><br><strong>${u.email || '—'}</strong></div>
        <div><span style="color:var(--gray-light)">CPF</span><br><strong>${a.cpf}</strong></div>
        <div><span style="color:var(--gray-light)">Telefone</span><br><strong>${a.telefone || '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Nascimento</span><br><strong>${a.dataNasc || '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Sexo</span><br><strong>${a.sexo === 'M' ? 'Masculino' : a.sexo === 'F' ? 'Feminino' : 'Outro'}</strong></div>
        <div><span style="color:var(--gray-light)">Peso</span><br><strong>${a.pesoKg ? a.pesoKg + ' kg' : '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Altura</span><br><strong>${a.alturaCm ? a.alturaCm + ' cm' : '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Objetivo</span><br><strong>${a.objetivo || '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Status</span><br>${fmt.status(a.status)}</div>
        <div style="grid-column:span 2"><span style="color:var(--gray-light)">Matrícula</span><br>
          <strong>#${String(a.idAluno).padStart(6,'0')} desde ${a.dataMatricula}</strong></div>
        ${a.restricaoMed ? `<div style="grid-column:span 2"><span style="color:var(--red)">⚠ Restrição Médica</span><br><strong>${a.restricaoMed}</strong></div>` : ''}
      </div>
      <div style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-outline btn-sm" onclick="abrirStatus(${a.idAluno},'${a.status}');closeModal('modal-aluno')">⚙ Alterar Status</button>
        <button class="btn btn-ghost btn-sm" onclick="showPage('treinos',null);closeModal('modal-aluno')">🏋️ Ver Treinos</button>
      </div>
    `;
    openModal('modal-aluno');
  } catch (err) {
    toast('Erro ao carregar aluno: ' + err.message, 'error');
  }
}

// ─── Status aluno ──────────────────────────────────────────
function abrirStatus(id, statusAtual) {
  document.getElementById('status-aluno-id').value = id;
  document.getElementById('status-novo').value = statusAtual;
  document.getElementById('status-motivo').value = '';
  document.getElementById('motivo-group').style.display =
    statusAtual === 'bloqueado' ? 'block' : 'none';
  openModal('modal-status');
}

async function confirmarStatus() {
  const id     = parseInt(document.getElementById('status-aluno-id').value);
  const status = document.getElementById('status-novo').value;
  const motivo = document.getElementById('status-motivo').value;

  if (status === 'bloqueado' && !motivo.trim()) {
    toast('Informe o motivo do bloqueio.', 'error');
    return;
  }

  const btn = document.getElementById('btn-confirm-status');
  setLoading(btn, true);
  try {
    await api.put('/professor/aluno/status', { idAluno: id, status, motivo });
    toast('Status atualizado com sucesso!', 'success');
    closeModal('modal-status');
    allAlunos = allAlunos.map(a =>
      a.idAluno === id ? { ...a, status, motivoBloq: motivo || null } : a
    );
    renderAlunos(allAlunos);
    loadDashboard();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ─── Treinos ───────────────────────────────────────────────
async function loadTreinos() {
  try {
    allTreinos = await api.get('/professor/treinos');
    renderTreinos(allTreinos);
    if (!allAlunos.length) await loadAlunos();
    populateAlunoFilter();
  } catch (err) {
    toast('Erro ao carregar treinos: ' + err.message, 'error');
  }
}

function renderTreinos(treinos) {
  const grid = document.getElementById('treinos-grid');
  if (!treinos.length) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">🏋️</div><h3>Nenhum treino criado</h3><p>Crie o primeiro treino para um aluno.</p></div>`;
    return;
  }
  grid.innerHTML = treinos.map(t => `
    <div class="workout-card">
      <div class="workout-card-header">
        <div>
          <div class="workout-card-title">${t.nome}</div>
          <small style="color:var(--gray-light)">
            ${t.tipo || ''} ${t.nivel ? `· ${t.nivel}` : ''} · 👤 ${t.nomeAluno}
          </small>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="badge ${t.ativo ? 'badge-ativo' : 'badge-bloqueado'}">${t.ativo ? 'Ativo' : 'Inativo'}</span>
          <button class="btn btn-danger btn-sm" onclick="removerTreino(${t.idTreino})" title="Remover">🗑</button>
        </div>
      </div>
      <div class="workout-card-body">
        ${t.objetivo ? `<p style="font-size:.85rem;color:var(--gray-light);margin-bottom:14px">🎯 ${t.objetivo}</p>` : ''}
        ${(t.exercicios || []).map(e => `
          <div class="exercise-row">
            <div class="exercise-order">${e.ordem}</div>
            <div class="exercise-info">
              <div class="exercise-name">${e.nomeExercicio}</div>
              <div class="exercise-detail">${e.grupoMuscular}${e.equipamento ? ' · ' + e.equipamento : ''}</div>
            </div>
            <div class="exercise-tags">
              <span class="exercise-tag highlight">${e.series}x${e.repeticoes}</span>
              ${e.cargaKg ? `<span class="exercise-tag">${e.cargaKg}kg</span>` : ''}
              ${e.descansoSeg ? `<span class="exercise-tag">${e.descansoSeg}s</span>` : ''}
            </div>
          </div>
        `).join('')}
        <div style="margin-top:12px;font-size:.75rem;color:var(--gray-light)">
          Início: ${t.dataInicio} ${t.dataFim ? '· Fim: ' + t.dataFim : ''}
          · Professor: ${t.nomeProfessor}
        </div>
      </div>
    </div>
  `).join('');
}

function filterTreinos() {
  const q       = document.getElementById('treino-search').value.toLowerCase();
  const alunoId = parseInt(document.getElementById('treino-filter-aluno').value) || 0;
  const filtered = allTreinos.filter(t => {
    const matchQ = !q || t.nome.toLowerCase().includes(q) || t.nomeAluno.toLowerCase().includes(q);
    const matchA = !alunoId || t.idAluno === alunoId;
    return matchQ && matchA;
  });
  renderTreinos(filtered);
}

// BUG CORRIGIDO: race condition — showPage() disparava loadTreinos() async sem await,
// depois filterTreinos() rodava imediatamente sobre allTreinos ainda vazio.
// Garantir carregamento antes de navegar e filtrar.
async function verTreinosAluno(idAluno, nome) {
  if (!allTreinos.length) await loadTreinos();
  showPage('treinos', null);
  document.getElementById('treino-filter-aluno').value = idAluno;
  filterTreinos();
  toast(`Filtrando treinos de ${nome}`, 'info');
}

async function removerTreino(id) {
  if (!confirm('Remover este treino? Esta ação não pode ser desfeita.')) return;
  try {
    await api.delete(`/professor/treino/${id}`);
    toast('Treino removido.', 'success');
    allTreinos = allTreinos.filter(t => t.idTreino !== id);
    renderTreinos(allTreinos);
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ─── Exercicios (para o form) ──────────────────────────────
async function loadExercicios() {
  if (allExercicios.length) return;
  try {
    allExercicios = await api.get('/professor/exercicios');
  } catch {
    allExercicios = [];
  }
  // Add initial row if none
  if (!document.querySelectorAll('.ex-row').length) addExercicioRow();
}

function addExercicioRow() {
  exercicioRows++;
  const n = exercicioRows;
  // BUG CORRIGIDO: ExercicioDto.Nome serializa como 'nome' em camelCase, não 'nomeExercicio'
  const options = allExercicios.map(e =>
    `<option value="${e.idExercicio}">${e.grupoMuscular} — ${e.nome}${e.equipamento ? ' (' + e.equipamento + ')' : ''}</option>`
  ).join('');
  const row = document.createElement('div');
  row.className = 'ex-row';
  row.id = `ex-row-${n}`;
  row.style.cssText = 'background:var(--dark-3);border-radius:var(--radius);padding:14px;margin-bottom:10px';
  row.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <span style="color:var(--yellow);font-family:var(--font-title);font-weight:700;font-size:.85rem">Exercício #${n}</span>
      <button type="button" class="btn btn-danger btn-sm" onclick="document.getElementById('ex-row-${n}').remove()">✕</button>
    </div>
    <div class="form-group">
      <label class="form-label">Exercício *</label>
      <select class="form-control ex-exercicio" required>
        <option value="">Selecione</option>${options}
      </select>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:10px">
      <div class="form-group"><label class="form-label">Séries *</label>
        <input type="number" class="form-control ex-series" min="1" value="3" required></div>
      <div class="form-group"><label class="form-label">Reps *</label>
        <input type="text" class="form-control ex-reps" value="12" required></div>
      <div class="form-group"><label class="form-label">Carga (kg)</label>
        <input type="number" class="form-control ex-carga" step="0.5" min="0" placeholder="—"></div>
      <div class="form-group"><label class="form-label">Descanso (s)</label>
        <input type="number" class="form-control ex-descanso" value="60" min="0"></div>
    </div>
    <div class="form-group"><label class="form-label">Técnica / Obs</label>
      <input type="text" class="form-control ex-tecnica" placeholder="Ex: Excêntrico lento..."></div>
  `;
  document.getElementById('exercicios-rows').appendChild(row);
}

async function submitTreino(e) {
  e.preventDefault();
  const rows = document.querySelectorAll('.ex-row');
  if (!rows.length) { toast('Adicione pelo menos um exercício.', 'error'); return; }

  const exercicios = [];
  let ordem = 1;
  for (const row of rows) {
    const sel = row.querySelector('.ex-exercicio');
    if (!sel.value) { toast('Selecione um exercício em todos os campos.', 'error'); return; }
    exercicios.push({
      idExercicio: parseInt(sel.value),
      ordem: ordem++,
      series:     parseInt(row.querySelector('.ex-series').value),
      repeticoes: row.querySelector('.ex-reps').value,
      cargaKg:    parseFloat(row.querySelector('.ex-carga').value) || null,
      descansoSeg:parseInt(row.querySelector('.ex-descanso').value) || null,
      tecnica:    row.querySelector('.ex-tecnica').value || null,
      observacao: null,
    });
  }

  const body = {
    idAluno:     parseInt(document.getElementById('treino-aluno').value),
    nome:        document.getElementById('treino-nome').value,
    tipo:        document.getElementById('treino-tipo').value,
    nivel:       document.getElementById('treino-nivel').value,
    objetivo:    document.getElementById('treino-objetivo').value || null,
    observacoes: document.getElementById('treino-obs').value || null,
    dataInicio:  document.getElementById('treino-data').value,
    dataFim:     null,
    exercicios,
  };

  const btn = document.getElementById('btn-submit-treino');
  setLoading(btn, true);
  try {
    await api.post('/professor/treino', body);
    toast('Treino criado com sucesso! ⚡', 'success');
    closeModal('modal-novo-treino');
    allTreinos = [];
    await loadTreinos();
    document.getElementById('exercicios-rows').innerHTML = '';
    exercicioRows = 0;
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ─── Pagamentos ────────────────────────────────────────────
async function loadPagamentos() {
  try {
    allPagamentos = await api.get('/professor/pagamentos');
    renderPagamentos(allPagamentos);
  } catch (err) {
    toast('Erro ao carregar mensalidades: ' + err.message, 'error');
  }
}

function renderPagamentos(pagamentos) {
  const tbody = document.getElementById('pagamentos-body');
  if (!pagamentos.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">💳</div><h3>Nenhum pagamento</h3></div></td></tr>`;
    return;
  }
  tbody.innerHTML = pagamentos.map(p => `
    <tr>
      <td><strong>${p.nomeAluno}</strong></td>
      <td>${p.plano}</td>
      <td>${p.referencia}</td>
      <td>${p.vencimento}</td>
      <td style="color:var(--yellow);font-family:var(--font-title);font-weight:700">${fmt.currency(p.valorFinal)}</td>
      <td>${fmt.status(p.status)}</td>
      <td>${p.dataPgto || '<span style="color:var(--gray-light)">—</span>'}</td>
      <td><small style="color:var(--gray-light)">${p.formaPagamento || '—'}</small></td>
    </tr>
  `).join('');
}

function filterPagamentos() {
  const status = document.getElementById('pg-filter-status').value;
  const filtered = status ? allPagamentos.filter(p => p.status === status) : allPagamentos;
  renderPagamentos(filtered);
}
