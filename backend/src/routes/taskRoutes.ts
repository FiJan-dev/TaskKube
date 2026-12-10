import { Router } from "express";
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import {
    buildTaskCreateData,
    buildTaskUpdateData,
    isNotFoundError,
    validateTaskCreate,
    validateTaskUpdate,
} from "../lib/validators.js";

const router = Router();

// GET /api/tasks?userId=...  -> lista as tarefas do usuário
router.get("/", async (req: Request, res: Response) => {
    try {
        const { userId } = req.query;

        if (!userId || typeof userId !== "string") {
            return res.status(400).json({ message: "ID do usuário inválido." });
        }

        const tasks = await prisma.task.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
        });
        return res.status(200).json(tasks);
    } catch (error) {
        console.error("ERRO:", error);
        return res.status(500).json({ message: "Erro interno no servidor." });
    }
});

// GET /api/tasks/:id  -> busca uma tarefa
router.get("/:id", async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);

        const task = await prisma.task.findUnique({ where: { id } });
        if (!task) {
            return res.status(404).json({ message: "Tarefa não encontrada." });
        }

        return res.status(200).json(task);
    } catch (error) {
        console.error("ERRO:", error);
        return res.status(500).json({ message: "Erro interno no servidor." });
    }
});

// POST /api/tasks  -> cria uma tarefa
router.post("/", async (req: Request, res: Response) => {
    try {
        const body = req.body ?? {};

        const validationError = validateTaskCreate(body);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const task = await prisma.task.create({ data: buildTaskCreateData(body) });
        return res.status(201).json(task);
    } catch (error) {
        console.error("ERRO:", error);
        return res.status(500).json({ message: "Erro interno no servidor." });
    }
});

// PUT /api/tasks/:id  -> edita só os campos enviados
router.put("/:id", async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        const body = req.body ?? {};

        const validationError = validateTaskUpdate(body);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const updatedTask = await prisma.task.update({
            where: { id },
            data: buildTaskUpdateData(body),
        });
        return res.status(200).json(updatedTask);
    } catch (error) {
        if (isNotFoundError(error)) {
            return res.status(404).json({ message: "Tarefa não encontrada." });
        }
        console.error("ERRO:", error);
        return res.status(500).json({ message: "Erro interno no servidor." });
    }
});

// DELETE /api/tasks/:id
router.delete("/:id", async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);

        await prisma.task.delete({ where: { id } });
        return res.status(200).json({ message: "Tarefa deletada com sucesso." });
    } catch (error) {
        if (isNotFoundError(error)) {
            return res.status(404).json({ message: "Tarefa não encontrada." });
        }
        console.error("ERRO:", error);
        return res.status(500).json({ message: "Erro interno no servidor." });
    }
});

export default router;