export class RetryManager {
  private config: {
    maxRetries: number;
    backoff: 'fixed' | 'linear' | 'exponential';
    initialDelay: number;
    maxDelay: number;
  };
  
  constructor(config: Partial<RetryManager['config']> = {}) {
    this.config = {
      maxRetries: 3,
      backoff: 'exponential',
      initialDelay: 1000,
      maxDelay: 30000,
      ...config
    };
  }
  
  async executeWithRetry<T>(
    fn: () => Promise<T>,
    options: {
      shouldRetry?: (error: Error) => boolean;
      onRetry?: (attempt: number, error: Error) => void;
    } = {}
  ): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= this.config.maxRetries + 1; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        
        // Check if we should retry
        if (attempt <= this.config.maxRetries) {
          const shouldRetry = options.shouldRetry || (() => true);
          if (!shouldRetry(lastError)) {
            throw lastError;
          }
          
          // Calculate delay
          const delay = this.calculateDelay(attempt);
          console.log(`[RetryManager] Attempt ${attempt} failed, retrying in ${delay}ms`);
          
          if (options.onRetry) {
            options.onRetry(attempt, lastError);
          }
          
          await this.sleep(delay);
        } else {
          throw lastError;
        }
      }
    }
    
    throw lastError!;
  }
  
  private calculateDelay(attempt: number): number {
    let delay: number;
    
    switch (this.config.backoff) {
      case 'fixed':
        delay = this.config.initialDelay;
        break;
      case 'linear':
        delay = this.config.initialDelay * attempt;
        break;
      case 'exponential':
        delay = this.config.initialDelay * Math.pow(2, attempt - 1);
        break;
      default:
        delay = this.config.initialDelay;
    }
    
    return Math.min(delay, this.config.maxDelay);
  }
  
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
