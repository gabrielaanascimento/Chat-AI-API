import express from 'express';
import cors from 'cors'
import routes from './routes/chatAIRoutes.js';
import authMiddleware from './middlewares/auth.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(authMiddleware);
app.use('/chat', routes);

const PORT = process.env.PORT || 3000;

//app.listen(PORT, () => {
//  console.log(`http://localhost:${PORT}`);
// });

export default app;