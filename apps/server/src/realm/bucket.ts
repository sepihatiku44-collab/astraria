/** Lets so many things through at once, and then one more every refillMs. */
export class Bucket {
  private left: number;
  private atMs = 0;

  constructor(
    private readonly size: number,
    private readonly refillMs: number,
  ) {
    this.left = size;
  }

  take(nowMs: number): boolean {
    this.left = Math.min(this.size, this.left + (nowMs - this.atMs) / this.refillMs);
    this.atMs = nowMs;
    if (this.left < 1) return false;
    this.left--;
    return true;
  }
}
