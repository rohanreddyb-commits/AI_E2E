import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import { z } from 'zod';

// Rate limiting configuration
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 1000 : 10000,
  skip: (req) => process.env.NODE_ENV !== 'production', // Disable rate limiting in local development / testing
  message: {
    error: 'Too many requests, please try again later.',
    retryAfter: 900 // seconds
  },
  standardHeaders: true,
  legacyHeaders: false
});

export const healLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: process.env.NODE_ENV === 'production' ? 100 : 1000,
  skip: (req) => process.env.NODE_ENV !== 'production',
  message: {
    error: 'Healing request limit exceeded. Please try again later.'
  }
});

// Input validation schemas
export const RunSchema = z.object({
  projectId: z.string().min(1).optional(),
  testCaseIds: z.array(z.string().min(1)).optional(),
  options: z.object({
    timeout: z.number().min(1000).max(300000).optional(),
    retries: z.number().min(0).max(5).optional()
  }).optional()
});

export const HealRequestSchema = z.object({
  stepId: z.string().optional(),
  testCaseId: z.string().optional(),
  stepIndex: z.number().optional(),
  failedSelector: z.string().min(1),
  actionType: z.enum(['click', 'type', 'hover', 'select']),
  stepDescription: z.string().optional(),
  stepValue: z.string().optional(),
  elements: z.array(z.any()).max(500).optional(),
  url: z.string().url().optional(),
  executionHistory: z.array(z.any()).max(100).optional()
});

// Validation middleware
export function validateRequest(schema: z.ZodSchema) {
  return (req: any, res: any, next: any) => {
    try {
      const validated = schema.parse(req.body);
      req.body = validated;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Invalid request',
          details: ((error as any).errors || error.issues || []).map((e: any) => ({
            field: e.path ? e.path.join('.') : 'unknown',
            message: e.message
          }))
        });
      }
      next(error);
    }
  };
}

// Export combined middleware
export const securityMiddleware = {
  helmet,
  cors: () => cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    optionsSuccessStatus: 200
  }),
  apiLimiter,
  healLimiter,
  validateRequest
};
