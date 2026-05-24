namespace ShockersGym.DTOs
{
    // ─── AUTH ────────────────────────────────────────────────────
    public record LoginRequest(string Email, string Senha);
    
    public record LoginResponse(
        string Token,
        string Perfil,
        string Nome,
        int IdUsuario,
        int? IdProfessor,
        int? IdAluno
    );

    public record CadastroRequest(
        string Nome,
        string Email,
        string Senha,
        string Cpf,
        string DataNasc,
        string Sexo,
        string? Telefone,
        int IdUnidade,
        int? IdPlano,
        decimal? PesoKg,
        decimal? AlturaCm,
        string? Objetivo
    );

    // ─── ALUNO ───────────────────────────────────────────────────
    public record AlunoResumoDto(
        int IdAluno,
        string Nome,
        string Email,
        string Cpf,
        string Status,
        string? MotivoBloq,
        string DataMatricula,
        string? Plano,
        decimal? ValorPlano,
        string? NomeProfessor,
        string? Unidade,
        string? Objetivo,
        decimal? PesoKg,
        decimal? AlturaCm
    );

    public record AtualizarStatusAlunoRequest(
        int IdAluno,
        string Status,
        string? Motivo
    );

    // ─── TREINO ──────────────────────────────────────────────────
    public record TreinoDto(
        int IdTreino,
        string Nome,
        string? Tipo,
        string? Nivel,
        string? Objetivo,
        string? Observacoes,
        string DataInicio,
        string? DataFim,
        bool Ativo,
        string NomeAluno,
        string NomeProfessor,
        List<TreinoExercicioDto> Exercicios,
        // BUG CORRIGIDO: IdAluno ausente impedia o filtro por aluno no frontend
        int IdAluno
    );

    public record TreinoExercicioDto(
        int IdItem,
        int Ordem,
        string NomeExercicio,
        string GrupoMuscular,
        string? Equipamento,
        int Series,
        string Repeticoes,
        decimal? CargaKg,
        int? DescansoSeg,
        string? Tecnica,
        string? Observacao
    );

    public record CriarTreinoRequest(
        int IdAluno,
        string Nome,
        string? Tipo,
        string? Nivel,
        string? Objetivo,
        string? Observacoes,
        string DataInicio,
        string? DataFim,
        List<ItemTreinoRequest> Exercicios
    );

    public record ItemTreinoRequest(
        int IdExercicio,
        int Ordem,
        int Series,
        string Repeticoes,
        decimal? CargaKg,
        int? DescansoSeg,
        string? Tecnica,
        string? Observacao
    );

    // ─── PAGAMENTO ───────────────────────────────────────────────
    public record PagamentoDto(
        int IdPagamento,
        string NomeAluno,
        string Plano,
        decimal ValorFinal,
        string Referencia,
        string Vencimento,
        string? DataPgto,
        string Status,
        string? FormaPagamento
    );

    public record PagarMensalidadeRequest(
        int IdPagamento,
        int IdForma
    );

    public record GerarMensalidadeRequest(
        int IdAluno,
        string Referencia
    );

    // ─── DASHBOARD ───────────────────────────────────────────────
    public record DashboardProfessorDto(
        int TotalAlunos,
        int AlunosAtivos,
        int AlunosBloqueados,
        int TreinosCriados,
        int PagamentosPendentes,
        List<AlunoResumoDto> Alunos
    );

    public record DashboardAlunoDto(
        string NomeAluno,
        string Matricula,
        string Status,
        string? MotivoBloq,
        string? Plano,
        decimal? ValorPlano,
        string? NomeProfessor,
        string? Unidade,
        List<TreinoDto> Treinos,
        List<PagamentoDto> Pagamentos,
        AvaliacaoResumoDto? UltimaAvaliacao
    );

    public record AvaliacaoResumoDto(
        string Data,
        decimal? PesoKg,
        decimal? AlturaCm,
        decimal? Imc,
        decimal? PercGordura
    );

    // ─── PLANO / UNIDADE ─────────────────────────────────────────
    public record PlanoDto(int IdPlano, string Nome, string? Descricao, int DuracaoDias, decimal Valor);
    public record UnidadeDto(int IdUnidade, string Nome, string Cidade, string Uf, string? HorarioFunc, string? Telefone);
    public record ExercicioDto(int IdExercicio, string Nome, string GrupoMuscular, string? Equipamento);
}
