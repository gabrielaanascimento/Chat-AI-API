import connection from '../config/database.js';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

class ChatAIRepository {

    async welcome() {
        return {
            message: 'API funcionando corretamente.'
        };
    }

    async questions(text) {
        try {

            console.log(`Gerando resposta para: ${text}`);

            // Busca histórico recente
            const historyResult = await connection.query(`
                SELECT role, content
                FROM messages
                ORDER BY created_at DESC
                LIMIT 10
            `);

            const history = historyResult.rows
                .reverse()
                .map(message => {

                    let content;

                    try {
                        content = JSON.parse(message.content);
                    } catch {
                        content = {
                            text: message.content
                        };
                    }

                    return {
                        role: message.role,
                        parts: [
                            {
                                text: this.extractText(content)
                            }
                        ]
                    };
                });

            // Salva mensagem do usuário
            console.log('Salvando mensagem do usuário...');

            await connection.query(
                `
                INSERT INTO messages(role, content)
                VALUES($1, $2)
                `,
                [
                    'user',
                    JSON.stringify({
                        text
                    })
                ]
            );

            console.log('Mensagem do usuário salva.');

            console.log('Enviando solicitação para a IA...');

            const response = await genAI.models.generateContent({
                model: 'gemma-4-31b-it',
                contents: [
                    ...history,
                    {
                        role: 'user',
                        parts: [{ text }]
                    }
                ],
                config: {
                    systemInstruction: `
Você é um assistente pessoal do Gabriel.

Responda sempre em português.

Retorne APENAS JSON válido neste formato:

{
    "title": "string",
    "summary": "string",
    "content": [
        {
            "type": "text",
            "heading": "string",
            "value": "string"
        },
        {
            "type": "code",
            "heading": "string",
            "language": "javascript",
            "value": "string"
        },
        {
            "type": "table",
            "heading": "string",
            "headers": ["string"],
            "rows": [["string"]]
        },
        {
            "type": "list",
            "heading": "string",
            "items": ["string"]
        }
    ]
}

Use:
- "text" para explicações gerais e conceitos.
- "code" para exemplos de código.
- "table" para comparações e dados estruturados.
- "list" para enumerações e passos.

Não utilize markdown.
Não utilize \`\`\`.
Não adicione comentários fora do JSON.
Retorne apenas JSON puro e válido.
`
                }
            });

            console.log('Resposta recebida da IA.');

            console.log('Tipo:', typeof response.text);

            console.log(
                'Tamanho da resposta:',
                response.text.length
            );

            let aiResponse;

            try {

                aiResponse = JSON.parse(response.text);

                console.log('JSON convertido com sucesso.');

            } catch (error) {

                console.error('Erro ao converter JSON:', error);

                aiResponse = {
                    title: 'Resposta',
                    summary: '',
                    content: [
                        {
                            type: 'text',
                            heading: 'Resposta',
                            value: response.text
                        }
                    ]
                };
            }

            console.dir(aiResponse, { depth: null });

            console.log(
                'Tamanho do JSON:',
                JSON.stringify(aiResponse).length
            );

            console.log('Salvando resposta da IA...');

            const result = await connection.query(
                `
                INSERT INTO messages(role, content)
                VALUES($1, $2)
                RETURNING *
                `,
                [
                    'model',
                    JSON.stringify(aiResponse)
                ]
            );

            console.log('Resposta salva.');

            const savedMessage = result.rows[0];

            console.log('Retornando resposta.');

            return {
                messageId: savedMessage.id,
                role: savedMessage.role,
                ...aiResponse,
                createdAt: savedMessage.created_at
            };

        } catch (error) {

            console.error('Erro no processamento:', error);

            throw error;
        }
    }

    async registerDBHistory() {

        const result = await connection.query(`
            SELECT *
            FROM messages
            ORDER BY created_at DESC
        `);

        return result.rows.map(message => {

            let content;

            try {
                content = JSON.parse(message.content);
            } catch {
                content = {
                    text: message.content
                };
            }

            return {
                messageId: message.id,
                role: message.role,
                content,
                createdAt: message.created_at
            };
        });
    }

    extractText(content) {

        if (content.text) {
            return content.text;
        }

        if (!content.content) {
            return '';
        }

        return content.content
            .map(item => {

                switch (item.type) {

                    case 'text':
                        return item.value;

                    case 'code':
                        return item.value;

                    case 'list':
                        return item.items.join('\n');

                    case 'table':
                        return [
                            item.headers.join(' | '),
                            ...item.rows.map(row => row.join(' | '))
                        ].join('\n');

                    default:
                        return '';
                }
            })
            .join('\n\n');
    }

    async test() {

        const models = await genAI.models.list();

        const modelNames = [];

        for await (const model of models) {
            modelNames.push(model.name);
        }

        return modelNames;
    }
}

export default new ChatAIRepository();