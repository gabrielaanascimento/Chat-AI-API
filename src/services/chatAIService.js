import ChatAIRepository from '../repositories/chatAIRepository.js';
class ChatAIService {
    async welcome() {
        return await ChatAIRepository.welcome();
    }

    async questions(question) {
        return await ChatAIRepository.questions(question);
    }
}

export default new ChatAIService;