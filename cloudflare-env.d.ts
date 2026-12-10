declare namespace Cloudflare {
  interface Env {
    TELEGRAM_CONFIG_KEY?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
