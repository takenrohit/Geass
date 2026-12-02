import { Router } from 'express';
import { redirectHandler } from '../controllers/links.controller.js';

export const redirectRouter = Router();

redirectRouter.get('/:code', redirectHandler);