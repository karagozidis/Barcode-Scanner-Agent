const GlobalKeyboard = require('../utils/globalKeyboard');

class HidMode {
  constructor(onBarcode, onStatus, logger) {
    this.onBarcode = onBarcode;
    this.onStatus = onStatus;
    this.logger = logger;
    this.keyboard = new GlobalKeyboard(logger);
    this.active = false;
    this.buffer = '';
  }

  keyText(event) {
    if (!event || event.state !== 'DOWN') return null;
    if (event.name === 'ENTER') return 'ENTER';
    if (event.name === 'BACKSPACE') return 'BACKSPACE';
    if (event.name === 'SPACE') return ' ';
    if (event.name && event.name.length === 1) return event.name;
    if (event.name && /^NUMPAD/.test(event.name)) return event.name.replace(/.*\s/, '');
    if (/^D[0-9]$/.test(event.name)) return event.name.slice(1);
    return null;
  }

  start(config) {
    this.stop();
    this.prefix = config.prefix || '';
    this.suffix = (config.suffix || 'ENTER').toUpperCase();
    this.keyboard.start((event) => {
      const text = this.keyText(event);
      if (!text) return;

      if (!this.prefix) {
        if (text === 'ENTER' || (this.suffix !== 'ENTER' && text === this.suffix)) {
          if (this.buffer.trim()) this.onBarcode(this.buffer.trim(), 'hid');
          this.buffer = '';
        } else if (text === 'BACKSPACE') {
          this.buffer = this.buffer.slice(0, -1);
        } else if (text !== 'ENTER') {
          this.buffer += text;
        }
        return;
      }

      if (!this.active) {
        this.buffer += text;
        if (this.buffer.endsWith(this.prefix)) {
          this.active = true;
          this.buffer = '';
        } else if (this.buffer.length > this.prefix.length) {
          this.buffer = this.buffer.slice(-this.prefix.length);
        }
        return;
      }

      if (text === this.suffix || (this.suffix === 'ENTER' && text === 'ENTER')) {
        if (this.buffer.trim()) this.onBarcode(this.buffer.trim(), 'hid');
        this.buffer = '';
        this.active = false;
      } else if (text === 'BACKSPACE') {
        this.buffer = this.buffer.slice(0, -1);
      } else {
        this.buffer += text;
      }
    });
    this.onStatus({ connected: true, message: 'Global HID listener active' });
  }

  stop() {
    this.keyboard.stop();
    this.active = false;
    this.buffer = '';
  }
}

module.exports = HidMode;
