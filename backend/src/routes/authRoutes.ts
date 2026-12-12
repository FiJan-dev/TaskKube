import { Router } from "express";
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { toPublicUser, validateLogin, validateRegister } from "../lib/validators.js";
//@ts-ignore
import bcrypt from "bcryptjs";

const router = Router();

// POST /api/auth/register
router.post("/register", async (req: Request, res: Response) => {
    try {
        const body = req.body ?? {};

        const validationError = validateRegister(body);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const { name, email, password } = body as { name: string; email: string; password: string };

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ message: "Email já está em uso." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                name: name.trim(),
                email,
                password: hashedPassword,
            },
        });

        // Nunca devolve o hash da senha
        return res.status(201).json({ message: "Usuário registrado com sucesso.", user: toPublicUser(user) });
    } catch (error) {
        console.error("ERRO:", error);
        return res.status(500).json({ message: "Erro interno no servidor." });
    }
});

// POST /api/auth/login
router.post("/login", async (req: Request, res: Response) => {
    try {
        const body = req.body ?? {};

        const validationError = validateLogin(body);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const { email, password } = body as { email: string; password: string };

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(401).json({ message: "Email ou senha inválidos." });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Email ou senha inválidos." });
        }

        return res.status(200).json({ message: "Login realizado com sucesso.", user: toPublicUser(user) });
    } catch (error) {
        console.error("ERRO:", error);
        return res.status(500).json({ message: "Erro interno no servidor." });
    }
});

export default router;