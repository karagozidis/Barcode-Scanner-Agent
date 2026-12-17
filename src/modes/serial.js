const { SerialPort, ReadlineParser } = require('serialport');

class SerialMode {
  constructor(onBarcode, onStatus, logger) {
    this.onBarcode = onBarcode;
    this.onStatus = onStatus;
    this.logger = logger;
    this.port = null;
    this.parser = null;
  }

  async start(config) {
    await this.stop();
    if (!config.comPort) throw new Error('COM port is required for Serial mode');

    this.port = new SerialPort({ path: config.comPort, baudRate: Number(config.baudRate) || 9600, autoOpen: false });
    this.parser = this.port.pipe(new ReadlineParser({ delimiter: '\n', encoding: 'utf8' }));

    this.parser.on('data', (line) => {
      let value = String(line).replace(/\r$/, '');
      if (config.prefix) value = value.startsWith(config.prefix) ? value.slice(config.prefix.length) : value;
      if (config.suffix) value = value.endsWith(config.suffix) ? value.slice(0, -config.suffix.length) : value;
      if (value) this.onBarcode(value.trim(), 'serial');
    });

    this.port.on('error', (error) => {
      this.logger.error('Serial port error', { error: error.message });
      this.onStatus({ connected: false, message: error.message });
    });
    this.port.on('close', () => this.onStatus({ connected: false, message: 'Serial port closed' }));

    await new Promise((resolve, reject) => {
      this.port.open((error) => error ? reject(error) : resolve());
    });
    this.onStatus({ connected: true, message: `Connected to ${config.comPort}` });
  }

  async stop() {
    if (!this.port) return;
    await new Promise((resolve) => {
      if (!this.port.isOpen) return resolve();
      this.port.close(() => resolve());
    });
    this.port = null;
    this.parser = null;
  }
}

module.exports = SerialMode;
