const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const logger = require('./utils/logger');
const SerialMode = require('./modes/serial');
const HidMode = require('./modes/hid');
const SimulationMode = require('./modes/simulation');

class BarcodeAgent {
  constructor() {
    this.configPath = path.join(__dirname, '..', 'config.json');
    this.config = this.loadConfig();
    this.running = false;
    this.status = { connected: false, message: 'Stopped' };
    this.history = [];
    this.lastBarcode = null;
    this.lastScan = null;
    this.emit = () => {};
    this.scanTimer = null;

    this.modes = {
      serial: new SerialMode((value, source) => this.handleBarcode(value, source), (status) => this.setStatus(status), logger),
      hid: new HidMode((value, source) => this.handleBarcode(value, source), (status) => this.setStatus(status), logger),
      simulation: new SimulationMode((value, source) => this.handleBarcode(value, source), (status) => this.setStatus(status), logger)
    };
  }

  loadConfig() {
    const defaults = {
      mode: 'simulation', destinationUrl: 'https://doyourplan.com/index.php?aadeq=VALUE',
      comPort: '', baudRate: 9600, prefix: '', suffix: 'ENTER', suppressHidTyping: false
    };
    try {
      return { ...defaults, ...JSON.parse(fs.readFileSync(this.configPath, 'utf8')) };
    } catch (error) {
      logger.error('Could not read config.json', { error: error.message });
      return defaults;
    }
  }

  saveConfig(config) {
    fs.writeFileSync(this.configPath, JSON.stringify(config, null, 2), 'utf8');
  }

  setEmitter(emitter) { this.emit = emitter; }

  setStatus(status) {
    this.status = { ...this.status, ...status };
    this.emit({ type: 'status', data: this.getState() });
  }

  getState() {
    return {
      running: this.running,
      mode: this.config.mode,
      status: this.status,
      config: this.config,
      lastBarcode: this.lastBarcode,
      lastScan: this.lastScan,
      history: this.history
    };
  }

  async updateConfig(partial) {
    const next = { ...this.config, ...partial };
    if (next.mode && !this.modes[next.mode]) throw new Error('Invalid scanner mode');
    next.baudRate = Number(next.baudRate) || 9600;
    this.config = next;
    this.saveConfig(next);

    if (this.running) {
      await this.start();
    } else {
      this.status = { connected: false, message: 'Stopped' };
    }
    this.emit({ type: 'status', data: this.getState() });
    return this.getState();
  }

  async start() {
    await this.stop();
    this.running = true;
    this.status = { connected: false, message: 'Starting...' };
    try {
      await this.modes[this.config.mode].start(this.config);
      logger.info('Scanner started', { mode: this.config.mode });
    } catch (error) {
      this.running = false;
      this.status = { connected: false, message: error.message };
      logger.error('Scanner start failed', { error: error.message });
    }
    this.emit({ type: 'status', data: this.getState() });
  }

  async stop() {
    for (const mode of Object.values(this.modes)) {
      if (typeof mode.stop === 'function') await mode.stop();
    }
    this.running = false;
    this.status = { connected: false, message: 'Stopped' };
    this.emit({ type: 'status', data: this.getState() });
  }

  normalizeBarcode(value) {
    let barcode = String(value || '').trim();
    if (this.config.prefix && barcode.startsWith(this.config.prefix)) barcode = barcode.slice(this.config.prefix.length);
    if (this.config.suffix && this.config.suffix.toUpperCase() !== 'ENTER' && barcode.endsWith(this.config.suffix)) barcode = barcode.slice(0, -this.config.suffix.length);
    return barcode.trim();
  }

  handleBarcode(value, source) {
    const barcode = this.normalizeBarcode(value);
    if (!barcode) return;

    const now = Date.now();
    if (this.lastScan && this.lastScan.value === barcode && now - this.lastScan.timestamp < 700) {
      logger.warn('Duplicate scan ignored', { barcode, source });
      return;
    }

    this.lastBarcode = barcode;
    this.lastScan = { value: barcode, timestamp: now, source, iso: new Date(now).toISOString() };
    this.history.unshift({ value: barcode, timestamp: this.lastScan.iso, source });
    this.history = this.history.slice(0, 50);
    logger.info('Barcode scan accepted', { barcode, source });

    this.emit({ type: 'scan', data: { barcode, source, timestamp: this.lastScan.iso } });
    this.emit({ type: 'status', data: this.getState() });
    this.openBrowser(barcode);
  }

  openBrowser(barcode) {
    try {
      const encoded = encodeURIComponent(barcode);
      const template = this.config.destinationUrl || 'https://doyourplan.com/index.php?aadeq=VALUE';
      let url;
      if (template.includes('VALUE')) {
        url = template.replaceAll('VALUE', encoded);
      } else {
        const parsed = new URL(template);
        if (parsed.searchParams.has('aadeq')) {
          parsed.searchParams.set('aadeq', barcode);
        } else {
          parsed.searchParams.set('barcode', barcode);
        }
        url = parsed.toString();
      }

      if (process.platform === 'win32') {
        spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
      } else {
        const command = process.platform === 'darwin' ? 'open' : 'xdg-open';
        spawn(command, [url], { detached: true, stdio: 'ignore' }).unref();
      }
      logger.info('Opened destination URL', { url });
    } catch (error) {
      logger.error('Could not open destination URL', { error: error.message });
    }
  }

  async listPorts() {
    try {
      const { SerialPort } = require('serialport');
      return await SerialPort.list();
    } catch (error) {
      logger.error('Could not list serial ports', { error: error.message });
      return [];
    }
  }

  simulate(value) {
    if (!this.running) throw new Error('Scanner is stopped');
    this.modes.simulation.simulate(value);
  }
}

module.exports = BarcodeAgent;
