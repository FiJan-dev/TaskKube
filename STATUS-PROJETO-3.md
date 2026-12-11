# Status do Projeto 3

O Projeto 3 está parcialmente implementado na branch `develop`. Os manifestos do Minikube e as suítes de testes do backend já estão no repositório. Faltam os testes E2E e o workflow do GitHub Actions.

| Requisito | Situação |
|---|---|
| Minikube com 3 pods de front-end balanceados por NGINX | Configurado nos manifestos em `k8s/`. Os scripts `deploy.sh` e `deploy.ps1` fazem o deploy, e a rota `/whoami` permite identificar qual pod atendeu a requisição. A execução no cluster ainda precisa ser validada. |
| Pelo menos 7 testes unitários | 11 casos implementados com Vitest em `backend/tests/unit/validators.test.ts`. |
| Pelo menos 3 testes de integração | 4 casos implementados com Supertest e PostgreSQL em `backend/tests/integration/api.test.ts`, cobrindo autenticação e operações de tarefas. |
| Pelo menos 2 testes E2E | Nenhum encontrado no repositório. |
| GitHub Actions executando todos os testes em pushes para `main` e pull requests com destino a `main` | Pendente. O repositório ainda não tem um workflow em `.github/workflows/`. |

## Pendências

- Implementar pelo menos dois testes E2E.
- Configurar o workflow para executar os testes unitários, de integração e E2E no runner do GitHub.
- Integrar as mudanças à `main` e confirmar que as três suítes passam no runner.
- Executar o deploy no Minikube e confirmar, pela rota `/whoami`, que o NGINX distribui requisições entre as três réplicas.

A revisão conferiu os casos no código e a sintaxe do `deploy.sh`. As suítes e o deploy ficaram sem execução nesta revisão. A referência local de `origin/main` ainda aponta para o Projeto 1.
