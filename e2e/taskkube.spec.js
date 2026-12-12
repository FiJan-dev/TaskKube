const { randomUUID } = require('node:crypto');
const { test, expect } = require('@playwright/test');

async function cadastrarEEntrar(page) {
  const email = `e2e-${randomUUID()}@example.test`;
  const senha = 'TaskKube123!';

  await page.goto('/cadastro');
  await page.locator('#name').fill('Usuário E2E');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(senha);
  await page.locator('#confirmPassword').fill(senha);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL('/');

  await page.locator('#email').fill(email);
  await page.locator('#password').fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/tarefas');
  await expect(page.getByRole('heading', { name: 'Minhas tarefas' })).toBeVisible();
}

test('usuário se cadastra, entra e perde acesso às tarefas ao sair', async ({ page }) => {
  await cadastrarEEntrar(page);
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL('/');

  await page.goto('/tarefas');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
});

test('usuário cria e conclui uma tarefa e vê o resultado após recarregar', async ({ page }) => {
  await cadastrarEEntrar(page);
  await page.getByRole('link', { name: '+ Nova tarefa' }).click();

  const titulo = 'Revisar o projeto';
  const prazo = new Date();
  prazo.setUTCDate(prazo.getUTCDate() + 7);
  await page.locator('#titulo').fill(titulo);
  await page.locator('#prazo').fill(prazo.toISOString().slice(0, 10));
  await page.getByRole('button', { name: 'Criar tarefa' }).click();

  await expect(page).toHaveURL('/tarefas');
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
  await expect(page.getByText('Status: Pendente', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Concluir' }).click();
  const concluida = page.getByText('Status: Concluída', { exact: true });
  await expect(concluida).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
  await expect(concluida).toBeVisible();
});
