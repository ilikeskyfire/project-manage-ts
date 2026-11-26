import type { NextFunction, Request, RequestHandler, Response } from 'express'

/** 包装 async 路由，把 Promise 拒绝交给错误中间件 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next)
  }
}
