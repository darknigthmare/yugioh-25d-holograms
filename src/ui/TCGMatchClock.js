// KDE-E policy v2.5, pp. 44 and 50. Completing the Side Deck process in
// under three minutes is required. No automatic Match result follows from
// that reminder, and it never adds time to the Swiss round.
const SIDE_LIMIT_MS = 3 * 60_000;

function formatTime(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Swiss Match clock: siding, background tabs and reloads consume round time.
 * The clock triggers the separate Match policy; it never invents a core WIN. */
export class TCGMatchClock {
  constructor({ snapshot = null, wallNow = Date.now, onSidingChange = null,
    monotonicNow = () => performance.now() } = {}) {
    this.onSidingChange = onSidingChange;
    this.wallNow = wallNow;
    this.monotonicNow = monotonicNow;
    const now = wallNow();
    if (!Number.isFinite(now)) throw new TypeError('Invalid wall clock.');
    this.durationMs = 50 * 60 * 1000;
    if (snapshot !== null && (snapshot.version !== 1 || !Number.isFinite(snapshot.deadlineEpochMs)
      || (snapshot.remainingMs !== undefined && (!Number.isFinite(snapshot.remainingMs)
        || snapshot.remainingMs < 0 || snapshot.remainingMs > this.durationMs)))) {
      throw new TypeError('Invalid saved Swiss Match clock.');
    }
    // Earlier v1 saves have only a wall deadline. New ones also bound the
    // remaining budget across a clock rollback while the page was closed.
    const deadline = snapshot?.deadlineEpochMs ?? now + this.durationMs;
    this.deadlineEpochMs = snapshot?.remainingMs === undefined
      ? deadline : Math.min(deadline, now + snapshot.remainingMs);
    if (this.deadlineEpochMs > now + this.durationMs) throw new RangeError('Saved round exceeds 50 minutes.');
    // Adding fractional performance timestamps to a large epoch may round
    // upward. Keep the original budget as a direct bound as well.
    this.initialRemainingMs = Math.max(0, Math.min(snapshot?.remainingMs ?? this.durationMs, this.deadlineEpochMs - now));
    this.monotonicStart = monotonicNow();
    this.lastMonotonicMeasurement = this.monotonicStart;
    this.previousRemainingMs = this.initialRemainingMs;
    // Express the Side deadline in remaining round time. This shares both
    // clocks' rollback protection and accounts for time spent on the result
    // screen, in a background tab, or reloading a failed Duel launch.
    this.sideEndsAtRemainingMs = snapshot?.sideEndsAtRemainingMs ?? null;
    if (this.sideEndsAtRemainingMs !== null && (!Number.isFinite(this.sideEndsAtRemainingMs)
      || this.sideEndsAtRemainingMs < 0 || this.sideEndsAtRemainingMs > this.durationMs
      || this.sideEndsAtRemainingMs < this.initialRemainingMs - SIDE_LIMIT_MS)) {
      throw new RangeError('Invalid saved Side Deck deadline.');
    }
  }

  remainingMs() {
    const measurement = this.monotonicNow();
    const elapsed = Math.max(0, measurement - this.lastMonotonicMeasurement);
    this.lastMonotonicMeasurement = Math.max(this.lastMonotonicMeasurement, measurement);
    this.previousRemainingMs = Math.max(0, Math.min(this.previousRemainingMs,
      this.previousRemainingMs - elapsed, this.deadlineEpochMs - this.wallNow()));
    return this.previousRemainingMs;
  }

  get expired() { return this.remainingMs() === 0; }

  label() {
    return formatTime(this.remainingMs());
  }

  beginSiding() {
    if (this.sideEndsAtRemainingMs !== null) return;
    this.sideEndsAtRemainingMs = Math.max(0, this.remainingMs() - SIDE_LIMIT_MS);
    this.onSidingChange?.();
  }

  endSiding() {
    if (this.sideEndsAtRemainingMs === null) return;
    this.sideEndsAtRemainingMs = null;
    this.onSidingChange?.();
  }

  sideLabel() {
    return this.sideEndsAtRemainingMs === null ? null
      : formatTime(Math.max(0, this.remainingMs() - this.sideEndsAtRemainingMs));
  }

  serialize() {
    const remainingMs = this.remainingMs();
    // An additional pagehide save may follow a Side edit within a single
    // millisecond. The different precisions of Date.now and performance.now
    // must never move a previously saved deadline forward.
    this.deadlineEpochMs = Math.min(this.deadlineEpochMs, this.wallNow() + remainingMs);
    return { version: 1, deadlineEpochMs: this.deadlineEpochMs, remainingMs,
      ...(this.sideEndsAtRemainingMs === null ? {} : { sideEndsAtRemainingMs: this.sideEndsAtRemainingMs }) };
  }
}
