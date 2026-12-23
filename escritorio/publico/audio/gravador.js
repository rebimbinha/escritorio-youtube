// junta o som do microfone em pedaços de 2048 amostras
registerProcessor(
  "gravador",
  class extends AudioWorkletProcessor {
    constructor() {
      super();
      this.b = new Float32Array(2048);
      this.n = 0;
    }
    process([e]) {
      const c = e[0];
      if (c)
        for (const v of c) {
          this.b[this.n++] = v;
          if (this.n === 2048) {
            this.port.postMessage(this.b.slice());
            this.n = 0;
          }
        }
      return true;
    }
  },
);
