import { DataVisualizer } from "./data-visualizer.js";

export class WaveformVisualizer extends DataVisualizer {
    constructor(canvas, bbtplayer, bufferSize = 8000) {
        super(canvas, bbtplayer, bufferSize);

        this.colors = {
            mono: "#ffffff",
            left: "#00ff88",
            right: "#ff66cc"
        };
    }

    #drawInterpolated(data, start, count, centerY, amplitude, width, color) {
        const { ctx } = this;
        ctx.beginPath();
        for (let x = 0; x < width; x++) {
            const position = width <= 1 ? 0 : (x / (width - 1)) * (count - 1);
            const index = Math.floor(position);
            const fraction = position - index;
            const a = data[(start + index) % this.capacity];
            const b = data[(start + Math.min(index + 1, count - 1)) % this.capacity];
            const value = a + (b - a) * fraction;
            const y = centerY - value * amplitude;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.stroke();
    }

    #drawFilledEnvelope(data, start, count, centerY, amplitude, width, color) {
        const { ctx } = this;
        const upper = new Float32Array(width);
        const lower = new Float32Array(width);

        for (let x = 0; x < width; x++) {
            const from = Math.floor((x / width) * count);
            const to = Math.max(from + 1, Math.floor(((x + 1) / width) * count));
            let min = 0;
            let max = 0;

            for (let i = from; i < Math.min(to, count); i++) {
                const value = data[(start + i) % this.capacity];
                if (value < min) min = value;
                if (value > max) max = value;
            }

            upper[x] = centerY - max * amplitude;
            lower[x] = centerY - min * amplitude;
        }

        // Build a closed min/max envelope, preserving transient peaks per pixel.
        ctx.beginPath();
        ctx.moveTo(0, upper[0]);
        for (let x = 1; x < width; x++) {
            ctx.lineTo(x, upper[x]);
        }
        for (let x = width - 1; x >= 0; x--) {
            ctx.lineTo(x, lower[x]);
        }
        ctx.closePath();

        ctx.fillStyle = color;
        ctx.globalAlpha = 0.28;
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    render() {
        const { ctx, canvas } = this;
        const width = canvas.width;
        const height = canvas.height;
        if (!width || !height) return;

        const theme = getComputedStyle(canvas);
        this.colors.mono = theme.getPropertyValue("--visualizer-wave").trim() || "#ffffff";
        this.colors.left = theme.getPropertyValue("--visualizer-left").trim() || "#00ff88";
        this.colors.right = theme.getPropertyValue("--visualizer-right").trim() || "#ff66cc";

        ctx.clearRect(0, 0, width, height);

        const count = Math.min(this.bufferSize, this.totalSamples, this.capacity);
        if (count < 1) return;

        const start = this.getRecentStart(count);
        const centerY = height / 2;
        const amplitude = height * 0.45;

        // Keep a clean connected line while samples fit across the canvas.
        // Switch to a filled min/max envelope when multiple samples map to a pixel.
        const draw = count <= width
            ? this.#drawInterpolated.bind(this)
            : this.#drawFilledEnvelope.bind(this);

        if (this.isMono) {
            draw(this.ringLeft, start, count, centerY, amplitude, width, this.colors.mono);
        } else {
            draw(this.ringLeft, start, count, centerY, amplitude, width, this.colors.left);
            draw(this.ringRight, start, count, centerY, amplitude, width, this.colors.right);
        }
    }

    destroy() {
        super.destroy();
    }
}
