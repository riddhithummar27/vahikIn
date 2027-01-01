interface Mp4Sample {
  offset: number;
  size: number;
  ptsUs: number;
  durUs: number;
  isKey: boolean;
}

interface ParsedMp4Track {
  codec: string;
  width: number;
  height: number;
  description: Uint8Array;
  samples: Mp4Sample[];
}

interface BoxSlice {
  start: number;
  end: number;
}

interface DecodedVideoBank {
  width: number;
  height: number;
  frames: Blob[];
}

interface CanvasBundle {
  canvas: OffscreenCanvas | HTMLCanvasElement;
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
}

export interface ScrollVideoRenderer {
  /** Number of decoded frames available for instant canvas scrubbing. */
  readonly frameCount: number;
  /** Draws the interpolated frame for `progress` (0..1) and returns whether a redraw occurred. */
  render: (
    canvas: HTMLCanvasElement,
    progress: number,
    motionActivity: number,
    directionHint: number
  ) => boolean;
  /** Releases GPU ImageBitmap resources held by this renderer. */
  destroy: () => void;
}

const bankCache = new Map<string, Promise<DecodedVideoBank | null>>();

function readBoxType(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3]
  );
}

function iterBoxes(
  bytes: Uint8Array,
  view: DataView,
  start: number,
  end: number,
  cb: (type: string, payloadStart: number, payloadEnd: number) => void
) {
  let off = start;
  while (off + 8 <= end) {
    let size = view.getUint32(off);
    const type = readBoxType(bytes, off + 4);
    let header = 8;
    if (size === 1) {
      if (off + 16 > end) break;
      size = Number(view.getBigUint64(off + 8));
      header = 16;
    } else if (size === 0) {
      size = end - off;
    }
    if (size < header || off + size > end) break;
    cb(type, off + header, off + size);
    off += size;
  }
}

function findBoxPath(
  bytes: Uint8Array,
  view: DataView,
  start: number,
  end: number,
  path: string[]
): BoxSlice | null {
  let result: BoxSlice | null = null;
  iterBoxes(bytes, view, start, end, (type, pStart, pEnd) => {
    if (result) return;
    if (type === path[0]) {
      if (path.length === 1) {
        result = { start: pStart, end: pEnd };
      } else {
        result = findBoxPath(bytes, view, pStart, pEnd, path.slice(1));
      }
    }
  });
  return result;
}

function parseMp4VideoTrack(buffer: ArrayBuffer): ParsedMp4Track | null {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const moov = findBoxPath(bytes, view, 0, bytes.length, ['moov']);
  if (!moov) return null;

  let videoTrak: BoxSlice | null = null;
  iterBoxes(bytes, view, moov.start, moov.end, (type, s, e) => {
    if (videoTrak || type !== 'trak') return;
    const hdlr = findBoxPath(bytes, view, s, e, ['mdia', 'hdlr']);
    if (!hdlr || hdlr.start + 12 > hdlr.end) return;
    const subtype = readBoxType(bytes, hdlr.start + 8);
    if (subtype === 'vide') {
      videoTrak = { start: s, end: e };
    }
  });
  if (!videoTrak) return null;
  const trak: BoxSlice = videoTrak;

  const mdhd = findBoxPath(bytes, view, trak.start, trak.end, ['mdia', 'mdhd']);
  const stbl = findBoxPath(bytes, view, trak.start, trak.end, ['mdia', 'minf', 'stbl']);
  if (!mdhd || !stbl) return null;

  const mdhdVer = bytes[mdhd.start];
  const timescale = view.getUint32(mdhd.start + (mdhdVer === 1 ? 20 : 12));
  if (!timescale) return null;

  const stsd = findBoxPath(bytes, view, stbl.start, stbl.end, ['stsd']);
  const stts = findBoxPath(bytes, view, stbl.start, stbl.end, ['stts']);
  const stsz = findBoxPath(bytes, view, stbl.start, stbl.end, ['stsz']);
  const stsc = findBoxPath(bytes, view, stbl.start, stbl.end, ['stsc']);
  const stco = findBoxPath(bytes, view, stbl.start, stbl.end, ['stco']);
  const co64 = findBoxPath(bytes, view, stbl.start, stbl.end, ['co64']);
  const ctts = findBoxPath(bytes, view, stbl.start, stbl.end, ['ctts']);
  const stss = findBoxPath(bytes, view, stbl.start, stbl.end, ['stss']);
  if (!stsd || !stts || !stsz || !stsc || (!stco && !co64)) return null;

  let width = 0;
  let height = 0;
  let codec = '';
  let description: Uint8Array | null = null;

  iterBoxes(bytes, view, stsd.start + 8, stsd.end, (_entryType, s, e) => {
    if (description) return;
    if (s + 78 > e) return;
    width = view.getUint16(s + 24);
    height = view.getUint16(s + 26);
    const avcC = findBoxPath(bytes, view, s + 78, e, ['avcC']);
    if (avcC && avcC.end - avcC.start >= 4) {
      description = bytes.slice(avcC.start, avcC.end);
      const hex = (n: number) => n.toString(16).padStart(2, '0');
      codec = `avc1.${hex(description[1])}${hex(description[2])}${hex(description[3])}`;
    }
  });
  if (!codec || !description || !width || !height) return null;

  // Sample sizes
  const constantSize = view.getUint32(stsz.start + 4);
  const sampleCount = view.getUint32(stsz.start + 8);
  const sizes = new Uint32Array(sampleCount);
  if (constantSize > 0) {
    sizes.fill(constantSize);
  } else {
    for (let i = 0; i < sampleCount; i++) {
      sizes[i] = view.getUint32(stsz.start + 12 + i * 4);
    }
  }

  // Decoding timestamps (stts)
  const sttsCount = view.getUint32(stts.start + 4);
  const dtsList = new Float64Array(sampleCount);
  const durList = new Float64Array(sampleCount);
  let sampleIdx = 0;
  let currentDts = 0;
  for (let i = 0; i < sttsCount; i++) {
    const count = view.getUint32(stts.start + 8 + i * 8);
    const delta = view.getUint32(stts.start + 12 + i * 8);
    for (let k = 0; k < count && sampleIdx < sampleCount; k++) {
      dtsList[sampleIdx] = currentDts;
      durList[sampleIdx] = delta;
      currentDts += delta;
      sampleIdx++;
    }
  }

  // Composition offsets (ctts) for B-frame PTS ordering
  const ptsList = new Float64Array(dtsList);
  if (ctts) {
    const cttsVer = bytes[ctts.start];
    const cttsCount = view.getUint32(ctts.start + 4);
    let idx = 0;
    for (let i = 0; i < cttsCount; i++) {
      const count = view.getUint32(ctts.start + 8 + i * 8);
      const offset =
        cttsVer === 1
          ? view.getInt32(ctts.start + 12 + i * 8)
          : view.getUint32(ctts.start + 12 + i * 8);
      for (let k = 0; k < count && idx < sampleCount; k++) {
        ptsList[idx] = dtsList[idx] + offset;
        idx++;
      }
    }
  }

  // Sync samples (keyframes)
  const keyframes = new Set<number>();
  if (stss) {
    const stssCount = view.getUint32(stss.start + 4);
    for (let i = 0; i < stssCount; i++) {
      keyframes.add(view.getUint32(stss.start + 8 + i * 4) - 1);
    }
  } else {
    for (let i = 0; i < sampleCount; i++) keyframes.add(i);
  }

  // Chunk offsets (stco / co64) and sample-to-chunk mapping (stsc)
  const chunkOffsets: number[] = [];
  if (stco) {
    const chunkCount = view.getUint32(stco.start + 4);
    for (let i = 0; i < chunkCount; i++) {
      chunkOffsets.push(view.getUint32(stco.start + 8 + i * 4));
    }
  } else if (co64) {
    const chunkCount = view.getUint32(co64.start + 4);
    for (let i = 0; i < chunkCount; i++) {
      chunkOffsets.push(Number(view.getBigUint64(co64.start + 8 + i * 8)));
    }
  }

  const stscCount = view.getUint32(stsc.start + 4);
  const stscEntries: { firstChunk: number; samplesPerChunk: number }[] = [];
  for (let i = 0; i < stscCount; i++) {
    stscEntries.push({
      firstChunk: view.getUint32(stsc.start + 8 + i * 12),
      samplesPerChunk: view.getUint32(stsc.start + 12 + i * 12),
    });
  }

  const samples: Mp4Sample[] = [];
  let sIdx = 0;
  let stscIdx = 0;
  const usPerTick = 1_000_000 / timescale;

  for (let chunkIdx = 0; chunkIdx < chunkOffsets.length && sIdx < sampleCount; chunkIdx++) {
    while (stscIdx + 1 < stscEntries.length && chunkIdx + 1 >= stscEntries[stscIdx + 1].firstChunk) {
      stscIdx++;
    }
    const perChunk = stscEntries[stscIdx]?.samplesPerChunk ?? 1;
    let offset = chunkOffsets[chunkIdx];
    for (let j = 0; j < perChunk && sIdx < sampleCount; j++) {
      const size = sizes[sIdx];
      samples.push({
        offset,
        size,
        ptsUs: Math.round(ptsList[sIdx] * usPerTick),
        durUs: Math.max(1, Math.round(durList[sIdx] * usPerTick)),
        isKey: keyframes.has(sIdx),
      });
      offset += size;
      sIdx++;
    }
  }

  return { codec, width, height, description, samples };
}

function createCanvasBundle(width: number, height: number): CanvasBundle {
  if (typeof OffscreenCanvas !== 'undefined' && typeof OffscreenCanvas.prototype.convertToBlob === 'function') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('2D OffscreenCanvas unavailable');
    return { canvas, ctx };
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('2D Canvas unavailable');
  return { canvas, ctx };
}

function encodeCanvasJpeg(canvas: OffscreenCanvas | HTMLCanvasElement): Promise<Blob> {
  if (typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
  }
  return new Promise<Blob>((resolve, reject) => {
    (canvas as HTMLCanvasElement).toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('Canvas encode failed'))),
      'image/jpeg',
      0.9
    );
  });
}

async function decodeVideoIntoBank(src: string): Promise<DecodedVideoBank | null> {
  if (
    typeof window === 'undefined' ||
    typeof VideoDecoder === 'undefined' ||
    typeof EncodedVideoChunk === 'undefined' ||
    typeof createImageBitmap === 'undefined'
  ) {
    return null;
  }

  try {
    const response = await fetch(src, { cache: 'force-cache' });
    if (!response.ok) return null;
    const buffer = await response.arrayBuffer();
    const parsed = parseMp4VideoTrack(buffer);
    if (!parsed || parsed.samples.length === 0) return null;

    const baseConfig: VideoDecoderConfig = {
      codec: parsed.codec,
      codedWidth: parsed.width,
      codedHeight: parsed.height,
      description: parsed.description,
      hardwareAcceleration: 'prefer-hardware',
    };

    let support = await VideoDecoder.isConfigSupported(baseConfig);
    if (!support.supported) {
      support = await VideoDecoder.isConfigSupported({
        ...baseConfig,
        hardwareAcceleration: 'no-preference',
      });
    }
    if (!support.supported || !support.config) return null;

    const maxWidth = window.innerWidth <= 760 ? 960 : 1440;
    const targetWidth = Math.min(parsed.width, maxWidth);
    const targetHeight = Math.max(1, Math.round(targetWidth * (parsed.height / parsed.width)));

    const freeCanvases: CanvasBundle[] = [];
    const encodeJobs: Promise<void>[] = [];
    const decodedItems: { pts: number; blob: Blob }[] = [];
    let decodeFailed = false;

    const decoder = new VideoDecoder({
      output: frame => {
        const pts = frame.timestamp;
        const bundle = freeCanvases.pop() ?? createCanvasBundle(targetWidth, targetHeight);
        bundle.ctx.drawImage(frame, 0, 0, targetWidth, targetHeight);
        frame.close();

        const job = encodeCanvasJpeg(bundle.canvas)
          .then(blob => {
            decodedItems.push({ pts, blob });
          })
          .catch(() => {
            decodeFailed = true;
          })
          .finally(() => {
            freeCanvases.push(bundle);
          });
        encodeJobs.push(job);
      },
      error: () => {
        decodeFailed = true;
      },
    });

    decoder.configure(support.config);
    const bytes = new Uint8Array(buffer);

    try {
      for (let i = 0; i < parsed.samples.length; i++) {
        if (decodeFailed) break;
        while (decoder.decodeQueueSize > 8 && !decodeFailed) {
          await new Promise(resolve => setTimeout(resolve, 4));
        }
        if (decodeFailed) break;
        const sample = parsed.samples[i];
        decoder.decode(
          new EncodedVideoChunk({
            type: sample.isKey ? 'key' : 'delta',
            timestamp: sample.ptsUs,
            duration: sample.durUs,
            data: bytes.subarray(sample.offset, sample.offset + sample.size),
          })
        );
      }

      if (!decodeFailed) {
        await decoder.flush();
      }
    } finally {
      if (decoder.state !== 'closed') {
        decoder.close();
      }
    }
    await Promise.all(encodeJobs);

    if (decodeFailed || decodedItems.length === 0) return null;

    decodedItems.sort((a, b) => a.pts - b.pts);
    return {
      width: targetWidth,
      height: targetHeight,
      frames: decodedItems.map(item => item.blob),
    };
  } catch {
    return null;
  }
}

function getOrLoadVideoBank(src: string): Promise<DecodedVideoBank | null> {
  const existing = bankCache.get(src);
  if (existing) return existing;
  const promise = decodeVideoIntoBank(src).then(bank => {
    if (!bank) bankCache.delete(src);
    return bank;
  });
  bankCache.set(src, promise);
  return promise;
}

/**
 * Loads `src` into a compressed frame bank via WebCodecs and creates a GPU-cached
 * renderer with directional prefetching and velocity-aware sub-frame interpolation.
 */
export async function createScrollVideoRenderer(
  src: string,
  onAsyncFrameReady: () => void,
  signal?: AbortSignal
): Promise<ScrollVideoRenderer | null> {
  const bank = await getOrLoadVideoBank(src);
  if (!bank || signal?.aborted) return null;

  const { frames, width, height } = bank;
  const total = frames.length;
  const anchorStep = Math.max(1, Math.floor(total / 18));
  const anchors = new Map<number, ImageBitmap>();
  const lru = new Map<number, ImageBitmap>();
  const inFlight = new Map<number, Promise<void>>();
  const maxLruSize = 36;
  const maxConcurrentDecodes = 4;

  let destroyed = false;
  let lastIdx0 = -1;
  let lastIdx1 = -1;
  let lastAlphaBucket = -1;
  let lastBmp0: ImageBitmap | null = null;
  let lastBmp1: ImageBitmap | null = null;

  const decodeIndex = (index: number, asAnchor = false): Promise<void> => {
    if (destroyed || index < 0 || index >= total) return Promise.resolve();
    if (anchors.has(index) || lru.has(index)) return Promise.resolve();
    const pending = inFlight.get(index);
    if (pending) return pending;

    const task = createImageBitmap(frames[index])
      .then(bitmap => {
        if (destroyed) {
          bitmap.close();
          return;
        }
        if (asAnchor) {
          anchors.set(index, bitmap);
        } else {
          if (lru.size >= maxLruSize) {
            const oldestKey = lru.keys().next().value;
            if (oldestKey !== undefined) {
              const oldest = lru.get(oldestKey);
              lru.delete(oldestKey);
              if (oldest && !anchors.has(oldestKey)) {
                oldest.close();
              }
            }
          }
          lru.set(index, bitmap);
        }
        onAsyncFrameReady();
      })
      .catch(() => {})
      .finally(() => {
        inFlight.delete(index);
      });

    inFlight.set(index, task);
    return task;
  };

  // Pre-warm anchor keyframes + initial frames before handing off from <video>
  const initialIndices = new Set<number>();
  for (let i = 0; i < total; i += anchorStep) initialIndices.add(i);
  initialIndices.add(total - 1);
  for (let i = 0; i < Math.min(16, total); i++) initialIndices.add(i);

  await Promise.all(
    Array.from(initialIndices).map(idx => decodeIndex(idx, idx % anchorStep === 0 || idx === total - 1))
  );

  if (destroyed || signal?.aborted) {
    anchors.forEach(b => b.close());
    lru.forEach(b => b.close());
    return null;
  }

  const getCached = (index: number): ImageBitmap | null => {
    const fromLru = lru.get(index);
    if (fromLru) {
      // Touch for MRU ordering
      lru.delete(index);
      lru.set(index, fromLru);
      return fromLru;
    }
    return anchors.get(index) ?? null;
  };

  const getNearestAvailable = (targetIndex: number): ImageBitmap | null => {
    const exact = getCached(targetIndex);
    if (exact) return exact;
    let best: ImageBitmap | null = null;
    let bestDist = Infinity;
    for (const [idx, bmp] of lru) {
      const dist = Math.abs(idx - targetIndex);
      if (dist < bestDist) {
        bestDist = dist;
        best = bmp;
      }
    }
    for (const [idx, bmp] of anchors) {
      const dist = Math.abs(idx - targetIndex);
      if (dist < bestDist) {
        bestDist = dist;
        best = bmp;
      }
    }
    return best;
  };

  const prefetchWindow = (center: number, directionHint: number) => {
    if (inFlight.size >= maxConcurrentDecodes) return;
    const dir = directionHint < 0 ? -1 : 1;
    for (let offset = 0; offset <= 14; offset++) {
      if (inFlight.size >= maxConcurrentDecodes) break;
      const ahead = center + offset * dir;
      if (ahead >= 0 && ahead < total && !anchors.has(ahead) && !lru.has(ahead) && !inFlight.has(ahead)) {
        void decodeIndex(ahead, false);
      }
      if (offset > 0 && offset <= 4 && inFlight.size < maxConcurrentDecodes) {
        const behind = center - offset * dir;
        if (behind >= 0 && behind < total && !anchors.has(behind) && !lru.has(behind) && !inFlight.has(behind)) {
          void decodeIndex(behind, false);
        }
      }
    }
  };

  return {
    frameCount: total,
    render: (canvas, progress, motionActivity, directionHint) => {
      if (destroyed) return false;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        lastIdx0 = -1;
      }

      const clamped = Math.max(0, Math.min(1, progress));
      const frameFloat = clamped * (total - 1);
      const idx0 = Math.floor(frameFloat);
      const idx1 = Math.min(total - 1, idx0 + 1);
      const rawFrac = frameFloat - idx0;

      // Blend adjacent frames while scrolling for >24fps fluidity, then settle cleanly on a crisp single frame
      const activeBlend = Math.max(0, Math.min(1, motionActivity));
      const restTarget = rawFrac > 0.5 ? 1 : 0;
      let effectiveAlpha = restTarget + (rawFrac - restTarget) * activeBlend;
      if (effectiveAlpha < 0.015) effectiveAlpha = 0;
      else if (effectiveAlpha > 0.985) effectiveAlpha = 1;

      prefetchWindow(idx0, directionHint);

      let bmp0 = getCached(idx0);
      if (!bmp0) {
        void decodeIndex(idx0, false);
        bmp0 = getNearestAvailable(idx0);
      }
      if (!bmp0) return false;

      let bmp1: ImageBitmap | null = null;
      if (effectiveAlpha > 0 && idx1 !== idx0) {
        bmp1 = getCached(idx1);
        if (!bmp1) void decodeIndex(idx1, false);
      }

      const alphaBucket = bmp1 ? Math.round(effectiveAlpha * 100) : 0;
      if (
        idx0 === lastIdx0 &&
        idx1 === lastIdx1 &&
        alphaBucket === lastAlphaBucket &&
        bmp0 === lastBmp0 &&
        bmp1 === lastBmp1
      ) {
        return false;
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return false;

      ctx.globalAlpha = 1;
      ctx.drawImage(bmp0, 0, 0, width, height);
      if (bmp1 && effectiveAlpha > 0) {
        ctx.globalAlpha = effectiveAlpha;
        ctx.drawImage(bmp1, 0, 0, width, height);
        ctx.globalAlpha = 1;
      }

      lastIdx0 = idx0;
      lastIdx1 = idx1;
      lastAlphaBucket = alphaBucket;
      lastBmp0 = bmp0;
      lastBmp1 = bmp1;
      return true;
    },
    destroy: () => {
      destroyed = true;
      anchors.forEach(b => b.close());
      anchors.clear();
      lru.forEach(b => b.close());
      lru.clear();
      inFlight.clear();
    },
  };
}
