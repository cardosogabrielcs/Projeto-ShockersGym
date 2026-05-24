# 🏋️ SHOCKERS GYM — Guia de Configuração Completo

> **Projeto:** PIM III – ADS – UNIP  
> **Stack:** C# ASP.NET Core 8 + PostgreSQL + HTML/CSS/JS

---

## 📁 Estrutura do Projeto

```
shockers-gym/
├── backend/
│   └── ShockersGym/
│       ├── Controllers/
│       │   ├── AuthController.cs        ← Login, Cadastro, Planos, Unidades
│       │   ├── ProfessorController.cs   ← Dashboard, Alunos, Treinos, Pagamentos
│       │   └── AlunoController.cs       ← Dashboard, Mensalidade, Treinos
│       ├── Data/
│       │   └── AppDbContext.cs          ← Entity Framework + PostgreSQL
│       ├── DTOs/
│       │   └── Dtos.cs                  ← Objetos de transferência de dados
│       ├── Models/
│       │   └── Models.cs                ← Todas as entidades do banco
│       ├── Services/
│       │   └── TokenService.cs          ← Geração de tokens JWT
│       ├── appsettings.json             ← ⚠️ Configure sua string de conexão aqui
│       ├── Program.cs                   ← Configuração da aplicação
│       └── ShockersGym.csproj
│
└── frontend/
    ├── index.html                       ← Landing page pública
    ├── login.html                       ← Login + Cadastro (3 etapas)
    ├── professor-dashboard.html         ← Painel do professor
    ├── aluno-dashboard.html             ← Painel do aluno
    ├── assets/
    │   ├── logo.png                     ← ⚠️ Copie de uploads
    │   ├── libras.png                   ← ⚠️ Copie de uploads
    │   ├── academia_2.jpg               ← ⚠️ Copie de uploads
    │   ├── academia_3.jpeg              ← ⚠️ Copie de uploads
    │   └── academia_4.jfif              ← ⚠️ Copie de uploads
    ├── css/
    │   ├── style.css                    ← Design system global
    │   └── home.css                     ← Estilos da landing page
    └── js/
        ├── api.js                       ← API service + utilidades
        ├── home.js                      ← Lógica da homepage
        ├── login.js                     ← Login e cadastro multi-etapas
        ├── professor.js                 ← Dashboard do professor
        └── aluno.js                     ← Dashboard do aluno
```

---

## ⚙️ PASSO A PASSO — Configuração Completa

---

### ETAPA 1 — Instalar Pré-requisitos

1. **[.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)**  
   - Baixe e instale o .NET 8 SDK (não só o Runtime)
   - Verifique: `dotnet --version` → deve mostrar `8.x.x`

2. **[PostgreSQL 14+](https://www.postgresql.org/download/)**  
   - Durante a instalação, defina uma senha para o usuário `postgres`
   - Anote a porta (padrão: `5432`)

3. **[Visual Studio Code](https://code.visualstudio.com/)**  
   - Instale as extensões:
     - **C#** (by Microsoft — `ms-dotnettools.csharp`)
     - **C# Dev Kit** (by Microsoft — `ms-dotnettools.csdevkit`)
     - **REST Client** (opcional, para testar a API)
     - **Live Server** (para o frontend)

4. **[pgAdmin 4](https://www.pgadmin.org/)** (opcional, mas recomendado)  
   - Interface gráfica para gerenciar o PostgreSQL

---

### ETAPA 2 — Criar o Banco de Dados

#### 2.1 — Pelo pgAdmin

1. Abra o **pgAdmin 4**
2. Expanda **Servers → PostgreSQL → Databases**
3. Clique com botão direito em **Databases → Create → Database...**
4. Name: `shockers_gym` → **Save**

#### 2.2 — Pelo terminal (alternativo)

```bash
# Abra o psql
psql -U postgres

# Crie o banco
CREATE DATABASE shockers_gym;

# Saia
\q
```

#### 2.3 — Executar o Script SQL

1. No **pgAdmin**, clique com botão direito no banco `shockers_gym`
2. Clique em **Query Tool**
3. Abra o arquivo `shockers_gym_postgres.sql`
4. Pressione **F5** ou clique em ▶ **Execute**
5. Todos os schemas, tabelas, views e dados de exemplo serão criados ✅

---

### ETAPA 3 — Configurar a String de Conexão

Abra o arquivo:
```
backend/ShockersGym/appsettings.json
```

Edite a linha de conexão com **suas credenciais**:

```json
"ConnectionStrings": {
  "DefaultConnection": "Host=localhost;Port=5432;Database=shockers_gym;Username=postgres;Password=SUA_SENHA_AQUI"
}
```

| Parâmetro  | Valor padrão     | O que é                         |
|------------|------------------|---------------------------------|
| `Host`     | `localhost`      | Endereço do PostgreSQL           |
| `Port`     | `5432`           | Porta do PostgreSQL              |
| `Database` | `shockers_gym`   | Nome do banco criado             |
| `Username` | `postgres`       | Usuário do PostgreSQL            |
| `Password` | ⚠️ Defina a sua  | Senha definida na instalação     |

---

### ETAPA 4 — Instalar Dependências do Backend

Abra o terminal no VS Code:

1. Pressione **Ctrl + `** (acento grave) para abrir o terminal
2. Navegue até a pasta do backend:

```bash
cd backend/ShockersGym
```

3. Restaure os pacotes NuGet:

```bash
dotnet restore
```

Isso instalará automaticamente:
- `Npgsql.EntityFrameworkCore.PostgreSQL` — Driver do PostgreSQL
- `BCrypt.Net-Next` — Hash seguro de senhas
- `Microsoft.AspNetCore.Authentication.JwtBearer` — Autenticação JWT
- `Swashbuckle.AspNetCore` — Documentação Swagger

---

### ETAPA 5 — Executar o Backend

```bash
# Na pasta backend/ShockersGym
dotnet run
```

Você verá:
```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5000
```

✅ **A API estará disponível em:** `http://localhost:5000`

#### Testando com Swagger

Acesse no navegador:
```
http://localhost:5000/swagger
```

A documentação interativa da API será exibida com todos os endpoints.

---

### ETAPA 6 — Criar Usuários de Teste com Hash Real

O script SQL insere usuários com hashes fictícios (`$2b$12$HASH_...`).  
Para criar usuários reais que funcionem no login, execute este script C# **uma única vez**:

Adicione ao `Program.cs` temporariamente, antes de `app.Run()`:

```csharp
// ─── SEED: Criar hashes reais de senha (executar só uma vez) ───
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var usuarios = db.Usuarios.ToList();
    foreach (var u in usuarios)
    {
        if (u.SenhaHash.StartsWith("$2b$12$HASH_"))
        {
            u.SenhaHash = BCrypt.Net.BCrypt.HashPassword("123456");
        }
    }
    db.SaveChanges();
}
```

Após executar uma vez, **remova este bloco**.

**Credenciais de teste após o seed:**

| Perfil     | E-mail                              | Senha    |
|------------|-------------------------------------|----------|
| Admin      | admin@shockersgym.com.br            | `123456` |
| Professor  | carlos.mendes@shockersgym.com.br    | `123456` |
| Professor  | fernanda.lima@shockersgym.com.br    | `123456` |
| Aluno      | joao.silva@email.com                | `123456` |
| Aluno      | mariana.costa@email.com             | `123456` |

---

### ETAPA 7 — Executar o Frontend

#### Opção A — Live Server (VS Code)

1. Instale a extensão **Live Server** no VS Code
2. Abra a pasta `frontend/`
3. Clique com botão direito no `index.html`
4. Selecione **"Open with Live Server"**
5. O site abrirá em `http://127.0.0.1:5500`

#### Opção B — Servidor Python (sem extensão)

```bash
# Na pasta frontend/
python -m http.server 3000

# Acesse: http://localhost:3000
```

---

### ETAPA 8 — Copiar os Assets (Imagens)

Copie os arquivos de imagem fornecidos para a pasta `frontend/assets/`:

```
logo.png        → frontend/assets/logo.png
libras.png      → frontend/assets/libras.png
homepage.png    → frontend/assets/homepage.png
academia_2.jpg  → frontend/assets/academia_2.jpg
academia_3.jpeg → frontend/assets/academia_3.jpeg
academia_4.jfif → frontend/assets/academia_4.jfif
```

---

### ETAPA 9 — Configurar CORS (se necessário)

Se o frontend rodar em porta diferente de `5500`, edite o `appsettings.json`:

```json
"Cors": {
  "AllowedOrigins": [
    "http://localhost:3000",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://127.0.0.1:3000"
  ]
}
```

---

## 🔐 Fluxo de Autenticação

```
1. Usuário envia e-mail + senha → POST /api/auth/login
2. Backend verifica BCrypt hash no banco
3. Retorna JWT Token (válido por 8h)
4. Frontend armazena token no localStorage
5. Todas as requisições seguintes enviam: Authorization: Bearer {token}
6. Backend valida o token e identifica o perfil (admin/professor/aluno)
```

---

## 📡 Endpoints Principais

### Auth (público)
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/cadastro` | Cadastro de aluno |
| GET | `/api/auth/planos` | Lista planos |
| GET | `/api/auth/unidades` | Lista unidades |

### Professor (🔒 token professor/admin)
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/professor/dashboard` | Estatísticas gerais |
| GET | `/api/professor/alunos` | Lista alunos |
| PUT | `/api/professor/aluno/status` | Ativa/bloqueia aluno |
| GET | `/api/professor/treinos` | Lista treinos |
| POST | `/api/professor/treino` | Cria treino personalizado |
| DELETE | `/api/professor/treino/{id}` | Remove treino |
| GET | `/api/professor/pagamentos` | Pagamentos dos alunos |
| GET | `/api/professor/exercicios` | Lista exercícios |

### Aluno (🔒 token aluno)
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/aluno/dashboard` | Dados completos do aluno |
| GET | `/api/aluno/formas-pagamento` | Formas disponíveis |
| POST | `/api/aluno/pagar` | Confirma pagamento |

---

## ❓ Solução de Problemas

### ❌ "Connection refused" ao rodar o backend

**Causa:** PostgreSQL não está rodando  
**Solução:**
```bash
# Windows
net start postgresql-x64-14

# Linux/Mac
sudo service postgresql start
```

### ❌ "Password authentication failed"

**Causa:** Senha incorreta no `appsettings.json`  
**Solução:** Verifique a senha definida durante a instalação do PostgreSQL

### ❌ "Database does not exist"

**Causa:** Banco `shockers_gym` não foi criado  
**Solução:** Repita a Etapa 2

### ❌ CORS Error no frontend

**Causa:** URL do frontend não está na lista de origens permitidas  
**Solução:** Adicione a URL no `appsettings.json` em `Cors:AllowedOrigins`

### ❌ Login retorna 401 após seed

**Causa:** Hash não foi gerado corretamente  
**Solução:** Tente cadastrar um novo usuário pela tela de cadastro

---

## 🚀 Deploy (Produção)

Para publicar em um servidor:

```bash
# Compilar o backend
cd backend/ShockersGym
dotnet publish -c Release -o ./publish

# O frontend é estático — basta hospedar os arquivos
# em qualquer servidor web (Nginx, Apache, Netlify, etc.)
```

Lembre-se de:
1. Alterar a `API_URL` em `frontend/js/api.js` para o endereço de produção
2. Configurar HTTPS
3. Usar variáveis de ambiente para senhas e chaves JWT

---

## 🌐 Acessibilidade — LIBRAS

O sistema inclui um **botão fixo de LIBRAS** em todas as páginas (ícone 🤟).

Ao clicar, abre o alfabeto completo em LIBRAS (`libras.png`).

Para integração completa com intérprete de LIBRAS em vídeo, considere o plugin **[VLibras](https://vlibras.gov.br/)** do governo federal:

```html
<!-- Adicione antes de </body> no HTML -->
<div vw class="enabled">
  <div vw-access-button class="active"></div>
  <div vw-plugin-wrapper>
    <div class="vw-plugin-top-wrapper"></div>
  </div>
</div>
<script src="https://vlibras.gov.br/app/vlibras-plugin.js"></script>
<script>new window.VLibras.Widget('https://vlibras.gov.br/app');</script>
```

---

*Shockers Gym — PIM III · ADS · UNIP · 2025*
