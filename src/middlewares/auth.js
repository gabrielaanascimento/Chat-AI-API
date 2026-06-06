import dotenv from 'dotenv';
dotenv.config();

const authMiddleware = (req, res, next) => {
    const apiKey = req.headers['authorization']
    // console.log(apiKey + ' - ' + process.env.API_KEY)

    if (!apiKey || apiKey !== process.env.API_KEY) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
}

export default authMiddleware;