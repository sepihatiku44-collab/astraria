// A picture in memory, PNG files, and packing many pictures into one atlas. No packages needed.
import { deflateSync, inflateSync } from 'node:zlib';

export class Picture {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
    /** Which colour that players may change each pixel is. 0 = none. See materials.mjs. */
    this.marks = new Uint8Array(width * height);
  }

  alpha(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0;
    return this.data[(y * this.width + x) * 4 + 3];
  }

  set(x, y, [r, g, b], a = 255, mark = 0) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.marks[y * this.width + x] = mark;
    this.data.set([r, g, b, a], (y * this.width + x) * 4);
  }

  /** The smallest box around everything visible, or null for an empty picture. */
  bounds() {
    let [left, top, right, bottom] = [this.width, this.height, -1, -1];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (!this.data[(y * this.width + x) * 4 + 3]) continue;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    return right < 0 ? null : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
  }

  copy(from, box, toX, toY) {
    for (let y = 0; y < box.h; y++) {
      const start = (box.y + y) * from.width + box.x;
      const to = (toY + y) * this.width + toX;
      this.data.set(from.data.subarray(start * 4, (start + box.w) * 4), to * 4);
      this.marks.set(from.marks.subarray(start, start + box.w), to);
    }
  }
}

const crcTable = Int32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc(bytes) {
  let c = -1;
  for (const byte of bytes) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, body) {
  const out = Buffer.alloc(body.length + 12);
  out.writeUInt32BE(body.length, 0);
  out.write(type, 4, 'latin1');
  Buffer.from(body).copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, body.length + 8)), body.length + 8);
  return out;
}

export function encodePng({ width, height, data }) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  // With up to 256 colours a palette makes the file much smaller
  const colours = new Map();
  const words = new Uint32Array(data.buffer, data.byteOffset, width * height);
  for (const word of words) {
    if (!colours.has(word)) colours.set(word, colours.size);
    if (colours.size > 256) break;
  }
  const indexed = colours.size <= 256;
  head.set([8, indexed ? 3 : 6, 0, 0, 0], 8);
  const size = indexed ? 1 : 4;
  const raw = Buffer.alloc((width * size + 1) * height);
  for (let y = 0; y < height; y++) {
    const at = y * (width * size + 1);
    if (indexed) {
      for (let x = 0; x < width; x++) raw[at + 1 + x] = colours.get(words[y * width + x]);
      continue;
    }
    raw[at] = 1; // each byte is stored as the difference to the pixel before it
    for (let x = 0; x < width * 4; x++) {
      const before = x < 4 ? 0 : data[y * width * 4 + x - 4];
      raw[at + 1 + x] = data[y * width * 4 + x] - before;
    }
  }
  const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head)];
  if (indexed) {
    const list = [...colours.keys()];
    const rgba = list.map((word) => [word & 255, (word >> 8) & 255, (word >> 16) & 255]);
    parts.push(chunk('PLTE', Buffer.from(rgba.flat())));
    parts.push(chunk('tRNS', Buffer.from(list.map((word) => word >>> 24))));
  }
  parts.push(chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

/** Reads the PNG files that encodePng and pxl write: 8 bits, not interlaced. */
export function decodePng(file) {
  let at = 8;
  let head = null;
  let palette = null;
  let transparency = null;
  const body = [];
  while (at < file.length) {
    const length = file.readUInt32BE(at);
    const type = file.toString('latin1', at + 4, at + 8);
    const part = file.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') head = part;
    if (type === 'PLTE') palette = part;
    if (type === 'tRNS') transparency = part;
    if (type === 'IDAT') body.push(part);
    at += length + 12;
  }
  const picture = new Picture(head.readUInt32BE(0), head.readUInt32BE(4));
  const size = { 2: 3, 3: 1, 6: 4 }[head[9]];
  if (head[8] !== 8 || !size || head[12]) throw new Error('This kind of PNG is not supported');
  const raw = inflateSync(Buffer.concat(body));
  const stride = picture.width * size;
  let previous = new Uint8Array(stride);
  for (let y = 0; y < picture.height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= size ? row[x - size] : 0;
      const b = previous[x];
      const c = x >= size ? previous[x - size] : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      row[x] += [0, a, b, (a + b) >> 1, paeth][filter];
    }
    previous = row;
    for (let x = 0; x < picture.width; x++) {
      const i = x * size;
      if (palette) {
        const n = row[x];
        picture.set(x, y, palette.subarray(n * 3, n * 3 + 3), transparency?.[n] ?? 255);
      } else picture.set(x, y, row.subarray(i, i + 3), size === 4 ? row[i + 3] : 255);
    }
  }
  return picture;
}

/** Puts pictures into one atlas. frames: [name, Picture][]. Empty borders are left out. */
export function packAtlas(frames, width) {
  const gap = 1;
  const items = frames.map(([name, picture]) => {
    const box = picture.bounds() ?? { x: 0, y: 0, w: 1, h: 1 };
    // Frames of an animation are often the same: they share their place
    const key = `${box.w}x${box.h}:${Buffer.from(cut(picture, box).data).toString('base64')}`;
    return { name, picture, box, key };
  });
  const places = new Map();
  const unique = [...new Map(items.map((item) => [item.key, item])).values()];
  unique.sort((a, b) => b.box.h - a.box.h || b.box.w - a.box.w || (a.name < b.name ? -1 : 1));
  // Skyline packing: each picture goes to the place where its lower edge is highest up
  const heights = new Int32Array(width);
  let bottom = 0;
  for (const { box, key } of unique) {
    let best = null;
    for (let x = 0; x + box.w <= width; x++) {
      let y = 0;
      for (let i = x; i < Math.min(width, x + box.w + gap); i++) y = Math.max(y, heights[i]);
      if (!best || y < best.y) best = { x, y };
    }
    if (!best) throw new Error(`A picture is wider than ${width} pixels`);
    heights.fill(best.y + box.h + gap, best.x, Math.min(width, best.x + box.w + gap));
    bottom = Math.max(bottom, best.y + box.h);
    places.set(key, best);
  }
  const atlas = new Picture(width, bottom);
  for (const { picture, box, key } of unique) {
    atlas.copy(picture, box, places.get(key).x, places.get(key).y);
  }
  const data = {
    frames: Object.fromEntries(
      items.map(({ name, picture, box, key }) => [
        name,
        {
          frame: { ...places.get(key), w: box.w, h: box.h },
          rotated: false,
          trimmed: box.w !== picture.width || box.h !== picture.height,
          spriteSourceSize: box,
          sourceSize: { w: picture.width, h: picture.height },
        },
      ]),
    ),
    meta: { size: { w: atlas.width, h: atlas.height }, scale: '1' },
  };
  return { atlas, data };
}

function cut(picture, box) {
  const out = new Picture(box.w, box.h);
  out.copy(picture, box, 0, 0);
  return out;
}
