using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ShockersGym.Data;
using ShockersGym.DTOs;
using ShockersGym.Models;
using System.Security.Claims;

namespace ShockersGym.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "aluno,professor,admin")]
    public class AlunoController : ControllerBase
    {
        private readonly AppDbContext _db;

        public AlunoController(AppDbContext db) => _db = db;

        private int GetIdUsuario() =>
            int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value ?? "0");

        private async Task<Aluno?> GetAluno()
        {
            var idUsuario = GetIdUsuario();
            return await _db.Alunos
                .Include(a => a.Usuario)
                .Include(a => a.Plano)
                .Include(a => a.Unidade)
                .Include(a => a.Professor!.Usuario)
                .FirstOrDefaultAsync(a => a.IdUsuario == idUsuario);
        }

        // GET /api/aluno/dashboard
        [HttpGet("dashboard")]
        public async Task<IActionResult> Dashboard()
        {
            var aluno = await GetAluno();
            if (aluno == null) return NotFound(new { message = "Aluno não encontrado." });

            // Treinos
            var treinos = await _db.Treinos
                .Where(t => t.IdAluno == aluno.IdAluno && t.Ativo)
                .Include(t => t.Professor!.Usuario)
                .Include(t => t.Exercicios!)
                    .ThenInclude(te => te.Exercicio!.GrupoMuscular)
                .OrderByDescending(t => t.CriadoEm)
                .ToListAsync();

            // Pagamentos
            var pagamentos = await _db.Pagamentos
                .Where(p => p.IdAluno == aluno.IdAluno)
                .Include(p => p.Plano)
                .Include(p => p.FormaPagamento)
                .OrderByDescending(p => p.Vencimento)
                .ToListAsync();

            // Última avaliação
            var ultimaAval = await _db.AvaliacoesFisicas
                .Where(a => a.IdAluno == aluno.IdAluno)
                .OrderByDescending(a => a.DataAvaliacao)
                .FirstOrDefaultAsync();

            var treinosDto = treinos.Select(t => new TreinoDto(
                t.IdTreino,
                t.Nome,
                t.Tipo,
                t.Nivel,
                t.Objetivo,
                t.Observacoes,
                t.DataInicio.ToString("dd/MM/yyyy"),
                t.DataFim?.ToString("dd/MM/yyyy"),
                t.Ativo,
                aluno.Usuario?.Nome ?? "",
                t.Professor?.Usuario?.Nome ?? "",
                t.Exercicios?.OrderBy(te => te.Ordem).Select(te => new TreinoExercicioDto(
                    te.IdItem, te.Ordem,
                    te.Exercicio?.Nome ?? "",
                    te.Exercicio?.GrupoMuscular?.Nome ?? "",
                    te.Exercicio?.Equipamento,
                    te.Series, te.Repeticoes, te.CargaKg, te.DescansoSeg, te.Tecnica, te.Observacao
                )).ToList() ?? new(),
                t.IdAluno
            )).ToList();

            var pagamentosDto = pagamentos.Select(p => new PagamentoDto(
                p.IdPagamento,
                aluno.Usuario?.Nome ?? "",
                p.Plano?.Nome ?? "",
                p.ValorFinal,
                p.Referencia,
                p.Vencimento.ToString("dd/MM/yyyy"),
                p.DataPgto?.ToString("dd/MM/yyyy"),
                p.Status,
                p.FormaPagamento?.Descricao
            )).ToList();

            AvaliacaoResumoDto? avalDto = ultimaAval == null ? null : new AvaliacaoResumoDto(
                ultimaAval.DataAvaliacao.ToString("dd/MM/yyyy"),
                ultimaAval.PesoKg,
                ultimaAval.AlturaCm,
                ultimaAval.Imc,
                ultimaAval.PercGordura
            );

            return Ok(new DashboardAlunoDto(
                aluno.Usuario?.Nome ?? "",
                aluno.IdAluno.ToString("D6"),
                aluno.Status,
                aluno.MotivoBloq,
                aluno.Plano?.Nome,
                aluno.Plano?.Valor,
                aluno.Professor?.Usuario?.Nome,
                aluno.Unidade?.Nome,
                treinosDto,
                pagamentosDto,
                avalDto
            ));
        }

        // GET /api/aluno/formas-pagamento
        [HttpGet("formas-pagamento")]
        public async Task<IActionResult> GetFormasPagamento()
        {
            var formas = await _db.FormasPagamento
                .Where(f => f.Ativo)
                .ToListAsync();
            return Ok(formas);
        }

        // POST /api/aluno/pagar
        [HttpPost("pagar")]
        public async Task<IActionResult> Pagar([FromBody] PagarMensalidadeRequest req)
        {
            var aluno = await GetAluno();
            if (aluno == null) return NotFound();

            var pagamento = await _db.Pagamentos
                .Include(p => p.Plano)
                .FirstOrDefaultAsync(p => p.IdPagamento == req.IdPagamento
                                       && p.IdAluno == aluno.IdAluno);

            if (pagamento == null) return NotFound(new { message = "Pagamento não encontrado." });
            if (pagamento.Status == "pago") return BadRequest(new { message = "Mensalidade já paga." });

            pagamento.IdForma = req.IdForma;
            pagamento.Status = "pago";
            pagamento.DataPgto = DateOnly.FromDateTime(DateTime.Today);
            pagamento.AtualizadoEm = DateTime.UtcNow;

            // Reactive aluno if blocked
            if (aluno.Status == "bloqueado")
            {
                aluno.Status = "ativo";
                aluno.MotivoBloq = null;
                aluno.AtualizadoEm = DateTime.UtcNow;
            }

            // Generate next month's payment
            var nextRef = DateTime.Today.AddMonths(1);
            var existing = await _db.Pagamentos.AnyAsync(p =>
                p.IdAluno == aluno.IdAluno &&
                p.Referencia == nextRef.ToString("yyyy-MM"));

            if (!existing && pagamento.Plano != null)
            {
                await _db.Pagamentos.AddAsync(new Pagamento
                {
                    IdAluno = aluno.IdAluno,
                    IdPlano = pagamento.IdPlano,
                    ValorBruto = pagamento.Plano.Valor,
                    Desconto = 0,
                    ValorFinal = pagamento.Plano.Valor,
                    Referencia = nextRef.ToString("yyyy-MM"),
                    Vencimento = new DateOnly(nextRef.Year, nextRef.Month, 5),
                    Status = "pendente"
                });
            }

            await _db.SaveChangesAsync();
            return Ok(new { message = "Pagamento confirmado! Cadastro ativado." });
        }

        // GET /api/aluno/treinos
        [HttpGet("treinos")]
        public async Task<IActionResult> GetTreinos()
        {
            var aluno = await GetAluno();
            if (aluno == null) return NotFound();

            var treinos = await _db.Treinos
                .Where(t => t.IdAluno == aluno.IdAluno && t.Ativo)
                .Include(t => t.Professor!.Usuario)
                .Include(t => t.Exercicios!)
                    .ThenInclude(te => te.Exercicio!.GrupoMuscular)
                .ToListAsync();

            return Ok(treinos);
        }
    }
}
