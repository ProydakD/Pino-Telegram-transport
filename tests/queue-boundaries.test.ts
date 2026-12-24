import { expect, it } from 'vitest';
import { TaskQueue } from '../src/rate-limiter';
it('admits only one waiting entry and resumes in FIFO order', async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => {
    release = r;
  });
  const queue = new TaskQueue({ maxSize: 1, overflowStrategy: 'block' });
  const ran: number[] = [];
  const ready: number[] = [];
  const tasks = [1, 2, 3, 4].map((n) => {
    const h = queue.push(async () => {
      ran.push(n);
      await gate;
    });
    void h.ready.then(() => ready.push(n));
    return h.done;
  });
  await new Promise<void>((r) => setImmediate(r));
  expect(ready).toEqual([1, 2]);
  release();
  await Promise.all(tasks);
  expect(ran).toEqual([1, 2, 3, 4]);
  expect(ready).toEqual(ran);
});
