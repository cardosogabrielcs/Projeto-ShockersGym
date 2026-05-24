// ═══════════════════════════════════════════════════════════
//  SHOCKERS GYM — Aluno Dashboard
// ═══════════════════════════════════════════════════════════

let dashData = null;

// ─── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.requireAuth('aluno')) return;
  await loadDashboard();
  await loadFormasPagamento();
});

// ─── Page navigation ───────────────────────────────────────
function showPage(page, linkEl) {
  document.querySelectorAll('[id^="page-"]').forEach(p => p.classList.add('hidden'));
  document.getElementById(`page-${page}`).classList.remove('hidden');
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  if (linkEl) linkEl.classList.add('active');
}

// ─── Load dashboard data ───────────────────────────────────
async function loadDashboard() {
  try {
    dashData = await api.get('/aluno/dashboard');
    renderInicio();
    renderMatricula();
    renderTreinos();
    renderMensalidade();
  } catch (err) {
    toast('Erro ao carregar dados: ' + err.message, 'error');
  }
}

// ─── Inicio ────────────────────────────────────────────────
function renderInicio() {
  if (!dashData) return;
  const d = dashData;

  // Nome
  document.getElementById('nome-display').textContent = d.nomeAluno.split(' ')[0];

  // Status banner
  const bannerEl = document.getElementById('status-banner-container');
  if (d.status === 'bloqueado') {
    bannerEl.innerHTML = `
      <div class="status-banner bloqueado">
        <span class="status-banner-icon">🔒</span>
        <div>
          <strong>Cadastro Bloqueado</strong><br>
          <small>${d.motivoBloq || 'Entre em contato com a academia.'}</small>
        </div>
        <button class="btn btn-danger btn-sm" style="margin-left:auto" onclick="showPage('mensalidade',null)">
          Pagar Mensalidade
        </button>
      </div>`;
  } else if (d.status === 'ativo') {
    bannerEl.innerHTML = `
      <div class="status-banner ativo">
        <span class="status-banner-icon">✅</span>
        <strong>Cadastro Ativo — Bem-vindo, ${d.nomeAluno.split(' ')[0]}!</strong>
      </div>`;
  }

  // Stats
  document.getElementById('inicio-matricula').textContent = `#${d.matricula}`;
  document.getElementById('inicio-plano').textContent     = d.plano || '—';
  document.getElementById('inicio-treinos').textContent   = d.treinos?.length || 0;
  document.getElementById('inicio-professor').textContent = d.nomeProfessor || '—';

  // Treinos preview
  const treinosEl = document.getElementById('inicio-treinos-preview');
  if (!d.treinos?.length) {
    treinosEl.innerHTML = `<div class="empty-state" style="padding:30px 20px">
      <div class="empty-icon">🏋️</div><h3>Sem treinos</h3>
      <p>Seu professor ainda não criou treinos para você.</p></div>`;
  } else {
    treinosEl.innerHTML = `<div style="display:grid;gap:10px;padding:4px 0">` +
      d.treinos.slice(0, 2).map(t => `
        <div style="display:flex;align-items:center;gap:12px;padding:12px;background:var(--dark-3);border-radius:var(--radius)">
          <span style="font-size:1.5rem">🏋️</span>
          <div>
            <div style="font-family:var(--font-title);font-weight:700">${t.nome}</div>
            <div style="font-size:.8rem;color:var(--gray-light)">
              ${t.tipo || ''} ${t.nivel ? '· ' + t.nivel : ''} · ${t.exercicios?.length || 0} exercícios
            </div>
          </div>
        </div>
      `).join('') + `</div>`;
  }

  // Pagamento preview
  const pgEl = document.getElementById('inicio-pagamento-preview');
  const pgPendente = d.pagamentos?.find(p => p.status === 'pendente' || p.status === 'atrasado');
  if (!pgPendente) {
    pgEl.innerHTML = `<div style="display:flex;align-items:center;gap:12px;padding:12px 4px">
      <span style="color:var(--green);font-size:1.5rem">✅</span>
      <span style="font-family:var(--font-title);font-weight:600;color:var(--green)">Sem mensalidades pendentes</span>
    </div>`;
  } else {
    pgEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:8px 4px">
        <div>
          <div style="font-family:var(--font-title);font-weight:700">${pgPendente.plano}</div>
          <div style="font-size:.85rem;color:var(--gray-light)">
            Vencimento: ${pgPendente.vencimento} · ${fmt.status(pgPendente.status)}
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:12px">
          <span style="font-family:var(--font-display);font-size:1.8rem;color:var(--yellow)">${fmt.currency(pgPendente.valorFinal)}</span>
          <button class="btn btn-primary btn-sm" onclick="abrirPagamento(${pgPendente.idPagamento},'${pgPendente.plano}','${pgPendente.vencimento}',${pgPendente.valorFinal})">
            Pagar
          </button>
        </div>
      </div>`;
  }
}

// ─── Matrícula ─────────────────────────────────────────────
function renderMatricula() {
  if (!dashData) return;
  const d = dashData;

  document.getElementById('matricula-content').innerHTML = `
    <div class="matricula-card">
      <div class="matricula-avatar">💪</div>
      <div class="matricula-info">
        <h2>${d.nomeAluno}</h2>
        <div class="matricula-number">Matrícula #${d.matricula}</div>
        <div class="matricula-meta">
          ${d.unidade ? `<span>🏢 ${d.unidade}</span>` : ''}
          ${d.nomeProfessor ? `<span>👨‍🏫 ${d.nomeProfessor}</span>` : ''}
          ${d.plano ? `<span>📋 ${d.plano}</span>` : ''}
        </div>
      </div>
      <div style="margin-left:auto">${fmt.status(d.status)}</div>
    </div>

    ${d.status === 'bloqueado' ? `
    <div class="status-banner bloqueado" style="margin-bottom:24px">
      <span class="status-banner-icon">🔒</span>
      <div>
        <strong>Cadastro Bloqueado para Acesso à Academia</strong><br>
        <small>${d.motivoBloq || 'Verifique sua mensalidade.'}</small>
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-header">
        <div class="card-title"><span class="icon">📋</span> Informações do Plano</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;font-size:.9rem">
        <div><span style="color:var(--gray-light)">Plano</span><br><strong style="color:var(--yellow)">${d.plano || '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Valor</span><br><strong>${d.valorPlano ? fmt.currency(d.valorPlano) + '/mês' : '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Professor</span><br><strong>${d.nomeProfessor || '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Unidade</span><br><strong>${d.unidade || '—'}</strong></div>
        <div><span style="color:var(--gray-light)">Status</span><br>${fmt.status(d.status)}</div>
      </div>
    </div>

    ${d.ultimaAvaliacao ? `
    <div class="card" style="margin-top:16px">
      <div class="card-header">
        <div class="card-title"><span class="icon">📊</span> Última Avaliação Física</div>
        <small style="color:var(--gray-light)">${d.ultimaAvaliacao.data}</small>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:16px;font-size:.9rem">
        ${d.ultimaAvaliacao.pesoKg ? `<div><span style="color:var(--gray-light)">Peso</span><br><strong>${d.ultimaAvaliacao.pesoKg} kg</strong></div>` : ''}
        ${d.ultimaAvaliacao.alturaCm ? `<div><span style="color:var(--gray-light)">Altura</span><br><strong>${d.ultimaAvaliacao.alturaCm} cm</strong></div>` : ''}
        ${d.ultimaAvaliacao.imc ? `<div><span style="color:var(--gray-light)">IMC</span><br><strong>${d.ultimaAvaliacao.imc}</strong></div>` : ''}
        ${d.ultimaAvaliacao.percGordura ? `<div><span style="color:var(--gray-light)">% Gordura</span><br><strong>${d.ultimaAvaliacao.percGordura}%</strong></div>` : ''}
      </div>
    </div>` : ''}
  `;
}

// ─── Treinos ───────────────────────────────────────────────
function renderTreinos() {
  if (!dashData) return;
  const grid = document.getElementById('treinos-aluno-grid');

  if (!dashData.treinos?.length) {
    grid.innerHTML = `<div class="empty-state">
      <div class="empty-icon">🏋️</div>
      <h3>Nenhum treino ainda</h3>
      <p>Seu professor ainda não criou treinos personalizados para você.<br>
      Entre em contato com a academia.</p></div>`;
    return;
  }

  grid.innerHTML = dashData.treinos.map(t => `
    <div class="workout-card">
      <div class="workout-card-header">
        <div>
          <div class="workout-card-title">${t.nome}</div>
          <small style="color:var(--gray-light)">
            ${t.tipo ? t.tipo.charAt(0).toUpperCase() + t.tipo.slice(1) : ''} 
            ${t.nivel ? '· ' + t.nivel.charAt(0).toUpperCase() + t.nivel.slice(1) : ''}
            · Professor: ${t.nomeProfessor}
          </small>
        </div>
        <span class="badge ${t.ativo ? 'badge-ativo' : 'badge-bloqueado'}">${t.ativo ? '● Ativo' : '● Inativo'}</span>
      </div>
      <div class="workout-card-body">
        ${t.objetivo ? `<p style="font-size:.85rem;color:var(--gray-light);margin-bottom:14px">🎯 Objetivo: ${t.objetivo}</p>` : ''}
        ${t.observacoes ? `<p style="font-size:.85rem;color:var(--gray-light);margin-bottom:14px">📝 ${t.observacoes}</p>` : ''}

        ${(t.exercicios || []).map(e => `
          <div class="exercise-row">
            <div class="exercise-order">${e.ordem}</div>
            <div class="exercise-info">
              <div class="exercise-name">${e.nomeExercicio}</div>
              <div class="exercise-detail">
                ${e.grupoMuscular}${e.equipamento ? ' · ' + e.equipamento : ''}
                ${e.tecnica ? ' · Técnica: ' + e.tecnica : ''}
              </div>
              ${e.observacao ? `<div class="exercise-detail" style="color:var(--orange)">ℹ ${e.observacao}</div>` : ''}
            </div>
            <div class="exercise-tags">
              <span class="exercise-tag highlight">${e.series} séries × ${e.repeticoes} reps</span>
              ${e.cargaKg ? `<span class="exercise-tag">🏋️ ${e.cargaKg} kg</span>` : ''}
              ${e.descansoSeg ? `<span class="exercise-tag">⏱ ${e.descansoSeg}s</span>` : ''}
            </div>
          </div>
        `).join('')}

        <div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--dark-3);font-size:.75rem;color:var(--gray-light);display:flex;gap:16px;flex-wrap:wrap">
          <span>📅 Início: ${t.dataInicio}</span>
          ${t.dataFim ? `<span>🏁 Fim: ${t.dataFim}</span>` : ''}
          <span>💪 ${t.exercicios?.length || 0} exercícios</span>
        </div>
      </div>
    </div>
  `).join('');
}

// ─── Mensalidade ───────────────────────────────────────────
function renderMensalidade() {
  if (!dashData) return;
  const content = document.getElementById('mensalidade-content');

  if (!dashData.pagamentos?.length) {
    content.innerHTML = `<div class="empty-state">
      <div class="empty-icon">💳</div>
      <h3>Nenhuma mensalidade</h3>
      <p>Não há registros de pagamento ainda.</p></div>`;
    return;
  }

  const pendentes = dashData.pagamentos.filter(p => p.status === 'pendente' || p.status === 'atrasado');
  const pagos     = dashData.pagamentos.filter(p => p.status === 'pago');

  content.innerHTML = `
    ${pendentes.length ? `
    <div style="margin-bottom:24px">
      <h3 style="font-family:var(--font-title);font-size:1rem;color:var(--orange);text-transform:uppercase;letter-spacing:.08em;margin-bottom:14px">
        ⚠ Pendentes (${pendentes.length})
      </h3>
      ${pendentes.map(p => `
        <div class="payment-card ${p.status}" style="margin-bottom:12px">
          <div class="payment-info">
            <h4>${p.plano} — ${p.referencia}</h4>
            <small>Vencimento: ${p.vencimento} ${p.status === 'atrasado' ? '· <strong style="color:var(--red)">ATRASADO</strong>' : ''}</small>
          </div>
          <div style="display:flex;align-items:center;gap:16px">
            <div class="payment-value">${fmt.currency(p.valorFinal)}</div>
            ${fmt.status(p.status)}
            <button class="btn btn-primary" onclick="abrirPagamento(${p.idPagamento},'${p.plano}','${p.vencimento}',${p.valorFinal})">
              💳 Pagar Agora
            </button>
          </div>
        </div>
      `).join('')}
    </div>` : `
    <div class="status-banner ativo" style="margin-bottom:24px">
      <span class="status-banner-icon">✅</span>
      <strong>Todas as mensalidades estão em dia!</strong>
    </div>`}

    ${pagos.length ? `
    <div>
      <h3 style="font-family:var(--font-title);font-size:1rem;color:var(--gray-light);text-transform:uppercase;letter-spacing:.08em;margin-bottom:14px">
        ✓ Histórico de Pagamentos (${pagos.length})
      </h3>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Plano</th><th>Referência</th><th>Vencimento</th><th>Valor</th><th>Pago em</th><th>Forma</th></tr>
            </thead>
            <tbody>
              ${pagos.map(p => `
                <tr>
                  <td>${p.plano}</td>
                  <td>${p.referencia}</td>
                  <td>${p.vencimento}</td>
                  <td style="color:var(--yellow);font-family:var(--font-title);font-weight:700">${fmt.currency(p.valorFinal)}</td>
                  <td style="color:var(--green)">${p.dataPgto || '—'}</td>
                  <td><small style="color:var(--gray-light)">${p.formaPagamento || '—'}</small></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>` : ''}
  `;
}

// ─── Pagamento modal ───────────────────────────────────────
function abrirPagamento(idPagamento, plano, vencimento, valor) {
  document.getElementById('pagar-id-pagamento').value = idPagamento;
  document.getElementById('pagar-resumo').innerHTML = `
    <div style="display:grid;gap:8px;font-size:.9rem">
      <div><span style="color:var(--gray-light)">Plano:</span> <strong>${plano}</strong></div>
      <div><span style="color:var(--gray-light)">Vencimento:</span> <strong>${vencimento}</strong></div>
      <div style="margin-top:6px">
        <span style="color:var(--gray-light)">Valor a pagar:</span><br>
        <strong style="color:var(--yellow);font-family:var(--font-display);font-size:2rem">${fmt.currency(valor)}</strong>
      </div>
    </div>
  `;
  openModal('modal-pagar');
}

async function loadFormasPagamento() {
  try {
    const formas = await api.get('/aluno/formas-pagamento');
    const sel = document.getElementById('pagar-forma');
    sel.innerHTML = '<option value="">Selecione a forma de pagamento</option>' +
      formas.map(f => `<option value="${f.idForma}">${f.descricao}</option>`).join('');
  } catch {
    // fallback
    document.getElementById('pagar-forma').innerHTML = `
      <option value="">Selecione</option>
      <option value="3">PIX</option>
      <option value="1">Cartão de Crédito</option>
      <option value="2">Cartão de Débito</option>
      <option value="4">Boleto</option>
      <option value="5">Dinheiro</option>
    `;
  }
}

async function confirmarPagamento() {
  const idPagamento = parseInt(document.getElementById('pagar-id-pagamento').value);
  const idForma     = parseInt(document.getElementById('pagar-forma').value);

  if (!idForma) {
    toast('Selecione uma forma de pagamento.', 'error');
    return;
  }

  const btn = document.getElementById('btn-confirmar-pagamento');
  setLoading(btn, true);
  try {
    const res = await api.post('/aluno/pagar', { idPagamento, idForma });
    toast(res.message || 'Pagamento confirmado! ⚡', 'success');
    closeModal('modal-pagar');
    dashData = null;
    await loadDashboard();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}
