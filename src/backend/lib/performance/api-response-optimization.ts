import { NextResponse } from 'next/server';

export class ResponseOptimizer {
  /**
   * Add caching headers to response
   */
  static addCacheHeaders(response: NextResponse, maxAge: number = 300): NextResponse {
    response.headers.set('Cache-Control', `public, max-age=${maxAge}, s-maxage=${maxAge}`);
    response.headers.set('CDN-Cache-Control', `public, max-age=${maxAge}`);
    return response;
  }

  /**
   * Add compression headers
   */
  static addCompressionHeaders(response: NextResponse): NextResponse {
    response.headers.set('Content-Encoding', 'gzip');
    response.headers.set('Vary', 'Accept-Encoding');
    return response;
  }

  /**
   * Optimize JSON response size
   */
  static optimizeJSON(data: any): any {
    // Remove null values
    const removeNulls = (obj: any): any => {
      if (obj === null || obj === undefined) return undefined;
      if (Array.isArray(obj)) return obj.map(removeNulls).filter(v => v !== undefined);
      if (typeof obj === 'object') {
        const result: any = {};
        for (const key in obj) {
          const value = removeNulls(obj[key]);
          if (value !== undefined) {
            result[key] = value;
          }
        }
        return result;
      }
      return obj;
    };

    return removeNulls(data);
  }

  /**
   * Add pagination metadata to response
   */
  static addPaginationMetadata(
    response: NextResponse,
    page: number,
    limit: number,
    total: number
  ): NextResponse {
    const totalPages = Math.ceil(total / limit);
    
    response.headers.set('X-Page', page.toString());
    response.headers.set('X-Per-Page', limit.toString());
    response.headers.set('X-Total', total.toString());
    response.headers.set('X-Total-Pages', totalPages.toString());
    
    return response;
  }

  /**
   * Add performance timing headers
   */
  static addTimingHeaders(response: NextResponse, startTime: number): NextResponse {
    const duration = Date.now() - startTime;
    response.headers.set('X-Response-Time', `${duration}ms`);
    response.headers.set('Server-Timing', `app;dur=${duration}`);
    return response;
  }

  /**
   * Stream large responses
   */
  static async streamResponse(
    data: any,
    callback: (chunk: any) => void
  ): Promise<NextResponse> {
    const encoder = new TextEncoder();
    
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const chunks = Array.isArray(data) ? data : [data];
          
          for (const chunk of chunks) {
            const encoded = encoder.encode(JSON.stringify(chunk) + '\n');
            controller.enqueue(encoded);
            callback(chunk);
          }
          
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'application/x-ndjson',
        'Transfer-Encoding': 'chunked',
      },
    });
  }

  /**
   * Add ETag for conditional requests
   */
  static addETag(response: NextResponse, data: any): NextResponse {
    const etag = Buffer.from(JSON.stringify(data)).toString('base64');
    response.headers.set('ETag', `"${etag}"`);
    return response;
  }

  /**
   * Handle conditional requests (304 Not Modified)
   */
  static handleConditionalRequest(
    request: Request,
    etag: string
  ): NextResponse | null {
    const ifNoneMatch = request.headers.get('If-None-Match');
    
    if (ifNoneMatch === etag) {
      return new NextResponse(null, { status: 304 });
    }
    
    return null;
  }
}

/**
 * Wrapper function to optimize API responses
 */
export function optimizeResponse(
  handler: (request: Request) => Promise<NextResponse>,
  options: {
    cache?: boolean;
    cacheMaxAge?: number;
    compress?: boolean;
    timing?: boolean;
  } = {}
) {
  return async (request: Request): Promise<NextResponse> => {
    const startTime = Date.now();
    
    try {
      let response = await handler(request);
      
      // Optimize JSON response
      const data = await response.json();
      const optimizedData = ResponseOptimizer.optimizeJSON(data);
      response = NextResponse.json(optimizedData, { status: response.status });
      
      // Add cache headers
      if (options.cache) {
        response = ResponseOptimizer.addCacheHeaders(response, options.cacheMaxAge);
      }
      
      // Add compression headers
      if (options.compress) {
        response = ResponseOptimizer.addCompressionHeaders(response);
      }
      
      // Add timing headers
      if (options.timing) {
        response = ResponseOptimizer.addTimingHeaders(response, startTime);
      }
      
      return response;
    } catch (error) {
      console.error('Error in optimized response:', error);
      throw error;
    }
  };
}
