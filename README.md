# cloud-task-manager

Aplicação To-Do List em 3 camadas: **Next.js** (front-end), **Express + Prisma**
(application server) e **PostgreSQL** (banco de dados). Ela roda em containers num
cluster Kubernetes local gerenciado pelo **Minikube**.


## Arquitetura

```
Navegador  →  http://localhost:8080
     │  kubectl port-forward → Ingress Controller NGINX
     ▼
Ingress "todo-ingress"
   ├── /api/*  →  Service backend  →  Pod backend (Express, 1 réplica)
   │                                       │
   │                                       ▼
   │                               Service db  →  Pod db (PostgreSQL, 1 réplica + PVC)
   └── /*      →  Service frontend →  Pods frontend (Next.js, 3 réplicas balanceadas)
```

| Componente | Recursos Kubernetes | Arquivo |
|---|---|---|
| Banco PostgreSQL 16 | Secret, PVC, Deployment (1), Service `db` | `k8s/01-database.yaml` |
| Application server | Deployment (1), Service `backend` | `k8s/02-backend.yaml` |
| Front-end | Deployment (**3**), Service `frontend` | `k8s/03-frontend.yaml` |
| Balanceamento | Ingress (classe `nginx`) | `k8s/04-ingress.yaml` |

Os componentes se encontram pelo DNS interno do cluster (`db`, `backend`), sem IPs fixos.
O front-end chama a API por caminho relativo (`/api/...`), e o Ingress encaminha essas chamadas ao backend.

## Estrutura

```
deploy.ps1     deploy pelo Windows (PowerShell)
deploy.sh      deploy pelo Linux/macOS (bash)
k8s/           manifestos Kubernetes
backend/       API Express + Prisma (Dockerfile próprio)
frontend/      Next.js (Dockerfile próprio)
```

## Pré-requisitos

- **Docker** (no Windows: Docker Desktop aberto e *running*)
- **Minikube**
- **kubectl**

## Como executar

Na pasta do projeto, rode o script do seu sistema.

**Windows (PowerShell):**
```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1
```

**Linux/macOS:**
```sh
bash deploy.sh
```

O script inicia o Minikube, liga o Ingress NGINX, constrói as imagens no Docker da máquina,
carrega as imagens no Minikube (`minikube image load`) e aplica os manifestos.

Depois, em outro terminal:
```sh
kubectl port-forward -n ingress-nginx service/ingress-nginx-controller 8080:80
```
Por fim, abra **http://localhost:8080**.

### Passo a passo manual (equivalente aos scripts)

```sh
minikube start --driver=docker --cpus=4 --memory=6144
minikube addons enable ingress

docker build -t todo-backend:v1 ./backend
docker build -t todo-frontend:v1 ./frontend
minikube image load todo-backend:v1
minikube image load todo-frontend:v1

kubectl apply -f k8s/
kubectl get pods -w
```

## Verificações

```sh
kubectl get deployments,pods,services,ingress -o wide

# balanceamento: os nomes dos 3 Pods do front-end se alternam
for i in $(seq 1 9); do curl -s http://localhost:8080/whoami; done
```
No PowerShell:
```powershell
1..9 | ForEach-Object { (Invoke-WebRequest http://localhost:8080/whoami -UseBasicParsing).Content }
```
Também funciona no navegador: abra http://localhost:8080/whoami e aperte F5 várias vezes.

```sh
# recriação automática de Pods
kubectl delete pod -l app=frontend --wait=false
kubectl get pods -l app=frontend -w

# logs
kubectl logs deploy/backend
kubectl logs -l app=frontend --prefix
```

A rota `/whoami` (`frontend/src/app/whoami/route.ts`) responde com o nome do Pod que
atendeu a requisição. O port-forward aponta para o Ingress Controller, e não para um Service.
Por isso cada requisição passa pelo NGINX, que a distribui entre as réplicas.

## Atualizar uma versão (rolling update)

```sh
docker build -t todo-frontend:v2 ./frontend
minikube image load todo-frontend:v2
kubectl set image deployment/frontend frontend=todo-frontend:v2
kubectl rollout status deployment/frontend
kubectl rollout undo deployment/frontend   # volta para a versão anterior
```

## Problemas comuns

- **ErrImageNeverPull**: a imagem não foi carregada no Minikube. Rode `minikube image load NOME:TAG`.
- **backend em CrashLoopBackOff**: veja `kubectl logs deploy/backend` (normalmente o `prisma db push` não alcançou o banco).
- **Pods em Pending ou reiniciando por memória**: rode `minikube delete` e inicie com mais `--memory`.

## Desligar e limpar

```sh
kubectl delete -f k8s/   # remove a aplicação (o PVC do banco também)
minikube stop            # para o cluster (minikube delete apaga)
```

## Testes E2E

Com a aplicação de teste acessível pelo Ingress em `http://localhost:8080`, execute na raiz do repositório

```sh
cd e2e
npm ci
npx playwright install chromium
npm test
```

Para usar outro endereço, defina `E2E_BASE_URL` com a URL que atende o frontend e a API. Cada cenário cadastra uma conta exclusiva no banco de teste.
