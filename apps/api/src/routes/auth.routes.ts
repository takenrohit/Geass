import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { loginHandler, logoutHandler, meHandler, signupHandler } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { loginSchema, signupSchema } from '../services/auth.schema.js';

export const authRouter = Router();
authRouter.post('/signup', validateBody(signupSchema), signupHandler);
authRouter.post('/signup', validateBody(signupSchema), signupHandler);
authRouter.post('/login', validateBody(loginSchema), loginHandler);
authRouter.post('/logout', logoutHandler);
authRouter.get('/me', requireAuth, meHandler);