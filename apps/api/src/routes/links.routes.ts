import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { createLinkSchema } from '../services/link.schema.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { createLinkHandler, listMyLinksHandler, deleteMyLinkHandler } from '../controllers/links.controller.js';


export const linksRouter = Router();
linksRouter.post('/', optionalAuth, validateBody(createLinkSchema), createLinkHandler);
linksRouter.get('/', requireAuth, listMyLinksHandler);
linksRouter.delete('/:id', requireAuth, deleteMyLinkHandler);