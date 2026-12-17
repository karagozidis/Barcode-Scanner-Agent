const { spawn } = require('child_process');
const path = require('path');

class GlobalKeyboard {
  constructor(logger) {
    this.logger = logger;
    this.process = null;
  }

  start(onKey) {
    this.stop();
    const script = path.join(__dirname, '..', '..', 'scripts', 'keyhook.ps1');
    this.process = spawn('powershell.exe', ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-File', script], {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true
    });

    this.process.stdout.on('data', (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/)) {
        if (!line.startsWith('KEY:')) continue;
        const [, state, name] = line.split(':');
        if (state === 'DOWN') onKey({ state: 'DOWN', name });
      }
    });
    this.process.stderr.on('data', (chunk) => {
      this.logger.warn('Global keyboard hook stderr', { message: chunk.toString().trim() });
    });
    this.process.on('error', (error) => this.logger.error('Global keyboard hook failed', { error: error.message }));
    this.process.on('exit', (code) => {
      if (code !== null && code !== 0) this.logger.warn('Global keyboard hook exited', { code });
    });
  }

  stop() {
    if (this.process && !this.process.killed) this.process.kill();
    this.process = null;
  }
}

module.exports = GlobalKeyboard;
