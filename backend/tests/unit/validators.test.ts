// Testes unitários para a validação da API
import { describe, expect, it } from "vitest";
import { buildTaskCreateData, buildTaskUpdateData, isNotFoundError, toPublicUser, validateLogin, validateRegister, validateTaskCreate, validateTaskUpdate } from "../../src/lib/validators.js";

describe("validateRegister", () => {
    it("aceita um cadastro válido", () => {
        expect(validateRegister({ name: "Ana", email: "ana@email.com", password: "123" })).toBeNull();    
    });

    it("recusa campos ausentes ou só com espaços", () => {
        const erro = "Todos os campos são obrigatórios";
        expect(validateRegister({})).toBe(erro);
        expect(validateRegister({ name: "   ", email: "ana@email.com", password: "123" })).toBe(erro);
        expect(validateRegister({ name: "Ana", email: "ana@email.com"})).toBe(erro);
    });

    it("recusa email inválido", () => {
        expect(validateRegister({ name: "Ana", email: "semarroba", password: "123" })).toBe("Email inválido");
        expect(validateRegister({ name: "Ana", email: "ana@semdominio", password: "123" })).toBe("Email inválido");
    });
});

describe("validateLogin", () => {
    it("exige email e senha", () => {
        expect(validateLogin({ email: "ana@email.com", password: "123" })).toBeNull();
        expect(validateLogin({ email: "ana@email.com" })).toBe("Email e senha obrigatórios");
        expect(validateLogin({ password: "123" })).toBe("Email e senha obrigatórios");
    });
});

describe("validateTaskCreate", () => {
    it("exige título e ID do usuário", () => {
        const erro = "Título e ID do usuário são obrigatórios";
        expect(validateTaskCreate({ title: "Estudar", userId: "u1" })).toBeNull();
        expect(validateTaskCreate({ userId: "u1" })).toBe(erro);
        expect(validateTaskCreate({ title: "Estudar" })).toBe(erro);
    });

    it("recusa status, prioridade ou prazo inválidos", () => {
        const base = { title: "Estudar", userId: "u1" };
        expect(validateTaskCreate({ ...base, status: "TODO" })).toBe("Status inválido");
        expect(validateTaskCreate({ ...base, priority: "URGENTE" })).toBe("Prioridade inválida");
        expect(validateTaskCreate({ ...base, dueDate: "nao-e-data" })).toBe("Prazo inválido");
    });
});

describe("validateTaskUpdate", () => {
    it("aceita edição parcial, mas recusa título vazio", () => {
        expect(validateTaskUpdate({ status: "COMPLETED" })).toBeNull();
        expect(validateTaskUpdate({ title: "   " })).toBe("Título inválido");
    });
});

describe("buildTaskCreateData", () => {
    it("aplica os valores padrão e remove espaços do título", () => {
        const agora = new Date("2026-12-10T12:00:00.000Z");

        expect(buildTaskCreateData({ title: "  Estudar  ", userId: "u1" }, agora)).toEqual({
            title: "Estudar",
            description: "",
            status: "PENDING",
            priority: "MEDIUM",
            dueDate: agora,
            userId: "u1",
        });
    });
});

describe("buildTaskUpdateData", () => {
    it("inclui só os campos enviados e válidos", () => {
        const data = buildTaskUpdateData({
            status: "COMPLETED",
            priority: "INVALIDA",
            dueDate: "2026-12-31",
        });

        expect(data).toEqual({
            status: "COMPLETED",
            dueDate: new Date("2026-12-31"),
        });
        expect(data).not.toHaveProperty("title");
        expect(data).not.toHaveProperty("priority");
    });
});

describe("toPublicUser e isNotFoundError", () => {
    it("toPublicUser nunca expõe a senha", () => {
        const usuarioDoBanco = { id: "u1", name: "Ana", email: "ana@email.com", password: "$2b$10$hash" };

        const publico = toPublicUser(usuarioDoBanco);

        expect(publico).toEqual({ id: "u1", name: "Ana", email: "ana@email.com" });
        expect(publico).not.toHaveProperty("password");
    });

    it("isNotFoundError reconhece apenas o código P2025 do Prisma", () => {
        expect(isNotFoundError({ code: "P2025" })).toBe(true);
        expect(isNotFoundError({ code: "P2002" })).toBe(false);
        expect(isNotFoundError(new Error("falha"))).toBe(false);
        expect(isNotFoundError(null)).toBe(false);
    });
});