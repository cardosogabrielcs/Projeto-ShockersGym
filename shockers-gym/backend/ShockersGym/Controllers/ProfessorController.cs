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
    [Authorize(Roles = "professor,admin")]
    public class ProfessorController : ControllerBase
    {
        private readonly AppDbContext _db;

        public ProfessorController(AppDbContext db) => _db = db;

        private int GetIdUsuario() =>
            int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst("sub")?.Value ?? "0");

        private async Task<int?> GetIdProfessor()
        {
            var idUsuario = GetIdUsuario();
            var prof = await _db.Professores.FirstOrDefaultAsync(p => p.IdUsuario == idUsuario);
            return prof?.IdProfessor;
        }

        // GET /api/professor/dashboard
        [HttpGet("dashboard")]
        public async Task<IActionResult> Dashboard()
        {
            var idProfessor = await GetIdProfessor();
            if (idProfessor == null) return Forbid();

            var alunos = await _db.Alunos
                .Where(a => a.IdProfessor == idProfessor)
                .Include(a => a.Usuario)
                .Include(a => a.Plano)
                .Include(a => a.Unidade)
                .ToListAsync();

            var alunosDto = alunos.Select(a => new AlunoResumoDto(
                a.IdAluno,
                a.Usuario?.Nome ?? "",
                a.Usuario?.Email ?? "",
                a.Cpf,
                a.Status,
                a.MotivoBloq,
                a.DataMatricula.ToString("dd/MM/yyyy"),
                a.Plano?.Nome,
                a.Plano?.Valor,
                null, // professor name not needed in this context
                a.Unidade?.Nome,
                a.Objetivo,
                a.PesoKg,
                a.AlturaCm
            )).ToList();

            var totalTreinos = await _db.Treinos
                .CountAsync(t => t.IdProfessor == idProfessor);

            var pgPendentes = await _db.Pagamentos
                .Where(p => p.Aluno!.IdProfessor == idProfessor
                         && (p.Status == "pendente" || p.Status == "atrasado"))
                .CountAsync();

            return Ok(new DashboardProfessorDto(
                alunos.Count,
                alunos.Count(a => a.Status == "ativo"),
                alunos.Count(a => a.Status == "bloqueado"),
                totalTreinos,
                pgPendentes,
                alunosDto
            ));
        }

        // GET /api/professor/alunos
        [HttpGet("alunos")]
        public async Task<IActionResult> GetAlunos()
        {
            var idProfessor = await GetIdProfessor();
            if (idProfessor == null) return Forbid();

            var alunos = await _db.Alunos
                .Where(a => a.IdProfessor == idProfessor)
                .Include(a => a.Usuario)
                .Include(a => a.Plano)
                .Include(a => a.Unidade)
                .OrderBy(a => a.Usuario!.Nome)
                .ToListAsync();

            var result = alunos.Select(a => new AlunoResumoDto(
                a.IdAluno,
                a.Usuario?.Nome ?? "",
                a.Usuario?.Email ?? "",
                a.Cpf,
                a.Status,
                a.MotivoBloq,
                a.DataMatricula.ToString("dd/MM/yyyy"),
                a.Plano?.Nome,
                a.Plano?.Valor,
                null,
                a.Unidade?.Nome,
                a.Objetivo,
                a.PesoKg,
                a.AlturaCm
            ));

            return Ok(result);
        }

        // GET /api/professor/aluno/{id}
        [HttpGet("aluno/{id}")]
        public async Task<IActionResult> GetAluno(int id)
        {
            var aluno = await _db.Alunos
                .Include(a => a.Usuario)
                .Include(a => a.Plano)
                .Include(a => a.Unidade)
                .FirstOrDefaultAsync(a => a.IdAluno == id);

            if (aluno == null) return NotFound();
            return Ok(aluno);
        }

        // PUT /api/professor/aluno/status
        [HttpPut("aluno/status")]
        public async Task<IActionResult> AtualizarStatus([FromBody] AtualizarStatusAlunoRequest req)
        {
            var aluno = await _db.Alunos.FindAsync(req.IdAluno);
            if (aluno == null) return NotFound();

            aluno.Status = req.Status;
            aluno.MotivoBloq = req.Status == "bloqueado" ? req.Motivo : null;
            aluno.AtualizadoEm = DateTime.UtcNow;

            await _db.SaveChangesAsync();
            return Ok(new { message = "Status atualizado com sucesso." });
        }

        // GET /api/professor/treinos
        [HttpGet("treinos")]
        public async Task<IActionResult> GetTreinos()
        {
            var idProfessor = await GetIdProfessor();
            if (idProfessor == null) return Forbid();

            var treinos = await _db.Treinos
                .Where(t => t.IdProfessor == idProfessor)
                .Include(t => t.Aluno!.Usuario)
                .Include(t => t.Professor!.Usuario)
                .Include(t => t.Exercicios!)
                    .ThenInclude(te => te.Exercicio!.GrupoMuscular)
                .OrderByDescending(t => t.CriadoEm)
                .ToListAsync();

            return Ok(MapTreinoDtos(treinos));
        }

        // GET /api/professor/treinos/aluno/{idAluno}
        [HttpGet("treinos/aluno/{idAluno}")]
        public async Task<IActionResult> GetTreinosAluno(int idAluno)
        {
            var idProfessor = await GetIdProfessor();
            if (idProfessor == null) return Forbid();

            var treinos = await _db.Treinos
                .Where(t => t.IdProfessor == idProfessor && t.IdAluno == idAluno)
                .Include(t => t.Aluno!.Usuario)
                .Include(t => t.Professor!.Usuario)
                .Include(t => t.Exercicios!)
                    .ThenInclude(te => te.Exercicio!.GrupoMuscular)
                .OrderByDescending(t => t.CriadoEm)
                .ToListAsync();

            return Ok(MapTreinoDtos(treinos));
        }

        // POST /api/professor/treino
        [HttpPost("treino")]
        public async Task<IActionResult> CriarTreino([FromBody] CriarTreinoRequest req)
        {
            var idProfessor = await GetIdProfessor();
            if (idProfessor == null) return Forbid();

            using var tx = await _db.Database.BeginTransactionAsync();
            try
            {
                var treino = new Treino
                {
                    IdProfessor = idProfessor.Value,
                    IdAluno = req.IdAluno,
                    Nome = req.Nome,
                    Tipo = req.Tipo,
                    Nivel = req.Nivel,
                    Objetivo = req.Objetivo,
                    Observacoes = req.Observacoes,
                    DataInicio = DateOnly.Parse(req.DataInicio),
                    DataFim = req.DataFim != null ? DateOnly.Parse(req.DataFim) : null,
                    Ativo = true
                };
                await _db.Treinos.AddAsync(treino);
                await _db.SaveChangesAsync();

                foreach (var item in req.Exercicios)
                {
                    await _db.TreinoExercicios.AddAsync(new TreinoExercicio
                    {
                        IdTreino = treino.IdTreino,
                        IdExercicio = item.IdExercicio,
                        Ordem = item.Ordem,
                        Series = item.Series,
                        Repeticoes = item.Repeticoes,
                        CargaKg = item.CargaKg,
                        DescansoSeg = item.DescansoSeg,
                        Tecnica = item.Tecnica,
                        Observacao = item.Observacao
                    });
                }
                await _db.SaveChangesAsync();
                await tx.CommitAsync();

                return Ok(new { message = "Treino criado com sucesso!", idTreino = treino.IdTreino });
            }
            catch (Exception ex)
            {
                await tx.RollbackAsync();
                return StatusCode(500, new { message = ex.Message });
            }
        }

        // DELETE /api/professor/treino/{id}
        [HttpDelete("treino/{id}")]
        public async Task<IActionResult> RemoverTreino(int id)
        {
            var idProfessor = await GetIdProfessor();
            var treino = await _db.Treinos.FindAsync(id);
            if (treino == null || treino.IdProfessor != idProfessor) return NotFound();

            _db.Treinos.Remove(treino);
            await _db.SaveChangesAsync();
            return Ok(new { message = "Treino removido." });
        }

        // GET /api/professor/pagamentos
        [HttpGet("pagamentos")]
        public async Task<IActionResult> GetPagamentos()
        {
            var idProfessor = await GetIdProfessor();
            if (idProfessor == null) return Forbid();

            var pagamentos = await _db.Pagamentos
                .Where(p => p.Aluno!.IdProfessor == idProfessor)
                .Include(p => p.Aluno!.Usuario)
                .Include(p => p.Plano)
                .Include(p => p.FormaPagamento)
                .OrderByDescending(p => p.Vencimento)
                .ToListAsync();

            return Ok(MapPagamentoDtos(pagamentos));
        }

        // GET /api/professor/exercicios
        [HttpGet("exercicios")]
        public async Task<IActionResult> GetExercicios()
        {
            var exercicios = await _db.Exercicios
                .Where(e => e.Ativo)
                .Include(e => e.GrupoMuscular)
                .OrderBy(e => e.GrupoMuscular!.Nome)
                .ThenBy(e => e.Nome)
                .Select(e => new ExercicioDto(
                    e.IdExercicio,
                    e.Nome,
                    e.GrupoMuscular!.Nome,
                    e.Equipamento
                ))
                .ToListAsync();

            return Ok(exercicios);
        }

        // ─── Helpers ─────────────────────────────────────────────
        private static List<TreinoDto> MapTreinoDtos(List<Treino> treinos) =>
            treinos.Select(t => new TreinoDto(
                t.IdTreino,
                t.Nome,
                t.Tipo,
                t.Nivel,
                t.Objetivo,
                t.Observacoes,
                t.DataInicio.ToString("dd/MM/yyyy"),
                t.DataFim?.ToString("dd/MM/yyyy"),
                t.Ativo,
                t.Aluno?.Usuario?.Nome ?? "",
                t.Professor?.Usuario?.Nome ?? "",
                t.Exercicios?.OrderBy(te => te.Ordem).Select(te => new TreinoExercicioDto(
                    te.IdItem,
                    te.Ordem,
                    te.Exercicio?.Nome ?? "",
                    te.Exercicio?.GrupoMuscular?.Nome ?? "",
                    te.Exercicio?.Equipamento,
                    te.Series,
                    te.Repeticoes,
                    te.CargaKg,
                    te.DescansoSeg,
                    te.Tecnica,
                    te.Observacao
                )).ToList() ?? new List<TreinoExercicioDto>(),
                t.IdAluno
            )).ToList();

        private static List<PagamentoDto> MapPagamentoDtos(List<Pagamento> pagamentos) =>
            pagamentos.Select(p => new PagamentoDto(
                p.IdPagamento,
                p.Aluno?.Usuario?.Nome ?? "",
                p.Plano?.Nome ?? "",
                p.ValorFinal,
                p.Referencia,
                p.Vencimento.ToString("dd/MM/yyyy"),
                p.DataPgto?.ToString("dd/MM/yyyy"),
                p.Status,
                p.FormaPagamento?.Descricao
            )).ToList();
    }
}
