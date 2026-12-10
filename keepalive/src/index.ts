interface Env {
  BACKEND_URL: string;
}

const TIMEOUT_MS = 25_000;

export default {
  async scheduled(
    controller: ScheduledController,
    env: Env,
    _ctx: ExecutionContext,
  ): Promise<void> {
    const startedAt = Date.now();
    let url = '<missing BACKEND_URL>';

    try {
      if (!env.BACKEND_URL) {
        throw new Error('BACKEND_URL is not configured');
      }
      url = `${env.BACKEND_URL.replace(/\/+$/, '')}/health`;
      const response = await fetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const durationMs = Date.now() - startedAt;
      console.log(
        `[keepalive] cron=${controller.cron} url=${url} status=${response.status} durationMs=${durationMs}`,
      );
    } catch (error) {
      const durationMs = Date.now() - startedAt;
      const message = error instanceof Error ? error.message : String(error);
      console.error(
        `[keepalive] cron=${controller.cron} url=${url} error=${message} durationMs=${durationMs}`,
      );
    }
  },
} satisfies ExportedHandler<Env>;
