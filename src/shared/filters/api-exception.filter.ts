import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getLogger } from '../../config/logger';
import { AppError } from '../utils/error/app.error';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const req = http.getRequest<Request>();
    let status = 500;
    let message = 'Internal server error';
    let errors: unknown;
    if (error instanceof AppError) {
      status = error.statusCode;
      message = error.message;
    } else if (error instanceof jwt.JsonWebTokenError) {
      status = 401;
      message = error instanceof jwt.TokenExpiredError ? 'Token has expired' : 'Invalid token';
    } else if (error instanceof HttpException) {
      status = error.getStatus();
      message = error.message;
      const body = error.getResponse();
      if (typeof body === 'object' && 'errors' in body) errors = body.errors;
      if (status === 404) message = 'Route not found: ' + req.method + ' ' + req.originalUrl;
    } else {
      getLogger().error({ err: error }, 'Unexpected error');
    }
    res.status(status).json({ success: false, message, ...(errors !== undefined && { errors }) });
  }
}
