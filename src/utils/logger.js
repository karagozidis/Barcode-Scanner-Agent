const fs = require('fs');
const path = require('path');

class Logger {
  constructor() {
    this.logDir = path.join(__dirname, '..', '..', 'logs');
    fs.mkdirSync(this.logDir, { recursive: true });
    this.logFile = path.join(this.logDir, 'agent.log');
  }

  write(level, message, meta) {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(meta ? { meta } : {})
    };
    const line = `${JSON.stringify(entry)}\n`;
    fs.appendFile(this.logFile, line, () => {});
    console[level === 'error' ? 'error' : 'log'](`[${entry.timestamp}] ${level.toUpperCase()} ${message}`);
  }

  info(message, meta) { this.write('info', message, meta); }
  warn(message, meta) { this.write('warn', message, meta); }
  error(message, meta) { this.write('error', message, meta); }
}

module.exports = new Logger();
