# Project Manager

API REST para gerenciar usuários e tarefas de um quadro Kanban.

Usuários e tarefas são armazenados no MongoDB. O quadro Kanban usa os status `To Do`, `In Progress` e `Done`.

## Executar localmente

Com Docker e o plugin Docker Compose disponíveis, execute na raiz do repositório.

```bash
docker compose up -d --build --wait
```

A API fica disponível em `http://localhost:3000`. Para usar outra porta, defina a variável `API_PORT` antes de iniciar. Os dados ficam no volume `mongo-data`. Para parar a aplicação, execute `docker compose down`.

## Saúde e usuários

| Método | Rota | Resultado |
| --- | --- | --- |
| GET | `/health` | Verifica a conexão com o MongoDB |
| POST | `/users` | Cadastra um usuário e retorna `201` |
| GET | `/users` | Lista os usuários |
| GET | `/users/:id` | Consulta um usuário |
| PATCH | `/users/:id` | Atualiza os campos enviados |

No cadastro, envie `name` e `email`. O campo opcional `photoUrl` aceita uma URL HTTP ou HTTPS e pode receber `null` para remover a foto. A resposta inclui `id`, `createdAt` e `updatedAt`.

```json
{
  "name": "Ana Silva",
  "email": "ana@example.com",
  "photoUrl": "https://example.com/ana.jpg"
}
```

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

```json
{
  "title": "Preparar a demonstração",
  "description": "Revisar o roteiro e organizar os cartões.",
  "creatorId": "65a000000000000000000001",
  "participantIds": ["65a000000000000000000002"],
  "priority": "high",
  "startDate": "2026-12-22",
  "endDate": "2026-12-23"
}
```

- O status inicial é `To Do`, a prioridade padrão é `medium` e o progresso inicial é `0`.
- As prioridades aceitas são `low`, `medium` e `high`. O progresso é um número entre `0` e `100`, inclusive.
- As datas de início e término podem ser omitidas ou receber `null`. Envie uma data `YYYY-MM-DD` ou um timestamp ISO 8601 com fuso. A API interpreta datas sem horário como meia-noite UTC e exige que o término seja igual ou posterior ao início.
- Em `PATCH`, `participantIds` substitui a lista atual. Envie `[]` para remover todos os participantes. O criador é definido no cadastro.

Para mover um cartão e registrar o andamento, envie este corpo em `PATCH /tasks/:id`.

```json
{
  "status": "In Progress",
  "progress": 50
}
```

A API retorna `400` para dados inválidos e `404` se a tarefa ou um usuário indicado estiver ausente. Se outra edição modificar a tarefa durante a atualização, a API pode retornar `409`. Consulte a versão atual antes de tentar novamente.
