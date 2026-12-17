const GlobalKeyboard = require('../utils/globalKeyboard');

class SimulationMode {
  constructor(onBarcode, onStatus, logger) {
    this.onBarcode = onBarcode;
    this.onStatus = onStatus;
    this.logger = logger;
    this.keyboard = new GlobalKeyboard(logger);
    this.capturing = false;
    this.buffer = '';
  }

  start(config) {
    this.stop();
    this.keyboard.start((event) => {
      if (!event || event.state !== 'DOWN') return;
      if (event.name === 'F9') {
        this.capturing = true;
        this.buffer = '';
        this.onStatus({ connected: true, message: 'Capturing barcode after F9' });
        return;
      }
      if (!this.capturing) return;
      if (event.name === 'ENTER') {
        if (this.buffer.trim()) this.onBarcode(this.buffer.trim(), 'simulation-keyboard');
        this.capturing = false;
        this.buffer = '';
        this.onStatus({ connected: true, message: 'Simulation ready' });
      } else if (event.name === 'BACKSPACE') {
        this.buffer = this.buffer.slice(0, -1);
      } else if (event.name === 'SPACE') {
        this.buffer += ' ';
      } else if (event.name && event.name.length === 1) {
        this.buffer += event.name;
      } else if (/^D[0-9]$/.test(event.name)) {
        this.buffer += event.name.slice(1);
      }
    });
    this.onStatus({ connected: true, message: 'Simulation ready (F9 or UI)' });
  }

  stop() {
    this.keyboard.stop();
    this.capturing = false;
    this.buffer = '';
  }

  simulate(value) {
    const barcode = String(value || '').trim();
    if (!barcode) throw new Error('Barcode is required');
    this.onBarcode(barcode, 'simulation-ui');
  }
}

module.exports = SimulationMode;
