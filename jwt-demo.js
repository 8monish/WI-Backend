import jwt from 'jsonwebtoken';
import { configDotenv } from 'dotenv';

configDotenv();

const user = {
    id: 1,
    username: 'testuser',
    email: 'testuser@example.com'
};

async function jwtDemo() {
    const token = jwt.sign(
        {
        id: user.id,
        email : user.email,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: '1h'
        }
    )
}
