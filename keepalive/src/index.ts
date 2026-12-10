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
    const url = `${env.BACKEND_URL.replace(/\/+$/, '')}/health`;
    const startedAt = Date.now();

    try {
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
