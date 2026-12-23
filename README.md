# Project Manager

API REST para gerenciar usuários e tarefas de um quadro Kanban.

Usuários e tarefas são armazenados no MongoDB. O quadro Kanban usa os status `To Do`, `In Progress` e `Done`.

## Executar localmente

Com Docker e o plugin Docker Compose disponíveis, execute na raiz do repositório.

```bash
docker compose up -d --build --wait
docker compose ps
```

A API fica disponível em `http://127.0.0.1:3000`. Defina a variável `API_PORT` antes de iniciar para usar outra porta. O MongoDB guarda os dados no volume `mongo-data`, que é preservado após `docker compose down`.

## Saúde e usuários

| Método | Rota | Resultado |
| --- | --- | --- |
| GET | `/health` | Verifica a conexão com o MongoDB |
| POST | `/users` | Cadastra um usuário e retorna `201` |
| GET | `/users` | Lista os usuários |
| GET | `/users/:id` | Consulta um usuário |
| PATCH | `/users/:id` | Atualiza os campos enviados |

No cadastro, envie `name` e `email`. O campo opcional `photoUrl` aceita uma URL HTTP ou HTTPS e pode receber `null` para remover a foto. A resposta inclui `id`, `createdAt` e `updatedAt`.

A API retorna `400` para dados ou IDs inválidos, `404` quando o ID válido não existe e `409` quando o e-mail já está cadastrado. A checagem de e-mail considera maiúsculas e minúsculas equivalentes.

## Tarefas do Kanban

| Método | Rota | Resultado |
| --- | --- | --- |
| POST | `/tasks` | Cria uma tarefa e retorna `201` |
| GET | `/tasks` | Lista as tarefas do quadro |
| GET | `/tasks/:id` | Consulta uma tarefa |
| PATCH | `/tasks/:id` | Atualiza os campos enviados |
| DELETE | `/tasks/:id` | Exclui a tarefa e retorna `204` |

Use o `id` retornado pelas rotas de usuários em `creatorId` e `participantIds`. O cadastro exige `title`, `description` e `creatorId`. A API define `createdAt` na criação e retorna o criador e os participantes com `id`, `name` e `photoUrl`.

- O status inicial é `To Do`, a prioridade padrão é `medium` e o progresso inicial é `0`.
- As prioridades aceitas são `low`, `medium` e `high`. O progresso é um número entre `0` e `100`, inclusive.
- As datas de início e término podem ser omitidas ou receber `null`. Envie uma data `YYYY-MM-DD` ou um timestamp ISO 8601 com fuso. A API interpreta datas sem horário como meia-noite UTC e exige que o término seja igual ou posterior ao início.
- Em `PATCH`, `participantIds` substitui a lista atual. Envie `[]` para remover todos os participantes. O criador é definido no cadastro.

A API retorna `400` para dados inválidos e `404` se a tarefa ou um usuário indicado estiver ausente. Se outra edição modificar a tarefa durante a atualização, a API pode retornar `409`. Consulte a versão atual antes de tentar novamente.

## Exemplo completo no PowerShell

Verifique a saúde da API e cadastre dois usuários. Os e-mails gerados permitem repetir o exemplo.

```powershell
$api = 'http://127.0.0.1:3000'
$json = 'application/json; charset=utf-8'
$suffix = [guid]::NewGuid().ToString('N')
Invoke-RestMethod "$api/health"

$creator = Invoke-RestMethod -Method Post -Uri "$api/users" -ContentType $json -Body (@{
    name = 'Ana Silva'
    email = "ana-$suffix@example.com"
} | ConvertTo-Json)

$participant = Invoke-RestMethod -Method Post -Uri "$api/users" -ContentType $json -Body (@{
    name = 'Bruno Souza'
    email = "bruno-$suffix@example.com"
    photoUrl = 'https://example.com/bruno.jpg'
} | ConvertTo-Json)
```

Crie uma tarefa usando os IDs retornados pelos cadastros.

```powershell
$task = Invoke-RestMethod -Method Post -Uri "$api/tasks" -ContentType $json -Body (@{
    title = 'Preparar a demonstração'
    description = 'Revisar o roteiro e organizar os cartões.'
    creatorId = $creator.id
    participantIds = @($participant.id)
    priority = 'high'
    startDate = '2027-01-10'
    endDate = '2027-01-11'
} | ConvertTo-Json)
$taskUrl = "$api/tasks/$($task.id)"
```

Mova o cartão para `In Progress`, registre o progresso, consulte a tarefa e exclua o cartão de exemplo.

```powershell
Invoke-RestMethod -Method Patch -Uri $taskUrl -ContentType $json -Body (@{
    status = 'In Progress'
    progress = 50
} | ConvertTo-Json)

Invoke-RestMethod $taskUrl
Invoke-RestMethod -Method Delete -Uri $taskUrl
```

## Testes de ponta a ponta

Com Node.js 22 ou superior e Docker disponíveis, rode a suíte em um projeto Compose separado. Os testes fazem requisições HTTP reais e cadastram usuários e tarefas fictícios no MongoDB.

```powershell
$env:API_PORT = '3139'
$env:API_BASE_URL = 'http://127.0.0.1:3139'
docker compose -p project-manager-e2e up -d --build --wait
npm run test:e2e
```

A suíte cobre a saúde da API, as operações de usuários e tarefas, as validações e a atualização concorrente de datas. Depois de testar, remova o projeto de teste e o volume com os dados fictícios.

```powershell
docker compose -p project-manager-e2e down --volumes
```
