using Microsoft.EntityFrameworkCore;
using ShockersGym.Models;

namespace ShockersGym.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        // Tables
        public DbSet<Unidade> Unidades { get; set; }
        public DbSet<Usuario> Usuarios { get; set; }
        public DbSet<Sessao> Sessoes { get; set; }
        public DbSet<TokenRecuperacao> TokensRecuperacao { get; set; }
        public DbSet<LogAcesso> LogsAcesso { get; set; }
        public DbSet<Plano> Planos { get; set; }
        public DbSet<Professor> Professores { get; set; }
        public DbSet<ProfessorUnidade> ProfessorUnidades { get; set; }
        public DbSet<Aluno> Alunos { get; set; }
        public DbSet<FormaPagamento> FormasPagamento { get; set; }
        public DbSet<Pagamento> Pagamentos { get; set; }
        public DbSet<GrupoMuscular> GruposMusculares { get; set; }
        public DbSet<Exercicio> Exercicios { get; set; }
        public DbSet<Treino> Treinos { get; set; }
        public DbSet<TreinoExercicio> TreinoExercicios { get; set; }
        public DbSet<TreinoRealizado> TreinosRealizados { get; set; }
        public DbSet<TreinoRealizadoDetalhe> TreinosRealizadosDetalhes { get; set; }
        public DbSet<AvaliacaoFisica> AvaliacoesFisicas { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Map to snake_case table names (PostgreSQL convention)
            modelBuilder.Entity<Unidade>().ToTable("unidade");
            modelBuilder.Entity<Usuario>().ToTable("usuario");
            modelBuilder.Entity<Sessao>().ToTable("sessao");
            modelBuilder.Entity<TokenRecuperacao>().ToTable("token_recuperacao");
            modelBuilder.Entity<LogAcesso>().ToTable("log_acesso");
            modelBuilder.Entity<Plano>().ToTable("plano");
            modelBuilder.Entity<Professor>().ToTable("professor");
            modelBuilder.Entity<ProfessorUnidade>().ToTable("professor_unidade");
            modelBuilder.Entity<Aluno>().ToTable("aluno");
            modelBuilder.Entity<FormaPagamento>().ToTable("forma_pagamento");
            modelBuilder.Entity<Pagamento>().ToTable("pagamento");
            modelBuilder.Entity<GrupoMuscular>().ToTable("grupo_muscular");
            modelBuilder.Entity<Exercicio>().ToTable("exercicio");
            modelBuilder.Entity<Treino>().ToTable("treino");
            modelBuilder.Entity<TreinoExercicio>().ToTable("treino_exercicio");
            modelBuilder.Entity<TreinoRealizado>().ToTable("treino_realizado");
            modelBuilder.Entity<TreinoRealizadoDetalhe>().ToTable("treino_realizado_detalhe");
            modelBuilder.Entity<AvaliacaoFisica>().ToTable("avaliacao_fisica");

            // Composite PK for ProfessorUnidade
            modelBuilder.Entity<ProfessorUnidade>()
                .HasKey(pu => new { pu.IdProfessor, pu.IdUnidade });

            // BUG CORRIGIDO: ValueGeneratedOnAddOrUpdate() sozinho não impede que o EF Core
            // tente escrever o valor em INSERT/UPDATE, causando erro no PostgreSQL
            // (coluna GENERATED ALWAYS AS). HasComputedColumnSql() é o correto.
            modelBuilder.Entity<AvaliacaoFisica>()
                .Property(a => a.Imc)
                .HasComputedColumnSql("round((peso_kg / power(altura_cm / 100.0, 2)), 2)", stored: true);
        }
    }
}
