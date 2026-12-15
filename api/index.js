import 'dotenv/config'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import errorHandler from './middleware/errorHandler.js'
import testRouter from './routes/testRouter.js'
import tmdbRouter from './routes/tmdbRouter.js'
import authRouter from './routes/authRouter.js'
import reviewRouter from './routes/reviewRouter.js'
import groupRouter from './routes/groupRouter.js'
import userRouter from './routes/userRouter.js'
import listRouter from './routes/listRouter.js'
import groupInviteRouter from './routes/groupInviteRouter.js'
import cookieParser from 'cookie-parser'
import { checkOrigin } from './middleware/checkOrigin.js'

const port = process.env.PORT || 3000

const app = express()

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: false }))
app.use(cookieParser())
app.use('/api', checkOrigin)

app.use('/api/test', testRouter)
app.use('/api/tmdb', tmdbRouter)
app.use('/api/auth', authRouter)
app.use('/api/movies', reviewRouter)
app.use('/api/groups', groupRouter)
app.use('/api/users',userRouter)
app.use('/api/lists', listRouter)
app.use('/api/group-invites', groupInviteRouter)

// Health check endpoint for database connectivity
app.get('/api/health', async (req, res) => {
  try {
    const { pool } = await import('./models/db.js')
    await pool.query('SELECT 1')
    res.status(200).json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: error.message,
      timestamp: new Date().toISOString()
    })
  }
})

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distPath = path.join(__dirname, '../dist')

app.use(express.static(distPath))

app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'))
})

app.use((req, res, next) => {
  const error = new Error('Not found')
  error.status = 404
  next(error)
})

app.use(errorHandler)

app.listen(port, () => {  
  console.log(`Server is running on http://localhost:${port}`)
  console.log('Backend hot reload is working!')
})
