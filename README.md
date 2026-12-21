# Project Manager

API REST para gerenciar usuários e tarefas de um quadro Kanban.

Na etapa 1, a API oferece cadastro, consulta, listagem e atualização de usuários com persistência no MongoDB.

## Executar localmente

Com Docker e o plugin Docker Compose disponíveis, execute na raiz do repositório.

```bash
docker compose up -d --build --wait
```

A API fica disponível em `http://localhost:3000`. Para usar outra porta, defina a variável `API_PORT` antes de iniciar. Os dados ficam no volume `mongo-data`. Para parar a aplicação, execute `docker compose down`.

## Rotas da etapa 1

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
