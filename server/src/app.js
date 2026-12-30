import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import authRoutes from './routes/authRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import userRoutes from './routes/userRoutes.js'
import tournamentRoutes from './routes/tournamentRoutes.js'
import leaderboardRoutes from './routes/leaderboardRoutes.js'

const app = express()

app.disable('x-powered-by')
app.set('trust proxy', env.TRUST_PROXY)
app.use(helmet())
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: (request) => request.path === '/api/v1/health' || request.path === '/api/v1/ready',
  }),
)
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
)
app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: false, limit: '10kb' }))
app.use(cookieParser())

app.use('/api/v1', healthRoutes)
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/admin', adminRoutes)
app.use('/api/v1/users', userRoutes)
app.use('/api/v1/tournaments', tournamentRoutes)
app.use('/api/v1/leaderboards', leaderboardRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
