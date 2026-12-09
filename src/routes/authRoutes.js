import { Router } from 'express';
import { validar } from '../middlewares/validar.js';
import { registroSchema, loginSchema } from '../schemas/authSchema.js';
import { registro, login } from '../controllers/authController.js';

const rotas = Router();
rotas.post('/registro', validar(registroSchema), registro);
rotas.post('/login', validar(loginSchema), login);

export default rotas;
