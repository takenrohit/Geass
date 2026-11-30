import { Router } from 'express';
import { createLinkHandler } from '../controllers/links.controller.js';
import { validateBody } from '../middleware/validate.js';
import { createLinkSchema } from '../services/link.schema.js';

export const linksRouter = Router();

linksRouter.post('/', validateBody(createLinkSchema), createLinkHandler);