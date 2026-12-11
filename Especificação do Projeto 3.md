# Especificação do Projeto 3

## Escola Politécnica – PUC Campinas, 2026 antonio.forster@puc-campinas.edu.br Computação em nuvem Data de Entrega: 04/12 Antonio Forster


## Objetivo do Projeto

Os alunos deverão utilizar o projeto 1 ja desenvolvido para implementar um pipeline de CI/CD utilizando o github actions e sobre plataforma do Minikube.

- O projeto pode ser modificado para utilizar containers ao inves de VMs gerenciado por Minikube.

- O minikube deverá implementar um deployment com 3 Pods de front-end balanceados com um ingress controller baseado em NGINX. Outros componentes (banco de dados, application servers) podem ser implementados por somente 1 pod.

- Poderá ser utilizado um(1) repositório no github para cada componente, ou um único repositório github somente para o projeto todo.

- Deverão ser implementados pelo menos 2 E2E tests, 3 integration tests e 7 unit tests.

- Deverá ser utilizado o runner do github para a execução dos testes;

- Pode-se utilizar containers adicionais para a execução dos tests caso o workflow seja aplicavel somente a um dos componentes da solução.

- O workflow no github deverá ser acionado a cada commit ou merge (pull request) feito na main, disparando todos os testes. Não é necessário que seja feito deployment automatizado.


## Método de avaliação

- Os projetos serão avaliados em 04/12, porém caso os alunos desejem, poderá ser avaliado antes.

- Caso o tempo seja curto para avaliar todos ao longo da aula limite, os projetos deverão ter seus códigos submetidos no Canvas em tarefa a ser criada, e deverá ser adicionado um checksum criptográfico, que garantirá que o projeto poderá ser avaliado posteriormente sem que seja alterado, desta forma garantindo que todos tiveram o mesmo tempo para desenvolve-lo (estarei indicando como fazer). Alternativamente, se for necessária avaliação em aula posterior, será feito um checkout no git no ultimo commit feito dentro do prazo de desenvolvimento, e este será avaliado.

- A avaliação será feita considerando os seguintes pontos:

- Validade técnica real da implementação do workflow e do deployment no minikube

- Validade técnica dos testes unitários, integration e E2E.

Na avaliação, todos os integrantes do grupo poderão ser questionados aleatóriamente sobre a solução e sobre os pontos acima descritos.
