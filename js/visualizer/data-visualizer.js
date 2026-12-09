import { Visualizer } from "./visualizer.js";

export class DataVisualizer extends Visualizer {
    constructor(canvas, bbtplayer, bufferSize = 8000) {
        super(canvas, bbtplayer);

        this.bufferSize = bufferSize;
        this.capacity = 262144; // 2^18 ring buffer

        this.ringLeft = new Float32Array(this.capacity);
        this.ringRight = new Float32Array(this.capacity);

        this.writePos = 0;
        this.readPos = 0;
        this.totalSamples = 0;
        this.isMono = true;

        this._onBufferData = this._onBufferData.bind(this);
        this.player?.eventbus?.addEventListener("buffer-data", this._onBufferData);
    }

    _onBufferData(e) {
        const buffer = e.detail?.buffer;
        if (!buffer?.left?.length) return;

        const { left, right, isMono } = buffer;
        this.isMono = isMono;
        const len = left.length;

        // If a single incoming block exceeds the ring, retain its newest section.
        if (len >= this.capacity) {
            const start = len - this.capacity;
            this.ringLeft.set(left.subarray(start));
            if (!isMono && right) this.ringRight.set(right.subarray(start));
            else this.ringRight.set(left.subarray(start));
            this.writePos = 0;
            this.readPos = 0;
            this.totalSamples = this.capacity;
            return;
        }

        const firstPart = Math.min(len, this.capacity - this.writePos);
        this.ringLeft.set(left.subarray(0, firstPart), this.writePos);
        if (!isMono && right) this.ringRight.set(right.subarray(0, firstPart), this.writePos);
        else this.ringRight.set(left.subarray(0, firstPart), this.writePos);

        const remaining = len - firstPart;
        if (remaining > 0) {
            this.ringLeft.set(left.subarray(firstPart), 0);
            if (!isMono && right) this.ringRight.set(right.subarray(firstPart), 0);
            else this.ringRight.set(left.subarray(firstPart), 0);
        }

        this.writePos = (this.writePos + len) % this.capacity;
        this.totalSamples = Math.min(this.capacity, this.totalSamples + len);
    }

    getUnreadSamplesCount() {
        return (this.writePos - this.readPos + this.capacity) % this.capacity;
    }

    getRecentStart(count) {
        return (this.writePos - count + this.capacity) % this.capacity;
    }

    getPeakLeft(offset, count) {
        let max = 0;
        for (let i = 0; i < count; i++) {
            const idx = (this.readPos + offset + i) % this.capacity;
            const val = Math.abs(this.ringLeft[idx]);
            if (val > max) max = val;
        }
        return Math.min(1, max);
    }

    getPeakRight(offset, count) {
        let max = 0;
        for (let i = 0; i < count; i++) {
            const idx = (this.readPos + offset + i) % this.capacity;
            const val = Math.abs(this.ringRight[idx]);
            if (val > max) max = val;
        }
        return Math.min(1, max);
    }

    getMinMaxLeft(offset, count) {
        let min = 0, max = 0;
        for (let i = 0; i < count; i++) {
            const idx = (this.readPos + offset + i) % this.capacity;
            const val = this.ringLeft[idx];
            if (val < min) min = val;
            if (val > max) max = val;
        }
        return { min, max };
    }

    getMinMaxRight(offset, count) {
        let min = 0, max = 0;
        for (let i = 0; i < count; i++) {
            const idx = (this.readPos + offset + i) % this.capacity;
            const val = this.ringRight[idx];
            if (val < min) min = val;
            if (val > max) max = val;
        }
        return { min, max };
    }

    advanceRead(count) {
        this.readPos = (this.readPos + count) % this.capacity;
    }

    skipToLatest(keepSamples) {
        const keep = Math.min(keepSamples, this.totalSamples);
        this.readPos = this.getRecentStart(keep);
    }

    clear() {
        this.ringLeft.fill(0);
        this.ringRight.fill(0);
        this.writePos = 0;
        this.readPos = 0;
        this.totalSamples = 0;
    }

    resize(bufferSize) {
        this.bufferSize = bufferSize;
    }

    destroy() {
        this.player?.eventbus?.removeEventListener("buffer-data", this._onBufferData);
        super.destroy();
    }
}
