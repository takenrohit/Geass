import { Router } from 'express';
import { signupHandler } from '../controllers/auth.controller.js';
import { validateBody } from '../middleware/validate.js';
import { signupSchema } from '../services/auth.schema.js';

export const authRouter = Router();
authRouter.post('/signup', validateBody(signupSchema), signupHandler);