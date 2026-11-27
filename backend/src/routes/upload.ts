import { Router } from 'express'
import multer from 'multer'
import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { HttpError } from '../middleware/errorHandler'

const __dirname = dirname(fileURLToPath(import.meta.url))
export const uploadsDir = resolve(__dirname, '../../uploads')
mkdirSync(uploadsDir, { recursive: true })

const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, cb) => {
      cb(null, `${randomBytes(8).toString('hex')}${extname(file.originalname).toLowerCase()}`)
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.has(file.mimetype)) cb(null, true)
    else cb(new HttpError(400, 'VALIDATION_ERROR', '仅支持 png/jpg/webp/gif 图片'))
  },
})

export const uploadRouter = Router()

uploadRouter.post('/', upload.single('file'), (req, res) => {
  if (!req.file) {
    throw new HttpError(400, 'VALIDATION_ERROR', '未上传文件')
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}` })
})
