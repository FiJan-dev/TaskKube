# Deploy no Minikube pelo Windows. Requer Docker Desktop, Minikube e kubectl instalados.
# Executar no PowerShell, na pasta do projeto:
#   powershell -ExecutionPolicy Bypass -File .\deploy.ps1
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Check([string]$etapa) {
    if ($LASTEXITCODE -ne 0) { throw "Falha em: $etapa (codigo $LASTEXITCODE)" }
}

Write-Host "==> [1/5] Iniciando o Minikube" -ForegroundColor Cyan
minikube status *> $null
if ($LASTEXITCODE -ne 0) {
    minikube start --driver=docker --cpus=4 --memory=6144
    Check "minikube start"
}

Write-Host "==> [2/5] Habilitando o Ingress Controller NGINX" -ForegroundColor Cyan
minikube addons enable ingress; Check "addons enable ingress"
kubectl -n ingress-nginx rollout status deployment/ingress-nginx-controller --timeout=300s
Check "ingress rollout"

Write-Host "==> [3/5] Construindo as imagens e carregando no Minikube" -ForegroundColor Cyan
docker build -t todo-backend:v1 ./backend;   Check "build backend"
docker build -t todo-frontend:v1 ./frontend; Check "build frontend"
minikube image load todo-backend:v1;  Check "image load backend"
minikube image load todo-frontend:v1; Check "image load frontend"

Write-Host "==> [4/5] Aplicando os manifestos" -ForegroundColor Cyan
kubectl apply -f k8s/; Check "kubectl apply"
foreach ($d in "db", "backend", "frontend") {
    kubectl rollout status deployment/$d --timeout=300s; Check "rollout $d"
}

Write-Host "==> [5/5] Estado do cluster" -ForegroundColor Cyan
kubectl get deployments,pods,services,ingress -o wide

Write-Host ""
Write-Host "Para acessar http://localhost:8080, rode em outro terminal:" -ForegroundColor Green
Write-Host "  kubectl port-forward -n ingress-nginx service/ingress-nginx-controller 8080:80"
