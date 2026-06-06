import chatIAService from '../services/chatAIService.js';

class ChatAIController {

    async welcome(req, res) {
        try {

            const message = await chatIAService.welcome();

            return res.status(200).json(message);

        } catch (error) {

            console.error('Erro no welcome:', error);

            return res.status(500).json({
                error: error.message
            });

        }
    }

    async questions(req, res) {
        try {

            const { question } = req.body;

            if (!question) {
                return res.status(400).json({
                    error: 'A pergunta é obrigatória.'
                });
            }

            console.log('Controller iniciado');

            const answer = await chatIAService.questions(question);

            console.log('Enviando resposta para o cliente');

            return res.status(200).json(answer);

        } catch (error) {

            console.error('Erro no controller:', error);

            return res.status(500).json({
                error: error.message
            });

        }
    }
}

export default new ChatAIController();