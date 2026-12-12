# Como funcionam os testes E2E do TaskKube

A suíte cobre duas ações centrais do TaskKube pelo navegador: entrar e sair da conta, e concluir uma tarefa criada pelo próprio usuário. Esses fluxos complementam os testes unitários e de integração porque também exercitam os formulários, os redirecionamentos e a exibição dos dados que a API devolve. Os dois cenários estão em [taskkube.spec.js](./taskkube.spec.js).

## Por que usar Playwright

O resultado dos dois fluxos depende do que acontece no navegador. Por exemplo, a API pode aceitar o login e, ainda assim, o frontend falhar ao abrir a lista de tarefas. O Playwright executa o JavaScript da página em um navegador real e permite verificar tanto o endereço de destino quanto o conteúdo que o usuário vê. No cenário de logout, ele também permite reabrir a lista na mesma aba, preservando as condições em que o usuário tentaria voltar à página.

O Playwright aguarda um botão ficar disponível para o clique e repete verificações como `toBeVisible()` até que a condição seja satisfeita ou o tempo se esgote. Isso importa no TaskKube porque uma ação pode envolver uma chamada à API e um redirecionamento antes de produzir um resultado visível. O teste descreve esse resultado sem precisar adivinhar quantos segundos a aplicação levará para responder.

## Por que organizar a suíte em `e2e/`

Os testes exercitam o TaskKube como uma aplicação completa. No Minikube, o navegador acessa um único endereço. O Ingress NGINX encaminha as páginas ao frontend Next.js e as requisições em `/api` ao backend Express, que acessa o PostgreSQL por meio do Prisma. Ao concluir uma tarefa e recarregar a lista, o teste percorre esse caminho na gravação e na leitura. Por isso, a suíte usa o mesmo ponto de entrada do usuário e verifica o status que volta a aparecer na tela. [Rotas do Ingress](../k8s/04-ingress.yaml)

A pasta `e2e/` tem seu próprio `package.json` porque o Playwright é uma dependência de quem executa os testes. Essa organização permite instalar a suíte separadamente dos serviços e apontá-la para uma instância já em execução. O endereço fica em `playwright.config.js`, de modo que trocar o ambiente exige mudar apenas `E2E_BASE_URL`. Os dois cenários cabem em um único arquivo, e a função `cadastrarEEntrar` concentra a sequência que ambos repetiriam. Se o formulário de login mudar, há um só trecho de preparação para atualizar.

## O que os dois testes compartilham

Cada chamada a `test(...)` define um cenário. O Playwright entrega a ele uma `page`, uma aba de navegador com armazenamento isolado. A função `cadastrarEEntrar(page)` usa essa aba para preencher o cadastro, aguardar o retorno ao login e entrar com a conta recém-criada. Ao final, verifica tanto a URL `/tarefas` quanto o título visível **Minhas tarefas**. Assim, o teste só prossegue depois que a tela esperada aparece.

O isolamento do navegador cobre dados locais, como a identificação do usuário salva pelo frontend. Já as contas ficam no banco compartilhado entre execuções. Por isso, a função usa `randomUUID()` para gerar um e-mail exclusivo a cada chamada. Os testes podem rodar sozinhos ou em qualquer ordem, mesmo que os dados de execuções anteriores ainda estejam no banco.

Os campos são localizados por identificadores do formulário, como `#email`. Nos botões e links, `getByRole` combina a função do elemento com seu nome na interface. Por exemplo, `getByRole('button', { name: 'Entrar' })` continua encontrando o botão se suas classes de estilo mudarem. As verificações com `await expect(...)` aguardam a condição esperada até o tempo limite. Isso acomoda o atraso entre o envio do formulário, a resposta da API e o redirecionamento.

## Cenário 1 — Cadastro, login e logout

Após o cadastro e o login, o teste clica em **Sair** e verifica que o navegador voltou para `/`. Em seguida, chama `page.goto('/tarefas')` na mesma aba, como faria alguém que tentasse reabrir a lista usando um favorito. O teste exige um novo redirecionamento para `/` e verifica que o botão **Entrar** está visível.

A segunda tentativa de acesso é importante porque o clique em **Sair** poderia levar ao login mesmo se o frontend esquecesse de limpar o usuário do armazenamento local. Nesse caso, reabrir `/tarefas` revelaria a falha. O comportamento coberto aqui é o controle de navegação do frontend.

## Cenário 2 — Criação, conclusão e persistência da tarefa

Com uma conta nova, o teste abre **+ Nova tarefa**, preenche o título **Revisar o projeto** e escolhe um prazo sete dias à frente. O cálculo relativo mantém a data válida quando a suíte roda novamente no futuro. A lista dessa conta começa vazia, então um título fixo basta para identificar a tarefa.

Depois de salvar, o teste verifica o retorno a `/tarefas`, o título criado e o texto **Status: Pendente**. Ao clicar em **Concluir**, exige que o status mude para **Concluída**. Verificar os dois estados permite detectar tanto uma tarefa criada com o status errado quanto uma conclusão que não surtiu efeito.

Por fim, `page.reload()` descarta o estado da tela e faz a aplicação buscar as tarefas novamente na API. O teste procura outra vez o título e o status concluído. Essa última leitura detecta o caso em que a tela mostra a alteração logo após o clique, mas a API ainda devolve a tarefa como pendente ao reabrir a lista.

## Ambiente de execução

O [arquivo de configuração](./playwright.config.js) define `http://localhost:8080` como endereço padrão do Ingress. A variável `E2E_BASE_URL` permite apontar a mesma suíte para outro ambiente de teste que sirva o frontend e a API. Os cenários criam contas e tarefas nesse ambiente. Os comandos de instalação e execução estão no [README do projeto](../README.md#testes-e2e).
