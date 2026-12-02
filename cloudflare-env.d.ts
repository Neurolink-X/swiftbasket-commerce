declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    COMMERCE_OWNER_EMAIL?: string;
    BUCKET?: R2Bucket;
  }
}
