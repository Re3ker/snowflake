"use strict";

class IceGif {
  constructor(width, height, delay, strokeColors = []) {
    this.width = width;
    this.height = height;
    this.delay = delay;
    this.blocks = [];
    this.colors = this.makePalette(strokeColors);
    this.lookup = new Int16Array(32 ** 3).fill(-1);
    this.blocks.push(new Uint8Array([
      71, 73, 70, 56, 57, 97, // GIF89a
      ...this.word(width), ...this.word(height), 0xf7, 0, 0,
      ...this.colors,
      0x21, 0xff, 11, 78, 69, 84, 83, 67, 65, 80, 69, 50, 46, 48, 3, 1, 0, 0, 0,
    ]));
  }

  word(value) {
    return [value & 255, value >> 8];
  }

  makePalette(strokeColors) {
    const palette = [];
    for (let r = 0; r < 6; r++) {
      for (let g = 0; g < 6; g++) {
        for (let b = 0; b < 5; b++) palette.push(r * 51, g * 51, Math.round(b * 255 / 4));
      }
    }
    const ramp = (start, end, size) => {
      for (let i = 0; i < size; i++) {
        const t = i / (size - 1);
        palette.push(...start.map((channel, c) => Math.round(channel + (end[c] - channel) * t)));
      }
    };
    ramp([8, 15, 33], [28, 65, 105], 48);
    const colors = [...new Set(strokeColors)].slice(0, 8);
    if (!colors.length) colors.push("#daf8ff");
    const slots = Math.floor(28 / colors.length);
    colors.forEach((hex, index) => {
      const base = hex.slice(1).match(/../g).map((channel) => parseInt(channel, 16));
      const total = slots + Number(index < 28 % colors.length);
      palette.push(...base);
      for (let i = 1; i < total; i++) {
        const lighter = i % 2 === 1;
        const target = lighter ? [255, 255, 255] : [22, 46, 76];
        const fraction = Math.ceil(i / 2) / Math.ceil(total / 2) * (lighter ? .72 : 1);
        palette.push(...base.map((channel, c) => Math.round(channel + (target[c] - channel) * fraction)));
      }
    });
    return palette;
  }

  nearest(key) {
    const r = ((key >> 10) << 3) + 4;
    const g = (((key >> 5) & 31) << 3) + 4;
    const b = ((key & 31) << 3) + 4;
    let best = Infinity;
    let result = 0;
    for (let i = 0; i < this.colors.length; i += 3) {
      const distance = (r - this.colors[i]) ** 2 + 1.4 * (g - this.colors[i + 1]) ** 2 + (b - this.colors[i + 2]) ** 2;
      if (distance < best) {
        best = distance;
        result = i / 3;
      }
    }
    this.lookup[key] = result;
    return result;
  }

  addFrame(rgba) {
    const index = (i) => {
      const key = ((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3);
      return this.lookup[key] < 0 ? this.nearest(key) : this.lookup[key];
    };
    this.blocks.push(new Uint8Array([
      0x21, 0xf9, 4, 4, ...this.word(this.delay), 0, 0,
      0x2c, 0, 0, 0, 0, ...this.word(this.width), ...this.word(this.height), 0, 8,
    ]));

    const dictionary = new Map();
    const bytes = [];
    let nextCode = 258;
    let bits = 0;
    let pending = 0;
    const emit = (code) => {
      pending |= code << bits;
      bits += 9;
      while (bits >= 8) {
        bytes.push(pending & 255);
        pending >>= 8;
        bits -= 8;
      }
    };

    // Reset before the table outgrows 9-bit codes.
    emit(256);
    let prefix = index(0);
    for (let i = 4; i < rgba.length; i += 4) {
      const color = index(i);
      const key = (prefix << 8) | color;
      const combined = dictionary.get(key);
      if (combined !== undefined) {
        prefix = combined;
        continue;
      }
      emit(prefix);
      if (nextCode === 510) {
        emit(256);
        dictionary.clear();
        nextCode = 258;
      } else {
        dictionary.set(key, nextCode++);
      }
      prefix = color;
    }
    emit(prefix);
    emit(257);
    if (bits) bytes.push(pending & 255);

    const packed = new Uint8Array(bytes.length + Math.ceil(bytes.length / 255) + 1);
    for (let i = 0, dest = 0; i < bytes.length; i += 255) {
      const block = bytes.slice(i, i + 255);
      packed[dest++] = block.length;
      packed.set(block, dest);
      dest += block.length;
    }
    this.blocks.push(packed);
  }

  finish() {
    return new Blob([...this.blocks, Uint8Array.of(0x3b)], { type: "image/gif" });
  }
}
