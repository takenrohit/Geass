export class AppError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = new.target.name;
    }
}

export class ConflictError extends AppError {
    constructor(message = 'Conflict') {
        super(409, message);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message = 'Authentication required') {
        super(401, message);
    }
}

export class NotFoundError extends AppError {
    constructor(message = 'Not found') {
        super(404, message);
    }
}