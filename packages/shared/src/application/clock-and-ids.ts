/** What time it is. Domain and application code never read the machine's clock (CODING_STANDARDS.md). */
export type Clock = {
  now(): Date;
};

/** New ids (UUIDv7). Domain and application code never make one themselves (CODING_STANDARDS.md). */
export type Ids = {
  next(): string;
};
