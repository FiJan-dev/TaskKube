// Funções de validação e montagem de dados da API

export const TASK_STATUSES = ["PENDING", "COMPLETED"] as const;
export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

type Body = Record<string, unknown>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}

export function isValidEmail(email: unknown): boolean {
    return typeof email === "string" && EMAIL_REGEX.test(email);
}

export function isValidStatus(value: unknown): value is TaskStatus {
    return typeof value === "string" && (TASK_STATUSES as readonly string[]).includes(value);
}

export function isValidPriority(value: unknown): value is TaskPriority {
    return typeof value === "string" && (TASK_PRIORITIES as readonly string[]).includes(value);
}

export function isValidDate(value: unknown): boolean {
    return typeof value === "string" && !Number.isNaN(new Date(value).getTime());
}

// Usuários

export function validateRegister(body: Body): string | null {
    const { name, email, password } = body;

    if (!isNonEmptyString(name) || !isNonEmptyString(email) || !isNonEmptyString(password)) {
        return "Todos os campos são obrigatórios.";
    }
    if (!isValidEmail(email)) {
        return "Email inválido.";
    }
    return null;
}

export function validateLogin(body: Body): string | null {
    const { email, password } = body;

    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
        return "Email e senha obrigatórios.";
    }
    return null;
}

export function toPublicUser(user: { id: string; name: string; email: string }) {
    return { id: user.id, name: user.name, email: user.email };
}

// Tarefas

function validateTaskFields(body: Body): string | null {
    if (body.status !== undefined && !isValidStatus(body.status)) {
        return "Status inválido.";
    }
    if (body.priority !== undefined && !isValidPriority(body.priority)) {
        return "Prioridade inválida.";
    }
    if (body.dueDate !== undefined && !isValidDate(body.dueDate)) {
        return "Prazo inválido.";
    }
    return null;
}

export function validateTaskCreate(body: Body): string | null {
    if (!isNonEmptyString(body.title) || !isNonEmptyString(body.userId)) {
        return "Título e ID do usuário são obrigatórios.";
    }
    return validateTaskFields(body);
}

export function validateTaskUpdate(body: Body): string | null {
    if (body.title !== undefined && !isNonEmptyString(body.title)) {
        return "Título inválido.";
    }
    return validateTaskFields(body);
}

// Monta os dados de criação de tarefa
export function buildTaskCreateData(body: Body, now: Date = new Date()) {
    return {
        title: String(body.title).trim(),
        description: typeof body.description === "string" ? body.description : "",
        status: isValidStatus(body.status) ? body.status : "PENDING",
        priority: isValidPriority(body.priority) ? body.priority : "MEDIUM",
        dueDate: isValidDate(body.dueDate) ? new Date(body.dueDate as string) : now,
        userId: String(body.userId),
    };
}

// Monta os dados de edição de tarefa
export function buildTaskUpdateData(body: Body) {
    const data: {
        title?: string;
        description?: string;
        status?: TaskStatus;
        priority?: TaskPriority;
        dueDate?: Date;
    } = {};

    if (isNonEmptyString(body.title)) data.title = body.title.trim();
    if (typeof body.description === "string") data.description = body.description;
    if (isValidStatus(body.status)) data.status = body.status;
    if (isValidPriority(body.priority)) data.priority = body.priority;
    if (isValidDate(body.dueDate)) data.dueDate = new Date(body.dueDate as string);

    return data;
}

// Prisma erros
// P2025: o registro a ser alterado/excluído não existe.
export function isNotFoundError(error: unknown): boolean {
    return (typeof error === "object" && error !== null && "code" in error && (error as { code: unknown }).code === "P2025");
}