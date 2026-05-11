const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

let activePort = null;
let activeParser = null;

function analyzeHealth(hr, pulseRaw, mic, noFinger) {
  const alerts = [];
  let status = 'Normal';

  if (noFinger) {
    return { status: 'No Finger', alerts: ['Place finger on sensor'] };
  }

  if (hr > 120) {
    status = 'Warning';
    alerts.push('High Heart Rate Risk');
  } else if (hr < 50 && hr > 0) {
    status = 'Warning';
    alerts.push('Low Pulse Alert');
  }

  if (mic > 2500) {
    if (status === 'Normal') status = 'Warning';
    alerts.push('Cough Detected');
  }

  if (pulseRaw < 500 && !noFinger) {
    if (status === 'Normal') status = 'Warning';
    alerts.push('Weak Pulse Signal');
  }

  return { status, alerts };
}

// Parses: "BPM: 78 | PulseRaw: 2048 | Mic: 1200 | Cough Detected"
function parseSerialLine(line) {
  const result = { hr: 0, pulseRaw: 0, mic: 0, noFinger: false, cough: false };

  const bpm      = line.match(/BPM:\s*(\d+)/);
  const pulse    = line.match(/PulseRaw:\s*(\d+)/);
  const mic      = line.match(/Mic:\s*(\d+)/);

  if (bpm)   result.hr       = parseInt(bpm[1]);
  if (pulse) result.pulseRaw = parseInt(pulse[1]);
  if (mic)   result.mic      = parseInt(mic[1]);

  result.noFinger = /No Finger/i.test(line);
  result.cough    = /Cough Detected/i.test(line);

  return result;
}

async function listPorts() {
  const ports = await SerialPort.list();
  return ports.map(p => ({ path: p.path, manufacturer: p.manufacturer || 'Unknown' }));
}

function connectPort(portPath, baudRate = 115200, onData, onError) {
  if (activePort && activePort.isOpen) {
    activePort.close();
  }

  activePort = new SerialPort({ path: portPath, baudRate });
  activeParser = activePort.pipe(new ReadlineParser({ delimiter: '\n' }));

  activeParser.on('data', line => {
    const parsed = parseSerialLine(line);
    const { hr, pulseRaw, mic, noFinger, cough } = parsed;
    const { status, alerts } = analyzeHealth(hr, pulseRaw, mic, noFinger);
    onData({ hr, pulseRaw, mic, noFinger, cough, status, alerts, timestamp: new Date().toISOString() });
  });

  activePort.on('error', err => onError && onError(err.message));
  activePort.on('close', () => onError && onError('Port closed'));

  return activePort;
}

function disconnectPort() {
  if (activePort && activePort.isOpen) {
    activePort.close();
    activePort = null;
    activeParser = null;
    return true;
  }
  return false;
}

module.exports = { listPorts, connectPort, disconnectPort, analyzeHealth };
