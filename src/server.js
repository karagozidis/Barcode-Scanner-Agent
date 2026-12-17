const path = require('path');
const express = require('express');
const BarcodeAgent = require('./barcodeAgent');

const app = express();
const agent = new BarcodeAgent();
const clients = new Set();

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function broadcast(event) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const response of clients) response.write(payload);
}
agent.setEmitter(broadcast);

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  clients.add(res);
  res.write(`data: ${JSON.stringify({ type: 'status', data: agent.getState() })}\n\n`);
  req.on('close', () => clients.delete(res));
});

app.get('/api/status', (_req, res) => res.json(agent.getState()));
app.get('/api/config', (_req, res) => res.json(agent.config));
app.put('/api/config', async (req, res, next) => {
  try { res.json(await agent.updateConfig(req.body || {})); } catch (error) { next(error); }
});
app.get('/api/ports', async (_req, res, next) => {
  try { res.json(await agent.listPorts()); } catch (error) { next(error); }
});
app.post('/api/start', async (_req, res) => {
  await agent.start();
  res.json(agent.getState());
});
app.post('/api/stop', async (_req, res) => {
  await agent.stop();
  res.json(agent.getState());
});
app.post('/api/simulate', (req, res, next) => {
  try {
    agent.simulate(req.body && req.body.barcode);
    res.json(agent.getState());
  } catch (error) { next(error); }
});

app.use((error, _req, res, _next) => {
  res.status(400).json({ error: error.message || 'Unexpected error' });
});

const host = '127.0.0.1';
const port = 3010;
app.listen(port, host, () => {
  console.log(`Barcode Scanner Agent listening at http://${host}:${port}`);
});
