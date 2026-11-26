import type { NextFunction, Request, Response } from 'express'
import type { ZodSchema } from 'zod'

export interface ValidateSchema {
  body?: ZodSchema
  query?: ZodSchema
  params?: ZodSchema
}

/** 对 body/query/params 做 zod 校验，失败交错误中间件 */
export function validate(schema: ValidateSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schema.params) req.params = schema.params.parse(req.params) as Record<string, string>
      if (schema.query) req.query = schema.query.parse(req.query) as Record<string, string>
      if (schema.body) req.body = schema.body.parse(req.body)
      next()
    } catch (e) {
      next(e)
    }
  }
}
