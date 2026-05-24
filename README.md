# 🏋️ Shockers Gym

Sistema web de gestão de academia desenvolvido como projeto acadêmico (PIM III — ADS — UNIP).  
Permite o gerenciamento de alunos, professores, treinos e mensalidades com painéis distintos para cada perfil.

---

## 🚀 Tecnologias

| Camada | Tecnologia |
|---|---|
| Backend | C# · ASP.NET Core 8 · Entity Framework Core |
| Banco de dados | PostgreSQL 14+ |
| Autenticação | JWT (JSON Web Tokens) |
| Frontend | HTML5 · CSS3 · JavaScript (Vanilla) |

---

## 👥 Perfis de acesso

- **Admin** — gerenciamento completo de alunos, professores, planos e unidades
- **Professor** — visualização de alunos, lançamento de treinos e controle de pagamentos
- **Aluno** — acompanhamento de treinos, mensalidades e dados pessoais

---

## 📁 Estrutura do projeto

```
shockers-gym/
├── backend/
│   └── ShockersGym/
│       ├── Controllers/       ← Auth, Admin, Professor, Aluno
│       ├── Models/            ← Entidades do banco de dados
│       ├── DTOs/              ← Objetos de transferência de dados
│       ├── Services/          ← TokenService (JWT)
│       ├── Data/              ← AppDbContext (Entity Framework)
│       ├── Program.cs         ← Configuração da aplicação
│       ├── appsettings.example.json  ← Modelo de configuração
│       └── ShockersGym.csproj
└── frontend/
    ├── index.html                  ← Landing page pública
    ├── login.html                  ← Login e cadastro (3 etapas)
    ├── admin-dashboard.html        ← Painel do administrador
    ├── professor-dashboard.html    ← Painel do professor
    ├── aluno-dashboard.html        ← Painel do aluno
    ├── css/
    │   ├── style.css               ← Design system global
    │   └── home.css                ← Estilos da landing page
    └── js/
        ├── api.js                  ← Serviço de comunicação com a API
        ├── login.js                ← Lógica de autenticação
        ├── admin.js                ← Dashboard do admin
        ├── professor.js            ← Dashboard do professor
        ├── aluno.js                ← Dashboard do aluno
        └── home.js                 ← Lógica da homepage
```

---

## ⚙️ Como rodar o projeto

### Pré-requisitos

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [PostgreSQL 14+](https://www.postgresql.org/download/)
- [Visual Studio Code](https://code.visualstudio.com/) (recomendado)

### 1. Clone o repositório

```bash
git clone https://github.com/riquegomes7/Projeto-ShockersGym.git
cd Projeto-ShockersGym
```

### 2. Configure o banco de dados

Crie um banco chamado `shockers_gym` no PostgreSQL:

```sql
CREATE DATABASE shockers_gym;
```

### 3. Configure o backend

Dentro da pasta `shockers-gym/backend/ShockersGym/`, copie o arquivo de exemplo e preencha com suas credenciais:

```bash
cp appsettings.example.json appsettings.json
```

Edite o `appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=shockers_gym;Username=SEU_USUARIO;Password=SUA_SENHA"
  },
  "Jwt": {
    "Key": "SUA_CHAVE_SECRETA",
    "Issuer": "ShockersGymAPI",
    "Audience": "ShockersGymApp",
    "ExpiresInHours": 8
  }
}
```

### 4. Execute o backend

```bash
cd shockers-gym/backend/ShockersGym
dotnet run
```

A API estará disponível em `https://localhost:5001`.

### 5. Abra o frontend

Abra o arquivo `shockers-gym/frontend/index.html` no navegador.  
Recomendado: usar a extensão **Live Server** do VS Code.

---

## 👨‍💻 Autores

Projeto desenvolvido em dupla como trabalho de PIM (Projeto Integrado Multidisciplinar) — Curso de ADS — UNIP.
