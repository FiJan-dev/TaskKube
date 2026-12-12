#!/bin/bash
# Deploy no Minikube (Linux/macOS ou Git Bash). Requer Docker, Minikube e kubectl instalados.
# Uso, na pasta do projeto:  bash deploy.sh
set -e
cd "$(dirname "$0")"

echo "==> [1/5] Iniciando o Minikube"
minikube status >/dev/null 2>&1 || minikube start --driver=docker --cpus=4 --memory=6144

echo "==> [2/5] Habilitando o Ingress Controller NGINX"
minikube addons enable ingress
kubectl -n ingress-nginx rollout status deployment/ingress-nginx-controller --timeout=300s

echo "==> [3/5] Construindo as imagens e carregando no Minikube"
docker build -t todo-backend:v1 ./backend
docker build -t todo-frontend:v1 ./frontend
minikube image load todo-backend:v1
minikube image load todo-frontend:v1

echo "==> [4/5] Aplicando os manifestos"
kubectl apply -f k8s/
for d in db backend frontend; do
  kubectl rollout status deployment/$d --timeout=300s
done

echo "==> [5/5] Estado do cluster"
kubectl get deployments,pods,services,ingress -o wide

echo
echo "Para acessar http://localhost:8080, rode em outro terminal:"
echo "  kubectl port-forward -n ingress-nginx service/ingress-nginx-controller 8080:80"
