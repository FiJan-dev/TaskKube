// Testes de integração da API
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import app from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";

// Roda apenas em um banco de dados de teste (Apaga os dados)
const nomeDoBanco = new URL(process.env.DATABASE_URL ?? "postgresql://localhost").pathname.slice(1);
if (!nomeDoBanco.includes("_test")) {
    throw new Error(`Tests de integração recusados: o banco ${nomeDoBanco} não termina em _test.`);
}

const usuario = { name: "Ana", email: "ana@email.com", password: "123" };

// Cadastra usuário padrão e devolve o ID
async function cadastrarUsuario(): Promise<string> {
    const res = await request(app).post("/api/auth/register").send(usuario);
    return res.body.user.id;
}

beforeEach(async () => {
    await prisma.task.deleteMany();
    await prisma.user.deleteMany();
});

afterAll(async () => {
    await prisma.$disconnect();
});

describe("Autenticação", () => {
    it("cadastra um usuário, guarda a senha com hash e permite o login", async () => {
        const cadastro = await request(app).post("/api/auth/register").send(usuario);

        expect(cadastro.status).toBe(201);
        expect(cadastro.body.user).toMatchObject({ name: "Ana", email: "ana@email.com" });
        expect(cadastro.body.user).not.toHaveProperty("password");

        const noBanco = await prisma.user.findUnique({ where: { email: usuario.email } });
        expect(noBanco?.password).not.toBe(usuario.password);
        expect(noBanco?.password).toMatch(/^\$2[aby]\$/);

        const login = await request(app)
            .post("/api/auth/login")
            .send({ email: usuario.email, password: usuario.password });
        expect(login.status).toBe(200);
        expect(login.body.user.id).toBe(cadastro.body.user.id);

        const senhaErrada = await request(app)
            .post("/api/auth/login")
            .send({ email: usuario.email, password: "errada" });
        expect(senhaErrada.status).toBe(401);
    });

    it("recusa o cadastro de um e-mail que já está em uso", async () => {
        await cadastrarUsuario();

        const res = await request(app).post("/api/auth/register").send(usuario);

        expect(res.status).toBe(409);
        expect(res.body.message).toBe("Email já está em uso.");
        expect(await prisma.user.count()).toBe(1);
    });
});

describe("Tarefas", () => {
    it("executa o ciclo completo: criar, listar, buscar, editar e excluir", async () => {
        const userId = await cadastrarUsuario();

        // Criar com valores padrão
        const criada = await request(app)
            .post("/api/tasks")
            .send({ title: "Estudar Kubernetes", dueDate: "2026-12-31", userId });
        expect(criada.status).toBe(201);
        expect(criada.body).toMatchObject({ title: "Estudar Kubernetes", status: "PENDING", priority: "MEDIUM" });
        const taskId = criada.body.id;

        // Listar as tarefas do usuário
        const lista = await request(app).get("/api/tasks").query({ userId });
        expect(lista.status).toBe(200);
        expect(lista.body).toHaveLength(1);

        // Buscar pelo id
        const busca = await request(app).get(`/api/tasks/${taskId}`);
        expect(busca.status).toBe(200);
        expect(busca.body.title).toBe("Estudar Kubernetes");

        // Editar
        const editada = await request(app).put(`/api/tasks/${taskId}`).send({ status: "COMPLETED" });
        expect(editada.status).toBe(200);
        expect(editada.body).toMatchObject({ status: "COMPLETED", title: "Estudar Kubernetes" });

        // Excluir
        const excluida = await request(app).delete(`/api/tasks/${taskId}`);
        expect(excluida.status).toBe(200);
        expect(await prisma.task.count()).toBe(0);


        expect((await request(app).get(`/api/tasks/${taskId}`)).status).toBe(404);
        expect((await request(app).delete(`/api/tasks/${taskId}`)).status).toBe(404);
    });

    it("recusa requisições inválidas sem gravar nada no banco", async () => {
        const userId = await cadastrarUsuario();

        const semTitulo = await request(app).post("/api/tasks").send({ userId });
        expect(semTitulo.status).toBe(400);
        expect(semTitulo.body.message).toBe("Título e ID do usuário são obrigatórios");

        const prioridadeInvalida = await request(app)
            .post("/api/tasks")
            .send({ title: "Estudar", userId, priority: "URGENTE" });
        expect(prioridadeInvalida.status).toBe(400);
        expect(prioridadeInvalida.body.message).toBe("Prioridade inválida");

        const listaSemUsuario = await request(app).get("/api/tasks");
        expect(listaSemUsuario.status).toBe(400);

        const editarInexistente = await request(app).put("/api/tasks/nao-existe").send({ status: "COMPLETED" });
        expect(editarInexistente.status).toBe(404);

        expect(await prisma.task.count()).toBe(0);
    });
});