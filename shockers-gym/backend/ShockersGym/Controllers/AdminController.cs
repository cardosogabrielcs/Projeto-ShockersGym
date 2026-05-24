using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ShockersGym.Data;
using ShockersGym.DTOs;
using ShockersGym.Models;
using System.Security.Claims;
using BCrypt.Net;

namespace ShockersGym.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "admin")]
    public class AdminController : ControllerBase
    {
        private readonly AppDbContext _db;

        public AdminController(AppDbContext db) => _db = db;

        // ══════════════════════════════════════════════════
        //  DASHBOARD
        // ══════════════════════════════════════════════════

        // GET /api/admin/dashboard
        [HttpGet("dashboard")]
        public async Task<IActionResult> Dashboard()
        {
            var alunos = await _db.Alunos
                .Include(a => a.Usuario)
                .Include(a => a.Plano)
                .Include(a => a.Unidade)
                .Include(a => a.Professor!.Usuario)
                .OrderByDescending(a => a.DataMatricula)
                .ToListAsync();

            var professores = await _db.Professores
                .Include(p => p.Usuario)
                .Include(p => p.Unidade)
                .Where(p => p.Ativo)
                .ToListAsync();

            var totalTreinos = await _db.Treinos.CountAsync();

            var mes = DateTime.Today;
            var refMes = mes.ToString("yyyy-MM");
            var receitaMes = await _db.Pagamentos
                .Where(p => p.Status == "pago" && p.Referencia == refMes)
                .SumAsync(p => (decimal?)p.ValorFinal) ?? 0;

            var pgPendentes = await _db.Pagamentos.CountAsync(p => p.Status == "pendente");
            var pgAtrasados = await _db.Pagamentos.CountAsync(p => p.Status == "atrasado");

            // Alunos sem professor
            var alunosSemProf = alunos.Where(a => a.IdProfessor == null).ToList();

            // Alunos sem nenhum treino ativo
            var alunosComTreino = await _db.Treinos
                .Where(t => t.Ativo)
                .Select(t => t.IdAluno)
                .Distinct()
                .ToListAsync();

            var alunosSemTreino = alunos.Count(a => !alunosComTreino.Contains(a.IdAluno));

            // Contagem de treinos por aluno
            var treinosPorAluno = await _db.Treinos
                .Where(t => t.Ativo)
                .GroupBy(t => t.IdAluno)
                .Select(g => new { IdAluno = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.IdAluno, x => x.Count);

            // Pagamento pendente por aluno
            var alunosComPendencia = await _db.Pagamentos
                .Where(p => p.Status == "pendente" || p.Status == "atrasado")
                .Select(p => p.IdAluno)
                .Distinct()
                .ToListAsync();

            var toDto = (Aluno a) => new AlunoAdminDto(
                a.IdAluno,
                a.Usuario?.Nome ?? "",
                a.Usuario?.Email ?? "",
                a.Cpf,
                a.Status,
                a.MotivoBloq,
                a.DataMatricula.ToString("dd/MM/yyyy"),
                a.Plano?.Nome,
                a.Plano?.Valor,
                a.IdProfessor,
                a.Professor?.Usuario?.Nome,
                a.Unidade?.Nome,
                a.IdUnidade,
                a.Objetivo,
                a.PesoKg,
                a.AlturaCm,
                treinosPorAluno.TryGetValue(a.IdAluno, out var tc) ? tc : 0,
                alunosComPendencia.Contains(a.IdAluno)
            );

            return Ok(new DashboardAdminDto(
                alunos.Count,
                alunos.Count(a => a.Status == "ativo"),
                alunos.Count(a => a.Status == "bloqueado"),
                alunosSemProf.Count,
                alunosSemTreino,
                professores.Count,
                totalTreinos,
                pgPendentes,
                pgAtrasados,
                receitaMes,
                alunos.Take(10).Select(toDto).ToList(),
                alunosSemProf.Select(toDto).ToList()
            ));
        }

        // ══════════════════════════════════════════════════
        //  ALUNOS
        // ══════════════════════════════════════════════════

        // GET /api/admin/alunos
        [HttpGet("alunos")]
        public async Task<IActionResult> GetAlunos(
            [FromQuery] string? status,
            [FromQuery] bool? semProfessor,
            [FromQuery] bool? semTreino,
            [FromQuery] string? q)
        {
            var query = _db.Alunos
                .Include(a => a.Usuario)
                .Include(a => a.Plano)
                .Include(a => a.Unidade)
                .Include(a => a.Professor!.Usuario)
                .AsQueryable();

            if (!string.IsNullOrEmpty(status))
                query = query.Where(a => a.Status == status);

            if (semProfessor == true)
                query = query.Where(a => a.IdProfessor == null);

            if (!string.IsNullOrEmpty(q))
                query = query.Where(a =>
                    a.Usuario!.Nome.ToLower().Contains(q.ToLower()) ||
                    a.Cpf.Contains(q) ||
                    a.Usuario.Email.ToLower().Contains(q.ToLower()));

            var alunos = await query.OrderBy(a => a.Usuario!.Nome).ToListAsync();

            var alunosComTreino = await _db.Treinos
                .Where(t => t.Ativo)
                .Select(t => t.IdAluno)
                .Distinct()
                .ToListAsync();

            if (semTreino == true)
                alunos = alunos.Where(a => !alunosComTreino.Contains(a.IdAluno)).ToList();

            var treinosPorAluno = await _db.Treinos
                .Where(t => t.Ativo)
                .GroupBy(t => t.IdAluno)
                .Select(g => new { IdAluno = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.IdAluno, x => x.Count);

            var alunosComPendencia = await _db.Pagamentos
                .Where(p => p.Status == "pendente" || p.Status == "atrasado")
                .Select(p => p.IdAluno)
                .Distinct()
                .ToListAsync();

            var result = alunos.Select(a => new AlunoAdminDto(
                a.IdAluno,
                a.Usuario?.Nome ?? "",
                a.Usuario?.Email ?? "",
                a.Cpf,
                a.Status,
                a.MotivoBloq,
                a.DataMatricula.ToString("dd/MM/yyyy"),
                a.Plano?.Nome,
                a.Plano?.Valor,
                a.IdProfessor,
                a.Professor?.Usuario?.Nome,
                a.Unidade?.Nome,
                a.IdUnidade,
                a.Objetivo,
                a.PesoKg,
                a.AlturaCm,
                treinosPorAluno.TryGetValue(a.IdAluno, out var tc) ? tc : 0,
                alunosComPendencia.Contains(a.IdAluno)
            )).ToList();

            return Ok(result);
        }

        // ── ATRIBUIR PROFESSOR A ALUNO (feature principal) ──────
        // PUT /api/admin/alunos/atribuir-professor
        [HttpPut("alunos/atribuir-professor")]
        public async Task<IActionResult> AtribuirProfessor([FromBody] AtribuirProfessorRequest req)
        {
            var aluno = await _db.Alunos
                .Include(a => a.Usuario)
                .FirstOrDefaultAsync(a => a.IdAluno == req.IdAluno);

            if (aluno == null)
                return NotFound(new { message = "Aluno não encontrado." });

            if (req.IdProfessor == 0)
            {
                // Remover professor
                aluno.IdProfessor = null;
                aluno.AtualizadoEm = DateTime.UtcNow;
                await _db.SaveChangesAsync();
                return Ok(new { message = $"Professor removido de {aluno.Usuario?.Nome}." });
            }

            var professor = await _db.Professores
                .Include(p => p.Usuario)
                .FirstOrDefaultAsync(p => p.IdProfessor == req.IdProfessor && p.Ativo);

            if (professor == null)
                return NotFound(new { message = "Professor não encontrado ou inativo." });

            aluno.IdProfessor = req.IdProfessor;
            aluno.AtualizadoEm = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(new { message = $"Professor {professor.Usuario?.Nome} atribuído a {aluno.Usuario?.Nome} com sucesso!" });
        }

        // ── ATUALIZAR STATUS / PLANO DO ALUNO ───────────────────
        // PUT /api/admin/alunos/atualizar
        [HttpPut("alunos/atualizar")]
        public async Task<IActionResult> AtualizarAluno([FromBody] AtualizarAlunoAdminRequest req)
        {
            var aluno = await _db.Alunos.FindAsync(req.IdAluno);
            if (aluno == null)
                return NotFound(new { message = "Aluno não encontrado." });

            if (!string.IsNullOrEmpty(req.Status))
            {
                aluno.Status = req.Status;
                aluno.MotivoBloq = req.Status == "bloqueado" ? req.Motivo : null;
                if (req.Status == "cancelado") aluno.DataCancel = DateOnly.FromDateTime(DateTime.Today);
            }

            if (req.IdPlano.HasValue) aluno.IdPlano = req.IdPlano;
            if (req.IdProfessor.HasValue) aluno.IdProfessor = req.IdProfessor == 0 ? null : req.IdProfessor;

            aluno.AtualizadoEm = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(new { message = "Aluno atualizado com sucesso." });
        }

        // ══════════════════════════════════════════════════
        //  PROFESSORES
        // ══════════════════════════════════════════════════

        // GET /api/admin/professores
        [HttpGet("professores")]
        public async Task<IActionResult> GetProfessores()
        {
            var professores = await _db.Professores
                .Include(p => p.Usuario)
                .Include(p => p.Unidade)
                .OrderBy(p => p.Usuario!.Nome)
                .ToListAsync();

            var alunosPorProf = await _db.Alunos
                .Where(a => a.IdProfessor != null)
                .GroupBy(a => a.IdProfessor)
                .Select(g => new { IdProfessor = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.IdProfessor!.Value, x => x.Count);

            var result = professores.Select(p => new ProfessorAdminDto(
                p.IdProfessor,
                p.IdUsuario,
                p.Usuario?.Nome ?? "",
                p.Usuario?.Email ?? "",
                p.Cpf,
                p.Cref,
                p.Especialidade,
                p.Formacao,
                p.DataAdmissao.ToString("dd/MM/yyyy"),
                p.Ativo,
                p.Unidade?.Nome ?? "",
                alunosPorProf.TryGetValue(p.IdProfessor, out var cnt) ? cnt : 0
            )).ToList();

            return Ok(result);
        }

        // POST /api/admin/professores
        [HttpPost("professores")]
        public async Task<IActionResult> CriarProfessor([FromBody] CriarProfessorRequest req)
        {
            if (await _db.Usuarios.AnyAsync(u => u.Email == req.Email))
                return Conflict(new { message = "E-mail já cadastrado." });

            if (await _db.Professores.AnyAsync(p => p.Cpf == req.Cpf))
                return Conflict(new { message = "CPF já cadastrado." });

            var unidade = await _db.Unidades.FindAsync(req.IdUnidade);
            if (unidade == null) return BadRequest(new { message = "Unidade não encontrada." });

            var usuario = new Usuario
            {
                Nome = req.Nome,
                Email = req.Email,
                SenhaHash = BCrypt.Net.BCrypt.HashPassword(req.Senha),
                Perfil = "professor",
                Ativo = true,
                CriadoEm = DateTime.UtcNow,
                AtualizadoEm = DateTime.UtcNow
            };
            _db.Usuarios.Add(usuario);
            await _db.SaveChangesAsync();

            var professor = new Professor
            {
                IdUsuario = usuario.IdUsuario,
                IdUnidade = req.IdUnidade,
                Cpf = req.Cpf,
                Rg = req.Rg,
                DataNasc = string.IsNullOrEmpty(req.DataNasc) ? null : DateOnly.Parse(req.DataNasc),
                Sexo = req.Sexo,
                Telefone = req.Telefone,
                Cref = req.Cref,
                Especialidade = req.Especialidade,
                Formacao = req.Formacao,
                DataAdmissao = DateOnly.FromDateTime(DateTime.Today),
                Ativo = true,
                CriadoEm = DateTime.UtcNow,
                AtualizadoEm = DateTime.UtcNow
            };
            _db.Professores.Add(professor);
            await _db.SaveChangesAsync();

            return Ok(new { message = $"Professor {req.Nome} cadastrado com sucesso!", idProfessor = professor.IdProfessor });
        }

        // PUT /api/admin/professores/{id}/status
        [HttpPut("professores/{id}/status")]
        public async Task<IActionResult> ToggleProfessor(int id)
        {
            var prof = await _db.Professores.Include(p => p.Usuario).FirstOrDefaultAsync(p => p.IdProfessor == id);
            if (prof == null) return NotFound();

            prof.Ativo = !prof.Ativo;
            if (prof.Usuario != null) prof.Usuario.Ativo = prof.Ativo;
            prof.AtualizadoEm = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(new { message = $"Professor {(prof.Ativo ? "ativado" : "desativado")} com sucesso." });
        }

        // ══════════════════════════════════════════════════
        //  PAGAMENTOS (visão global)
        // ══════════════════════════════════════════════════

        // GET /api/admin/pagamentos
        [HttpGet("pagamentos")]
        public async Task<IActionResult> GetPagamentos([FromQuery] string? status)
        {
            var query = _db.Pagamentos
                .Include(p => p.Aluno!.Usuario)
                .Include(p => p.Plano)
                .Include(p => p.FormaPagamento)
                .Include(p => p.Aluno!.Unidade)
                .AsQueryable();

            if (!string.IsNullOrEmpty(status))
                query = query.Where(p => p.Status == status);

            var pags = await query.OrderByDescending(p => p.Vencimento).ToListAsync();

            var result = pags.Select(p => new PagamentoAdminDto(
                p.IdPagamento,
                p.Aluno?.IdAluno ?? 0,
                p.Aluno?.Usuario?.Nome ?? "",
                p.Aluno?.Usuario?.Email ?? "",
                p.Plano?.Nome ?? "",
                p.ValorFinal,
                p.Referencia,
                p.Vencimento.ToString("dd/MM/yyyy"),
                p.DataPgto?.ToString("dd/MM/yyyy"),
                p.Status,
                p.FormaPagamento?.Descricao,
                p.Aluno?.Unidade?.Nome
            )).ToList();

            return Ok(result);
        }

        // PUT /api/admin/pagamentos/{id}/confirmar
        [HttpPut("pagamentos/{id}/confirmar")]
        public async Task<IActionResult> ConfirmarPagamento(int id, [FromBody] ConfirmarPagamentoAdminRequest req)
        {
            var pag = await _db.Pagamentos
                .Include(p => p.Plano)
                .Include(p => p.Aluno)
                .FirstOrDefaultAsync(p => p.IdPagamento == id);

            if (pag == null) return NotFound(new { message = "Pagamento não encontrado." });
            if (pag.Status == "pago") return BadRequest(new { message = "Pagamento já confirmado." });

            pag.Status = "pago";
            pag.IdForma = req.IdForma;
            pag.DataPgto = DateOnly.FromDateTime(DateTime.Today);
            pag.AtualizadoEm = DateTime.UtcNow;

            // Reativar aluno se estava bloqueado
            if (pag.Aluno != null && pag.Aluno.Status == "bloqueado")
            {
                pag.Aluno.Status = "ativo";
                pag.Aluno.MotivoBloq = null;
                pag.Aluno.AtualizadoEm = DateTime.UtcNow;
            }

            await _db.SaveChangesAsync();
            return Ok(new { message = "Pagamento confirmado com sucesso." });
        }

        // POST /api/admin/pagamentos/gerar
        [HttpPost("pagamentos/gerar")]
        public async Task<IActionResult> GerarCobranca([FromBody] GerarCobrancaRequest req)
        {
            var aluno = await _db.Alunos.FindAsync(req.IdAluno);
            if (aluno == null) return NotFound(new { message = "Aluno não encontrado." });

            var plano = await _db.Planos.FindAsync(req.IdPlano);
            if (plano == null) return NotFound(new { message = "Plano não encontrado." });

            var existe = await _db.Pagamentos.AnyAsync(p =>
                p.IdAluno == req.IdAluno && p.Referencia == req.Referencia);

            if (existe) return Conflict(new { message = "Já existe cobrança para esse mês." });

            var pag = new Pagamento
            {
                IdAluno = req.IdAluno,
                IdPlano = req.IdPlano,
                ValorBruto = plano.Valor,
                Desconto = 0,
                ValorFinal = plano.Valor,
                Referencia = req.Referencia,
                Vencimento = DateOnly.Parse(req.Vencimento),
                Status = "pendente",
                CriadoEm = DateTime.UtcNow,
                AtualizadoEm = DateTime.UtcNow
            };

            _db.Pagamentos.Add(pag);
            await _db.SaveChangesAsync();
            return Ok(new { message = "Cobrança gerada com sucesso.", idPagamento = pag.IdPagamento });
        }

        // ══════════════════════════════════════════════════
        //  AUXILIARES
        // ══════════════════════════════════════════════════

        // ── MATRICULAR NOVO ALUNO ────────────────────────────────
        // POST /api/admin/alunos
        [HttpPost("alunos")]
        public async Task<IActionResult> MatricularAluno([FromBody] MatricularAlunoAdminRequest req)
        {
            if (await _db.Usuarios.AnyAsync(u => u.Email == req.Email))
                return Conflict(new { message = "E-mail já cadastrado." });

            if (await _db.Alunos.AnyAsync(a => a.Cpf == req.Cpf))
                return Conflict(new { message = "CPF já cadastrado." });

            var unidade = await _db.Unidades.FindAsync(req.IdUnidade);
            if (unidade == null) return BadRequest(new { message = "Unidade não encontrada." });

            var usuario = new Usuario
            {
                Nome = req.Nome,
                Email = req.Email,
                SenhaHash = BCrypt.Net.BCrypt.HashPassword(req.Senha),
                Perfil = "aluno",
                Ativo = true,
                CriadoEm = DateTime.UtcNow,
                AtualizadoEm = DateTime.UtcNow
            };
            _db.Usuarios.Add(usuario);
            await _db.SaveChangesAsync();

            var aluno = new Aluno
            {
                IdUsuario = usuario.IdUsuario,
                IdUnidade = req.IdUnidade,
                IdProfessor = req.IdProfessor == 0 ? null : req.IdProfessor,
                IdPlano = req.IdPlano,
                Cpf = req.Cpf,
                DataNasc = DateOnly.Parse(req.DataNasc),
                Sexo = req.Sexo,
                Telefone = req.Telefone,
                PesoKg = req.PesoKg,
                AlturaCm = req.AlturaCm,
                Objetivo = req.Objetivo,
                RestricaoMed = req.RestricaoMed,
                Status = "ativo",
                DataMatricula = DateOnly.FromDateTime(DateTime.Today),
                CriadoEm = DateTime.UtcNow,
                AtualizadoEm = DateTime.UtcNow
            };
            _db.Alunos.Add(aluno);
            await _db.SaveChangesAsync();

            // Gerar primeira mensalidade
            if (req.IdPlano.HasValue)
            {
                var plano = await _db.Planos.FindAsync(req.IdPlano.Value);
                if (plano != null)
                {
                    var hoje = DateTime.Today;
                    _db.Pagamentos.Add(new Pagamento
                    {
                        IdAluno = aluno.IdAluno,
                        IdPlano = plano.IdPlano,
                        ValorBruto = plano.Valor,
                        Desconto = 0,
                        ValorFinal = plano.Valor,
                        Referencia = hoje.ToString("yyyy-MM"),
                        Vencimento = new DateOnly(hoje.Year, hoje.Month, 5),
                        Status = "pendente",
                        CriadoEm = DateTime.UtcNow,
                        AtualizadoEm = DateTime.UtcNow
                    });
                    await _db.SaveChangesAsync();
                }
            }

            return Ok(new { message = $"Aluno {req.Nome} matriculado com sucesso!", idAluno = aluno.IdAluno });
        }

        // ── INADIMPLENTES ────────────────────────────────────────
        // GET /api/admin/inadimplentes
        [HttpGet("inadimplentes")]
        public async Task<IActionResult> GetInadimplentes()
        {
            var inadimplentes = await _db.Pagamentos
                .Where(p => (p.Status == "pendente" || p.Status == "atrasado")
                         && p.Vencimento < DateOnly.FromDateTime(DateTime.Today))
                .Include(p => p.Aluno!.Usuario)
                .Include(p => p.Aluno!.Unidade)
                .Include(p => p.Plano)
                .OrderByDescending(p => p.Vencimento)
                .ToListAsync();

            var result = inadimplentes.Select(p =>
            {
                var diasAtraso = DateOnly.FromDateTime(DateTime.Today).DayNumber - p.Vencimento.DayNumber;
                return new InadimplenteDto(
                    p.IdPagamento,
                    p.Aluno?.IdAluno ?? 0,
                    p.Aluno?.Usuario?.Nome ?? "",
                    p.Aluno?.Usuario?.Email ?? "",
                    p.Aluno?.Telefone,
                    p.Plano?.Nome ?? "",
                    p.ValorFinal,
                    p.Referencia,
                    p.Vencimento.ToString("dd/MM/yyyy"),
                    p.Status,
                    diasAtraso,
                    p.Aluno?.Status ?? "",
                    p.Aluno?.Unidade?.Nome ?? ""
                );
            }).ToList();

            return Ok(result);
        }

        // ── UNIDADES COM STATS ───────────────────────────────────
        // GET /api/admin/unidades/stats
        [HttpGet("unidades/stats")]
        public async Task<IActionResult> GetUnidadesStats()
        {
            var unidades = await _db.Unidades.Where(u => u.Ativa).ToListAsync();

            var result = new List<UnidadeStatsDto>();
            foreach (var u in unidades)
            {
                var alunos    = await _db.Alunos.CountAsync(a => a.IdUnidade == u.IdUnidade);
                var ativos    = await _db.Alunos.CountAsync(a => a.IdUnidade == u.IdUnidade && a.Status == "ativo");
                var profs     = await _db.Professores.CountAsync(p => p.IdUnidade == u.IdUnidade && p.Ativo);
                var semProf   = await _db.Alunos.CountAsync(a => a.IdUnidade == u.IdUnidade && a.IdProfessor == null);

                var mesAtual  = DateTime.Today.ToString("yyyy-MM");
                var receita   = await _db.Pagamentos
                    .Where(p => p.Aluno!.IdUnidade == u.IdUnidade
                             && p.Status == "pago"
                             && p.Referencia == mesAtual)
                    .SumAsync(p => (decimal?)p.ValorFinal) ?? 0;

                result.Add(new UnidadeStatsDto(
                    u.IdUnidade, u.Nome, u.Cidade, u.Uf,
                    u.Telefone, u.Email, u.HorarioFunc,
                    alunos, ativos, profs, semProf, receita
                ));
            }

            return Ok(result);
        }

        // ── PROFESSORES POR UNIDADE (para select no modal) ───────
        // GET /api/admin/professores/por-unidade/{idUnidade}
        [HttpGet("professores/por-unidade/{idUnidade}")]
        public async Task<IActionResult> ProfessoresPorUnidade(int idUnidade)
        {
            var profs = await _db.Professores
                .Include(p => p.Usuario)
                .Where(p => p.IdUnidade == idUnidade && p.Ativo)
                .Select(p => new { p.IdProfessor, Nome = p.Usuario!.Nome, p.Especialidade })
                .ToListAsync();
            return Ok(profs);
        }

        // GET /api/admin/planos
        [HttpGet("planos")]
        public async Task<IActionResult> GetPlanos()
        {
            var planos = await _db.Planos.Where(p => p.Ativo).ToListAsync();
            return Ok(planos.Select(p => new PlanoDto(p.IdPlano, p.Nome, p.Descricao, p.DuracaoDias, p.Valor)));
        }

        // GET /api/admin/unidades
        [HttpGet("unidades")]
        public async Task<IActionResult> GetUnidades()
        {
            var unidades = await _db.Unidades.Where(u => u.Ativa).ToListAsync();
            return Ok(unidades.Select(u => new UnidadeDto(u.IdUnidade, u.Nome, u.Cidade, u.Uf, u.HorarioFunc, u.Telefone)));
        }
    }

    // Extra DTO only needed by AdminController
    public record ConfirmarPagamentoAdminRequest(int IdForma);
}
