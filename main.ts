import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// Last-Line Deduper: keep each distinct line once, at its last occurrence,
// in the order of those last occurrences. Byte-exact; lines end at LF only.
//
// One backward pass over the raw bytes. Walking from the end, the first
// time a line is met is its last occurrence, so kept lines are exactly the
// lines not seen yet. A line's hash is accumulated byte by byte during the
// walk (FNV-1a over the line's bytes in reverse order) and looked up in a
// small open-addressing table; a hash match is always confirmed by comparing
// every byte, so hash collisions can only cost time, never correctness.
// Lines of one or two bytes bypass the table through a direct seen-array.
// Kept lines are compacted in place at the end of the buffer: the write
// position never passes the line being copied, and the table stores the
// compacted position (which later copies never overwrite), so no second
// buffer and no per-line allocation are needed. The table starts small for
// cache locality and doubles whenever it passes three quarters full, so it
// can never fill up however many distinct lines the input holds.

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + "/" + name);
const n = buf.length;
const outPath = outDir + "/" + name.slice(0, -3) + ".out";

// A single line is its own answer.
if (buf.indexOf(10) === n - 1) {
  writeFileSync(outPath, buf);
} else {
  const imul = Math.imul;
  let slots = 1024;
  while (slots * 16 < n) slots <<= 1;
  let mask = slots - 1;
  let growAt = (slots * 3) >> 2;
  let inserted = 0;
  // slotStart[i] = compacted start offset + 1 (0 = empty), slotHash[i] = hash.
  let slotStart = new Int32Array(slots);
  let slotHash = new Int32Array(slots);
  // Direct seen-array for 1- and 2-byte lines, indexed by (len, bytes).
  const seenShort = n > 65536 ? new Uint8Array(196608) : null;

  let writeEnd = n; // kept lines accumulate at the end, in place
  let lineEnd = n - 1; // index of the current line's LF
  let h = 0x811c9dc5 | 0;
  for (let i = n - 2; i >= -1; i--) {
    const b = i >= 0 ? buf[i] : 10;
    if (b !== 10) {
      h = imul(h ^ b, 0x01000193);
      continue;
    }
    const s = i + 1;
    const len = lineEnd - s;
    let dup = false;
    if (seenShort !== null && len <= 2) {
      const k = (len << 16) | (buf[s] << 8) | (len === 2 ? buf[s + 1] : 0);
      if (seenShort[k]) dup = true;
      else seenShort[k] = 1;
    } else {
      if (inserted >= growAt) {
        const oldStart = slotStart;
        const oldHash = slotHash;
        const oldSlots = slots;
        slots <<= 1;
        mask = slots - 1;
        growAt = (slots * 3) >> 2;
        slotStart = new Int32Array(slots);
        slotHash = new Int32Array(slots);
        for (let q = 0; q < oldSlots; q++) {
          const st = oldStart[q];
          if (st === 0) continue;
          const oh = oldHash[q];
          let idx = imul(oh, 0x9e3779b1) & mask;
          while (slotStart[idx] !== 0) idx = (idx + 1) & mask;
          slotStart[idx] = st;
          slotHash[idx] = oh;
        }
      }
      let idx = imul(h, 0x9e3779b1) & mask;
      for (;;) {
        const st = slotStart[idx];
        if (st === 0) {
          writeEnd -= len + 1;
          buf.copyWithin(writeEnd, s, lineEnd + 1);
          slotStart[idx] = writeEnd + 1;
          slotHash[idx] = h;
          inserted++;
          break;
        }
        if (slotHash[idx] === h) {
          const o = st - 1;
          if (buf[o + len] === 10) {
            let j = 0;
            while (j < len && buf[o + j] === buf[s + j]) j++;
            if (j === len) {
              dup = true;
              break;
            }
          }
        }
        idx = (idx + 1) & mask;
      }
      lineEnd = i;
      h = 0x811c9dc5 | 0;
      continue;
    }
    if (!dup) {
      writeEnd -= len + 1;
      buf.copyWithin(writeEnd, s, lineEnd + 1);
    }
    lineEnd = i;
    h = 0x811c9dc5 | 0;
  }
  writeFileSync(outPath, buf.subarray(writeEnd));
}
