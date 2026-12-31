// Runs beside the sound card: hands over each short piece of sound the microphone gives. It keeps nothing and sends nothing anywhere else.
registerProcessor('hear', class extends AudioWorkletProcessor {
  constructor() { super(); this.held = new Float32Array(2048); this.n = 0; }
  process([input]) {
    const sound = input?.[0];
    if (sound) for (const x of sound) { this.held[this.n++] = x; if (this.n === this.held.length) { this.port.postMessage(this.held.slice()); this.n = 0; } }
    return true;
  }
});
