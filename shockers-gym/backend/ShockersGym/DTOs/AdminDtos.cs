namespace ShockersGym.DTOs
{
    // ─── ADMIN – DASHBOARD ───────────────────────────────────────
    public record DashboardAdminDto(
        int TotalAlunos,
        int AlunosAtivos,
        int AlunosBloqueados,
        int AlunosSemProfessor,
        int AlunosSemTreino,
        int TotalProfessores,
        int TotalTreinos,
        int PagamentosPendentes,
        int PagamentosAtrasados,
        decimal ReceitaMes,
        List<AlunoAdminDto> AlunosRecentes,
        List<AlunoAdminDto> AlunosSemProfessorLista
    );

    // ─── ADMIN – ALUNO (visão completa) ─────────────────────────
    public record AlunoAdminDto(
        int IdAluno,
        string Nome,
        string Email,
        string Cpf,
        string Status,
        string? MotivoBloq,
        string DataMatricula,
        string? Plano,
        decimal? ValorPlano,
        int? IdProfessor,
        string? NomeProfessor,
        string? Unidade,
        int IdUnidade,
        string? Objetivo,
        decimal? PesoKg,
        decimal? AlturaCm,
        int TotalTreinos,
        bool PagamentoPendente
    );

    // ─── ADMIN – PROFESSOR (visão completa) ─────────────────────
    public record ProfessorAdminDto(
        int IdProfessor,
        int IdUsuario,
        string Nome,
        string Email,
        string Cpf,
        string? Cref,
        string? Especialidade,
        string? Formacao,
        string DataAdmissao,
        bool Ativo,
        string Unidade,
        int TotalAlunos
    );

    // ─── ADMIN – REQUESTS ────────────────────────────────────────
    public record AtribuirProfessorRequest(
        int IdAluno,
        int IdProfessor
    );

    public record CriarProfessorRequest(
        string Nome,
        string Email,
        string Senha,
        string Cpf,
        string? Rg,
        string? DataNasc,
        string? Sexo,
        string? Telefone,
        string? Cref,
        string? Especialidade,
        string? Formacao,
        int IdUnidade
    );

    public record AtualizarAlunoAdminRequest(
        int IdAluno,
        string? Status,
        string? Motivo,
        int? IdProfessor,
        int? IdPlano
    );

    // ─── ADMIN – PAGAMENTO (visão global) ───────────────────────
    public record PagamentoAdminDto(
        int IdPagamento,
        int IdAluno,
        string NomeAluno,
        string Email,
        string Plano,
        decimal ValorFinal,
        string Referencia,
        string Vencimento,
        string? DataPgto,
        string Status,
        string? FormaPagamento,
        string? Unidade
    );

    public record MatricularAlunoAdminRequest(
        string Nome,
        string Email,
        string Senha,
        string Cpf,
        string DataNasc,
        string Sexo,
        string? Telefone,
        int IdUnidade,
        int? IdPlano,
        int? IdProfessor,
        decimal? PesoKg,
        decimal? AlturaCm,
        string? Objetivo,
        string? RestricaoMed
    );

    public record InadimplenteDto(
        int IdPagamento,
        int IdAluno,
        string NomeAluno,
        string Email,
        string? Telefone,
        string Plano,
        decimal ValorFinal,
        string Referencia,
        string Vencimento,
        string StatusPagamento,
        int DiasAtraso,
        string StatusAluno,
        string Unidade
    );

    public record UnidadeStatsDto(
        int IdUnidade,
        string Nome,
        string Cidade,
        string Uf,
        string? Telefone,
        string? Email,
        string? HorarioFunc,
        int TotalAlunos,
        int AlunosAtivos,
        int TotalProfessores,
        int AlunosSemProfessor,
        decimal ReceitaMes
    );

    public record GerarCobrancaRequest(
        int IdAluno,
        int IdPlano,
        string Referencia,
        string Vencimento
    );
}
