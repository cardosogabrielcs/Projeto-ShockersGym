using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ShockersGym.Models
{
    // ─── UNIDADE ────────────────────────────────────────────────
    public class Unidade
    {
        [Key][Column("id_unidade")] public int IdUnidade { get; set; }
        [Column("nome")] public string Nome { get; set; } = "";
        [Column("cnpj")] public string Cnpj { get; set; } = "";
        [Column("telefone")] public string? Telefone { get; set; }
        [Column("email")] public string? Email { get; set; }
        [Column("cep")] public string? Cep { get; set; }
        [Column("logradouro")] public string Logradouro { get; set; } = "";
        [Column("numero")] public string Numero { get; set; } = "";
        [Column("complemento")] public string? Complemento { get; set; }
        [Column("bairro")] public string Bairro { get; set; } = "";
        [Column("cidade")] public string Cidade { get; set; } = "";
        [Column("uf")] public string Uf { get; set; } = "";
        [Column("horario_func")] public string? HorarioFunc { get; set; }
        [Column("descricao")] public string? Descricao { get; set; }
        [Column("estrutura")] public string? Estrutura { get; set; }
        [Column("foto_url")] public string? FotoUrl { get; set; }
        [Column("maps_url")] public string? MapsUrl { get; set; }
        [Column("ativa")] public bool Ativa { get; set; } = true;
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [Column("atualizado_em")] public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
    }

    // ─── USUARIO ────────────────────────────────────────────────
    public class Usuario
    {
        [Key][Column("id_usuario")] public int IdUsuario { get; set; }
        [Column("nome")] public string Nome { get; set; } = "";
        [Column("email")] public string Email { get; set; } = "";
        [Column("senha_hash")] public string SenhaHash { get; set; } = "";
        [Column("perfil")] public string Perfil { get; set; } = "aluno";
        [Column("ativo")] public bool Ativo { get; set; } = true;
        [Column("foto_url")] public string? FotoUrl { get; set; }
        [Column("ultimo_acesso")] public DateTime? UltimoAcesso { get; set; }
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [Column("atualizado_em")] public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
    }

    // ─── SESSAO ─────────────────────────────────────────────────
    public class Sessao
    {
        [Key][Column("id_sessao")] public int IdSessao { get; set; }
        [Column("id_usuario")] public int IdUsuario { get; set; }
        [Column("token")] public string Token { get; set; } = "";
        [Column("ip_origem")] public string? IpOrigem { get; set; }
        [Column("dispositivo")] public string? Dispositivo { get; set; }
        [Column("expira_em")] public DateTime ExpiraEm { get; set; }
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [ForeignKey("IdUsuario")] public Usuario? Usuario { get; set; }
    }

    // ─── TOKEN RECUPERACAO ──────────────────────────────────────
    public class TokenRecuperacao
    {
        [Key][Column("id_token")] public int IdToken { get; set; }
        [Column("id_usuario")] public int IdUsuario { get; set; }
        [Column("token")] public string Token { get; set; } = "";
        [Column("usado")] public bool Usado { get; set; } = false;
        [Column("expira_em")] public DateTime ExpiraEm { get; set; }
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    }

    // ─── LOG ACESSO ─────────────────────────────────────────────
    public class LogAcesso
    {
        [Key][Column("id_log")] public int IdLog { get; set; }
        [Column("id_usuario")] public int? IdUsuario { get; set; }
        [Column("email_tentado")] public string EmailTentado { get; set; } = "";
        [Column("sucesso")] public bool Sucesso { get; set; }
        [Column("ip_origem")] public string? IpOrigem { get; set; }
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    }

    // ─── PLANO ──────────────────────────────────────────────────
    public class Plano
    {
        [Key][Column("id_plano")] public int IdPlano { get; set; }
        [Column("nome")] public string Nome { get; set; } = "";
        [Column("descricao")] public string? Descricao { get; set; }
        [Column("duracao_dias")] public int DuracaoDias { get; set; }
        [Column("valor")] public decimal Valor { get; set; }
        [Column("ativo")] public bool Ativo { get; set; } = true;
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [Column("atualizado_em")] public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
    }

    // ─── PROFESSOR ──────────────────────────────────────────────
    public class Professor
    {
        [Key][Column("id_professor")] public int IdProfessor { get; set; }
        [Column("id_usuario")] public int IdUsuario { get; set; }
        [Column("id_unidade")] public int IdUnidade { get; set; }
        [Column("cpf")] public string Cpf { get; set; } = "";
        [Column("rg")] public string? Rg { get; set; }
        [Column("data_nasc")] public DateOnly? DataNasc { get; set; }
        [Column("sexo")] public string? Sexo { get; set; }
        [Column("telefone")] public string? Telefone { get; set; }
        [Column("cref")] public string? Cref { get; set; }
        [Column("especialidade")] public string? Especialidade { get; set; }
        [Column("formacao")] public string? Formacao { get; set; }
        [Column("data_admissao")] public DateOnly DataAdmissao { get; set; }
        [Column("data_demissao")] public DateOnly? DataDemissao { get; set; }
        [Column("ativo")] public bool Ativo { get; set; } = true;
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [Column("atualizado_em")] public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
        [ForeignKey("IdUsuario")] public Usuario? Usuario { get; set; }
        [ForeignKey("IdUnidade")] public Unidade? Unidade { get; set; }
    }

    // ─── PROFESSOR_UNIDADE ──────────────────────────────────────
    public class ProfessorUnidade
    {
        [Column("id_professor")] public int IdProfessor { get; set; }
        [Column("id_unidade")] public int IdUnidade { get; set; }
        [ForeignKey("IdProfessor")] public Professor? Professor { get; set; }
        [ForeignKey("IdUnidade")] public Unidade? Unidade { get; set; }
    }

    // ─── ALUNO ──────────────────────────────────────────────────
    public class Aluno
    {
        [Key][Column("id_aluno")] public int IdAluno { get; set; }
        [Column("id_usuario")] public int IdUsuario { get; set; }
        [Column("id_unidade")] public int IdUnidade { get; set; }
        [Column("id_professor")] public int? IdProfessor { get; set; }
        [Column("id_plano")] public int? IdPlano { get; set; }
        [Column("cpf")] public string Cpf { get; set; } = "";
        [Column("rg")] public string? Rg { get; set; }
        [Column("data_nasc")] public DateOnly DataNasc { get; set; }
        [Column("sexo")] public string? Sexo { get; set; }
        [Column("telefone")] public string? Telefone { get; set; }
        [Column("cep")] public string? Cep { get; set; }
        [Column("logradouro")] public string? Logradouro { get; set; }
        [Column("numero")] public string? Numero { get; set; }
        [Column("complemento")] public string? Complemento { get; set; }
        [Column("bairro")] public string? Bairro { get; set; }
        [Column("cidade")] public string? Cidade { get; set; }
        [Column("uf")] public string? Uf { get; set; }
        [Column("peso_kg")] public decimal? PesoKg { get; set; }
        [Column("altura_cm")] public decimal? AlturaCm { get; set; }
        [Column("objetivo")] public string? Objetivo { get; set; }
        [Column("restricao_med")] public string? RestricaoMed { get; set; }
        [Column("status")] public string Status { get; set; } = "ativo";
        [Column("motivo_bloq")] public string? MotivoBloq { get; set; }
        [Column("data_matricula")] public DateOnly DataMatricula { get; set; }
        [Column("data_cancel")] public DateOnly? DataCancel { get; set; }
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [Column("atualizado_em")] public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
        [ForeignKey("IdUsuario")] public Usuario? Usuario { get; set; }
        [ForeignKey("IdUnidade")] public Unidade? Unidade { get; set; }
        [ForeignKey("IdProfessor")] public Professor? Professor { get; set; }
        [ForeignKey("IdPlano")] public Plano? Plano { get; set; }
    }

    // ─── FORMA PAGAMENTO ────────────────────────────────────────
    public class FormaPagamento
    {
        [Key][Column("id_forma")] public int IdForma { get; set; }
        [Column("descricao")] public string Descricao { get; set; } = "";
        [Column("ativo")] public bool Ativo { get; set; } = true;
    }

    // ─── PAGAMENTO ──────────────────────────────────────────────
    public class Pagamento
    {
        [Key][Column("id_pagamento")] public int IdPagamento { get; set; }
        [Column("id_aluno")] public int IdAluno { get; set; }
        [Column("id_plano")] public int IdPlano { get; set; }
        [Column("id_forma")] public int? IdForma { get; set; }
        [Column("valor_bruto")] public decimal ValorBruto { get; set; }
        [Column("desconto")] public decimal Desconto { get; set; } = 0;
        [Column("valor_final")] public decimal ValorFinal { get; set; }
        [Column("referencia")] public string Referencia { get; set; } = "";
        [Column("vencimento")] public DateOnly Vencimento { get; set; }
        [Column("data_pgto")] public DateOnly? DataPgto { get; set; }
        [Column("status")] public string Status { get; set; } = "pendente";
        [Column("comprovante_url")] public string? ComprovanteUrl { get; set; }
        [Column("observacao")] public string? Observacao { get; set; }
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [Column("atualizado_em")] public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
        [ForeignKey("IdAluno")] public Aluno? Aluno { get; set; }
        [ForeignKey("IdPlano")] public Plano? Plano { get; set; }
        [ForeignKey("IdForma")] public FormaPagamento? FormaPagamento { get; set; }
    }

    // ─── GRUPO MUSCULAR ─────────────────────────────────────────
    public class GrupoMuscular
    {
        [Key][Column("id_grupo")] public int IdGrupo { get; set; }
        [Column("nome")] public string Nome { get; set; } = "";
    }

    // ─── EXERCICIO ──────────────────────────────────────────────
    public class Exercicio
    {
        [Key][Column("id_exercicio")] public int IdExercicio { get; set; }
        [Column("id_grupo")] public int IdGrupo { get; set; }
        [Column("nome")] public string Nome { get; set; } = "";
        [Column("descricao")] public string? Descricao { get; set; }
        [Column("equipamento")] public string? Equipamento { get; set; }
        [Column("video_url")] public string? VideoUrl { get; set; }
        [Column("ativo")] public bool Ativo { get; set; } = true;
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [ForeignKey("IdGrupo")] public GrupoMuscular? GrupoMuscular { get; set; }
    }

    // ─── TREINO ─────────────────────────────────────────────────
    public class Treino
    {
        [Key][Column("id_treino")] public int IdTreino { get; set; }
        [Column("id_professor")] public int IdProfessor { get; set; }
        [Column("id_aluno")] public int IdAluno { get; set; }
        [Column("nome")] public string Nome { get; set; } = "";
        [Column("tipo")] public string? Tipo { get; set; }
        [Column("objetivo")] public string? Objetivo { get; set; }
        [Column("nivel")] public string? Nivel { get; set; }
        [Column("observacoes")] public string? Observacoes { get; set; }
        [Column("data_inicio")] public DateOnly DataInicio { get; set; }
        [Column("data_fim")] public DateOnly? DataFim { get; set; }
        [Column("ativo")] public bool Ativo { get; set; } = true;
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [Column("atualizado_em")] public DateTime AtualizadoEm { get; set; } = DateTime.UtcNow;
        [ForeignKey("IdProfessor")] public Professor? Professor { get; set; }
        [ForeignKey("IdAluno")] public Aluno? Aluno { get; set; }
        public ICollection<TreinoExercicio>? Exercicios { get; set; }
    }

    // ─── TREINO_EXERCICIO ───────────────────────────────────────
    public class TreinoExercicio 
    {
        [Key][Column("id_item")] public int IdItem { get; set; }
        [Column("id_treino")] public int IdTreino { get; set; }
        [Column("id_exercicio")] public int IdExercicio { get; set; }
        [Column("ordem")] public int Ordem { get; set; } = 1;
        [Column("series")] public int Series { get; set; }
        [Column("repeticoes")] public string Repeticoes { get; set; } = "";
        [Column("carga_kg")] public decimal? CargaKg { get; set; }
        [Column("descanso_seg")] public int? DescansoSeg { get; set; }
        [Column("cadencia")] public string? Cadencia { get; set; }
        [Column("tecnica")] public string? Tecnica { get; set; }
        [Column("observacao")] public string? Observacao { get; set; }
        [ForeignKey("IdExercicio")] public Exercicio? Exercicio { get; set; }
        [ForeignKey("IdTreino")] public Treino? Treino { get; set; }
    }

    // ─── TREINO_REALIZADO ───────────────────────────────────────
    public class TreinoRealizado
    {
        [Key][Column("id_realizado")] public int IdRealizado { get; set; }
        [Column("id_treino")] public int IdTreino { get; set; }
        [Column("id_aluno")] public int IdAluno { get; set; }
        [Column("data_hora")] public DateTime DataHora { get; set; } = DateTime.UtcNow;
        [Column("duracao_min")] public int? DuracaoMin { get; set; }
        [Column("observacao")] public string? Observacao { get; set; }
        [ForeignKey("IdTreino")] public Treino? Treino { get; set; }
        public ICollection<TreinoRealizadoDetalhe>? Detalhes { get; set; }
    }

    // ─── TREINO_REALIZADO_DETALHE ───────────────────────────────
    public class TreinoRealizadoDetalhe
    {
        [Key][Column("id_detalhe")] public int IdDetalhe { get; set; }
        [Column("id_realizado")] public int IdRealizado { get; set; }
        [Column("id_item")] public int IdItem { get; set; }
        [Column("series_feitas")] public int? SeriesFeitas { get; set; }
        [Column("repeticoes_feitas")] public string? RepeticoesFeitas { get; set; }
        [Column("carga_usada_kg")] public decimal? CargaUsadaKg { get; set; }
        [Column("observacao")] public string? Observacao { get; set; }
    }

    // ─── AVALIACAO_FISICA ───────────────────────────────────────
    public class AvaliacaoFisica
    {
        [Key][Column("id_avaliacao")] public int IdAvaliacao { get; set; }
        [Column("id_aluno")] public int IdAluno { get; set; }
        [Column("id_professor")] public int IdProfessor { get; set; }
        [Column("data_avaliacao")] public DateOnly DataAvaliacao { get; set; }
        [Column("peso_kg")] public decimal? PesoKg { get; set; }
        [Column("altura_cm")] public decimal? AlturaCm { get; set; }
        [Column("imc")] public decimal? Imc { get; set; }
        [Column("perc_gordura")] public decimal? PercGordura { get; set; }
        [Column("massa_magra_kg")] public decimal? MassaMagraKg { get; set; }
        [Column("med_ombro")] public decimal? MedOmbro { get; set; }
        [Column("med_peitoral")] public decimal? MedPeitoral { get; set; }
        [Column("med_cintura")] public decimal? MedCintura { get; set; }
        [Column("med_abdomen")] public decimal? MedAbdomen { get; set; }
        [Column("med_quadril")] public decimal? MedQuadril { get; set; }
        [Column("med_coxa_d")] public decimal? MedCoxaD { get; set; }
        [Column("med_coxa_e")] public decimal? MedCoxaE { get; set; }
        [Column("med_panturrilha_d")] public decimal? MedPanturrilhaD { get; set; }
        [Column("med_panturrilha_e")] public decimal? MedPanturrilhaE { get; set; }
        [Column("med_braco_d")] public decimal? MedBracoD { get; set; }
        [Column("med_braco_e")] public decimal? MedBracoE { get; set; }
        [Column("observacao")] public string? Observacao { get; set; }
        [Column("criado_em")] public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
        [ForeignKey("IdAluno")] public Aluno? Aluno { get; set; }
        [ForeignKey("IdProfessor")] public Professor? Professor { get; set; }
    }
}
