import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authJwt } from '../../middlewares/authJwt';
import { validateBody } from '../../middlewares/validateSchema';
import { chatbotController } from './chatbot.controller';
import { askChatbotSchema } from './chatbot.schema';

export const chatbotRouter = Router();

const publicChatLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false
});

chatbotRouter.post('/public-ask', publicChatLimiter, validateBody(askChatbotSchema), chatbotController.askPublic);
chatbotRouter.post('/ask', authJwt, validateBody(askChatbotSchema), chatbotController.askInternal);
chatbotRouter.get('/suggestions', authJwt, chatbotController.getSuggestions);
chatbotRouter.get('/history', authJwt, chatbotController.getHistory);
chatbotRouter.get('/badge', authJwt, chatbotController.getBadge);
