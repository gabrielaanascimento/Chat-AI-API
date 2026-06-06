import router from 'express';
import ChatAIController from '../controllers/chatAIController.js';

const routes = router()

routes.get('/', ChatAIController.welcome);

routes.post('/questions', ChatAIController.questions);

export default routes;