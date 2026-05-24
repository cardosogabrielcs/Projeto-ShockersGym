using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ShockersGym.Data;
using ShockersGym.DTOs;
using ShockersGym.Models;
using ShockersGym.Services;

namespace ShockersGym.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly TokenService _tokenService;

        public AuthController(AppDbContext db, TokenService tokenService)
        {
            _db = db;
            _tokenService = tokenService;
        }

        // POST /api/auth/login
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();

            var usuario = await _db.Usuarios
                .FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower());

            bool sucesso = usuario != null
                && usuario.Ativo
                && BCrypt.Net.BCrypt.Verify(request.Senha, usuario.SenhaHash);

            // Log attempt
            await _db.LogsAcesso.AddAsync(new LogAcesso
            {
                IdUsuario = sucesso ? usuario!.IdUsuario : null,
                EmailTentado = request.Email,
                Sucesso = sucesso,
                IpOrigem = ip
            });

            if (!sucesso)
            {
                await _db.SaveChangesAsync();
                return Unauthorized(new { message = "E-mail ou senha inválidos." });
            }

            // Update last access
            usuario!.UltimoAcesso = DateTime.UtcNow;

            // Get professor or aluno ID
            int? idProfessor = null;
            int? idAluno = null;

            if (usuario.Perfil == "professor")
            {
                var prof = await _db.Professores
                    .FirstOrDefaultAsync(p => p.IdUsuario == usuario.IdUsuario);
                idProfessor = prof?.IdProfessor;
            }
            else if (usuario.Perfil == "aluno")
            {
                var aluno = await _db.Alunos
                    .FirstOrDefaultAsync(a => a.IdUsuario == usuario.IdUsuario);
                idAluno = aluno?.IdAluno;
            }

            await _db.SaveChangesAsync();

            var token = _tokenService.GenerateToken(
                usuario.IdUsuario, usuario.Email, usuario.Perfil, usuario.Nome);

            return Ok(new LoginResponse(
                token,
                usuario.Perfil,
                usuario.Nome,
                usuario.IdUsuario,
                idProfessor,
                idAluno
            ));
        }

        // POST /api/auth/cadastro
        [HttpPost("cadastro")]
        public async Task<IActionResult> Cadastro([FromBody] CadastroRequest req)
        {
            // Check if email already exists
            if (await _db.Usuarios.AnyAsync(u => u.Email.ToLower() == req.Email.ToLower()))
                return BadRequest(new { message = "E-mail já cadastrado." });

            // Check if CPF already exists
            if (await _db.Alunos.AnyAsync(a => a.Cpf == req.Cpf))
                return BadRequest(new { message = "CPF já cadastrado." });

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                // Create user
                var usuario = new Usuario
                {
                    Nome = req.Nome,
                    Email = req.Email,
                    SenhaHash = BCrypt.Net.BCrypt.HashPassword(req.Senha),
                    Perfil = "aluno",
                    Ativo = true
                };
                await _db.Usuarios.AddAsync(usuario);
                await _db.SaveChangesAsync();

                // Create aluno record
                var aluno = new Aluno
                {
                    IdUsuario = usuario.IdUsuario,
                    IdUnidade = req.IdUnidade,
                    IdPlano = req.IdPlano,
                    Cpf = req.Cpf,
                    DataNasc = DateOnly.Parse(req.DataNasc),
                    Sexo = req.Sexo,
                    Telefone = req.Telefone,
                    PesoKg = req.PesoKg,
                    AlturaCm = req.AlturaCm,
                    Objetivo = req.Objetivo,
                    Status = "ativo",
                    DataMatricula = DateOnly.FromDateTime(DateTime.Today)
                };
                await _db.Alunos.AddAsync(aluno);
                await _db.SaveChangesAsync();

                // Auto-generate first payment if plan selected
                if (req.IdPlano.HasValue)
                {
                    var plano = await _db.Planos.FindAsync(req.IdPlano.Value);
                    if (plano != null)
                    {
                        var pagamento = new Pagamento
                        {
                            IdAluno = aluno.IdAluno,
                            IdPlano = plano.IdPlano,
                            ValorBruto = plano.Valor,
                            Desconto = 0,
                            ValorFinal = plano.Valor,
                            Referencia = DateTime.Today.ToString("yyyy-MM"),
                            Vencimento = DateOnly.FromDateTime(DateTime.Today.AddDays(5)),
                            Status = "pendente"
                        };
                        await _db.Pagamentos.AddAsync(pagamento);
                        await _db.SaveChangesAsync();
                    }
                }

                await transaction.CommitAsync();
                return Ok(new { message = "Cadastro realizado com sucesso!", idAluno = aluno.IdAluno });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, new { message = "Erro ao cadastrar: " + ex.Message });
            }
        }

        // GET /api/auth/planos
        [HttpGet("planos")]
        public async Task<IActionResult> GetPlanos()
        {
            var planos = await _db.Planos
                .Where(p => p.Ativo)
                .Select(p => new PlanoDto(p.IdPlano, p.Nome, p.Descricao, p.DuracaoDias, p.Valor))
                .ToListAsync();
            return Ok(planos);
        }

        // GET /api/auth/unidades
        [HttpGet("unidades")]
        public async Task<IActionResult> GetUnidades()
        {
            var unidades = await _db.Unidades
                .Where(u => u.Ativa)
                .Select(u => new UnidadeDto(u.IdUnidade, u.Nome, u.Cidade, u.Uf, u.HorarioFunc, u.Telefone))
                .ToListAsync();
            return Ok(unidades);
        }
    }
}
