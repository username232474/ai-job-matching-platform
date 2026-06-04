import pino from 'pino';

const isDevelopment = process.env.NODE_ENV === 'development';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
  base: {
    env: process.env.NODE_ENV,
    service: 'job-matching-platform',
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

// Convenience methods for common log patterns
export const logApiRequest = (req: Request, userId?: string) => {
  logger.info({
    type: 'api_request',
    method: req.method,
    url: req.url,
    userId,
    userAgent: req.headers.get('user-agent'),
  });
};

export const logApiError = (error: Error, context: Record<string, unknown> = {}) => {
  logger.error({
    type: 'api_error',
    error: error.message,
    stack: error.stack,
    ...context,
  });
};

export const logQueueJob = (jobName: string, data: unknown) => {
  logger.info({
    type: 'queue_job',
    jobName,
    data: typeof data === 'object' ? { ...data } : { data },
  });
};