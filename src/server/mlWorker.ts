import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import readline from 'readline';

export interface MLClassifierResult {
  success: boolean;
  classLabel: string | null;
  detectedBlueprint: string;
  matchedLayout: string | null;
  confidenceScore: number;
  confidencePercent: number;
  isConfident: boolean;
  reason: string | null;
  topPredictions: Array<{ classLabel: string; confidenceScore: number }>;
  allProbabilities: Record<string, number>;
  error?: string;
  loadAndInferenceMs?: number;
  isWarm?: boolean;
}

interface PendingJob {
  requestId: string;
  payload: any;
  resolve: (res: MLClassifierResult) => void;
  reject: (err: any) => void;
  timeoutTimer: NodeJS.Timeout;
  startTime: number;
}

class MLInferenceWorker {
  private child: ChildProcess | null = null;
  private isReady = false;
  private isStarting = false;
  private jobQueue: PendingJob[] = [];
  private currentJob: PendingJob | null = null;
  private pendingInitResolvers: Array<() => void> = [];
  private requestCounter = 0;
  private inFlightDedupe = new Map<string, Promise<MLClassifierResult>>();

  constructor() {
    // Lazy or eager startup when model exists
    const modelPath = path.join(process.cwd(), 'models', 'blueprint_classifier.pth');
    if (fs.existsSync(modelPath) && process.env.ENABLE_LAYOUT_CLASSIFIER !== 'false') {
      this.ensureStarted().catch(err => {
        console.warn('[MLWorker] Initial start warning:', err?.message || err);
      });
    }
  }

  public async ensureStarted(): Promise<void> {
    if (this.isReady && this.child && !this.child.killed) {
      return;
    }
    if (this.isStarting) {
      return new Promise<void>(resolve => {
        this.pendingInitResolvers.push(resolve);
      });
    }

    this.isStarting = true;
    const pythonCmd = process.platform === 'win32' ? 'py' : 'python3';
    const scriptPath = path.join(process.cwd(), 'scripts', 'classify_blueprint.py');

    console.log(`[MLWorker] Starting persistent inference worker (${pythonCmd} ${scriptPath} --worker)...`);

    try {
      this.child = spawn(pythonCmd, [scriptPath, '--worker'], {
        cwd: process.cwd(),
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      const rl = readline.createInterface({
        input: this.child.stdout!,
        terminal: false,
      });

      rl.on('line', (line: string) => {
        this.handleStdoutLine(line);
      });

      this.child.stderr?.on('data', (data: Buffer) => {
        const text = data.toString().trim();
        if (text && !text.includes('FutureWarning') && !text.includes('UserWarning')) {
          console.warn(`[MLWorker STDERR] ${text}`);
        }
      });

      this.child.on('error', (err: Error) => {
        console.error('[MLWorker ERROR] Process error:', err);
        this.cleanup(err);
      });

      this.child.on('exit', (code: number | null, signal: string | null) => {
        console.warn(`[MLWorker EXIT] Worker process exited with code=${code}, signal=${signal}`);
        this.cleanup(new Error(`ML Worker exited unexpectedly (code ${code})`));
      });

      // Wait for {"status": "ready"}
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error('[MLWorker Timeout] Worker failed to report ready within 30s.'));
        }, 30000);

        this.pendingInitResolvers.push(() => {
          clearTimeout(timer);
          resolve();
        });
      });
    } catch (err) {
      this.isStarting = false;
      this.isReady = false;
      throw err;
    }
  }

  private handleStdoutLine(line: string) {
    const trimmed = line.trim();
    if (!trimmed) return;

    try {
      const data = JSON.parse(trimmed);

      if (data.status === 'ready') {
        console.log('[MLWorker READY] Persistent ML Model loaded into memory and ready for zero-latency inference.');
        this.isReady = true;
        this.isStarting = false;
        const resolvers = [...this.pendingInitResolvers];
        this.pendingInitResolvers = [];
        resolvers.forEach(r => r());
        this.processNextJob();
        return;
      }

      if (this.currentJob) {
        const job = this.currentJob;
        clearTimeout(job.timeoutTimer);
        const elapsed = performance.now() - job.startTime;
        data.loadAndInferenceMs = elapsed;
        data.isWarm = true;
        this.currentJob = null;
        job.resolve(data as MLClassifierResult);
        this.processNextJob();
      }
    } catch (e: any) {
      console.error('[MLWorker] Failed to parse output line:', trimmed, e);
    }
  }

  private processNextJob() {
    if (this.currentJob || this.jobQueue.length === 0) return;
    if (!this.isReady || !this.child || this.child.killed) {
      this.ensureStarted().then(() => this.processNextJob()).catch(() => {});
      return;
    }

    const job = this.jobQueue.shift()!;
    this.currentJob = job;
    job.startTime = performance.now();

    try {
      const line = JSON.stringify({ requestId: job.requestId, ...job.payload }) + '\n';
      this.child.stdin!.write(line);
    } catch (err: any) {
      console.error('[MLWorker] Stdin write error:', err);
      clearTimeout(job.timeoutTimer);
      this.currentJob = null;
      job.reject(err);
      this.processNextJob();
    }
  }

  private cleanup(err?: Error) {
    this.isReady = false;
    this.isStarting = false;
    if (this.currentJob) {
      clearTimeout(this.currentJob.timeoutTimer);
      this.currentJob.reject(err || new Error('Worker terminated'));
      this.currentJob = null;
    }
    while (this.jobQueue.length > 0) {
      const job = this.jobQueue.shift()!;
      clearTimeout(job.timeoutTimer);
      job.reject(err || new Error('Worker terminated'));
    }
    if (this.child && !this.child.killed) {
      try { this.child.kill(); } catch (_) {}
    }
    this.child = null;
  }

  /**
   * Predict blueprint layout using the persistent warm worker.
   * Features in-flight promise deduplication for identical requests.
   */
  public async predict(
    options: { imageBase64?: string; imagePath?: string; threshold?: number; margin?: number },
    dedupeKey?: string
  ): Promise<MLClassifierResult> {
    // In-flight coalescing: If an identical blueprint is currently being classified, reuse its promise
    if (dedupeKey && this.inFlightDedupe.has(dedupeKey)) {
      console.log(`[MLWorker Dedupe] Coalescing duplicate concurrent request for: ${dedupeKey.substring(0, 16)}...`);
      return this.inFlightDedupe.get(dedupeKey)!;
    }

    const promise = (async () => {
      await this.ensureStarted();

      const requestId = `req_${++this.requestCounter}_${Date.now()}`;

      return new Promise<MLClassifierResult>((resolve, reject) => {
        const timeoutTimer = setTimeout(() => {
          console.warn(`[MLWorker Timeout] Job ${requestId} timed out after 15s. Recycling worker.`);
          this.cleanup(new Error('Inference timed out after 15s'));
          reject(new Error('ML classification timed out.'));
        }, 15000);

        const job: PendingJob = {
          requestId,
          payload: {
            imageBase64: options.imageBase64,
            imagePath: options.imagePath,
            threshold: options.threshold ?? 0.68,
            margin: options.margin ?? 0.10,
          },
          resolve,
          reject,
          timeoutTimer,
          startTime: 0,
        };

        this.jobQueue.push(job);
        this.processNextJob();
      });
    })();

    if (dedupeKey) {
      this.inFlightDedupe.set(dedupeKey, promise);
      promise.finally(() => {
        this.inFlightDedupe.delete(dedupeKey);
      });
    }

    return promise;
  }
}

export const mlWorker = new MLInferenceWorker();
