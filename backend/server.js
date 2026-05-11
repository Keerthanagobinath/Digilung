const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb, query, run } = require('./database');
const { listPorts, connectPort, disconnectPort, analyzeHealth } = require('./serialReader');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const JWT_SECRET = 'digilung_secret_2024';
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Root route – redirect browser to the frontend
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html><html><head>
    <meta http-equiv="refresh" content="0; url=http://localhost:5173" />
    <title>DigiLung</title></head>
    <body style="font-family:sans-serif;padding:2rem;background:#1e3a5f;color:white">
      <h2>🫁 DigiLung Backend is running</h2>
      <p>Redirecting to the frontend at <a href="http://localhost:5173" style="color:#60a5fa">http://localhost:5173</a>…</p>
    </body></html>
  `);
});

// ── Auth ──────────────────────────────────────────────────────────────────────
app.post('/api/login', async (req, res) => {
  await getDb();
  const { email, password } = req.body;
  console.log('Login attempt:', email);
  const users = query('SELECT * FROM users WHERE email = ?', [email]);
  console.log('Users found:', users.length);
  const user = users[0];
  if (!user) {
    console.log('No user found for email:', email);
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const passwordMatch = bcrypt.compareSync(password, user.password);
  console.log('Password match:', passwordMatch);
  if (!passwordMatch)
    return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, email: user.email });
});

function auth(req, res, next) {
  const h = req.headers.authorization;
  if (!h) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(h.split(' ')[1], JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ── Serial Ports ──────────────────────────────────────────────────────────────
app.get('/api/ports', auth, async (req, res) => {
  const ports = await listPorts();
  res.json(ports);
});

app.post('/api/connect', auth, (req, res) => {
  const { port, baudRate } = req.body;
  try {
    connectPort(port, baudRate || 115200,
      (data) => {
        io.emit('sensorData', data);
        run('INSERT INTO sensor_data (heart_rate, pulse_raw, mic_value, cough, health_status) VALUES (?, ?, ?, ?, ?)',
          [data.hr, data.pulseRaw, data.mic, data.cough ? 1 : 0, data.status]);
      },
      (err) => io.emit('portError', { message: err })
    );
    res.json({ success: true, message: `Connected to ${port}` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/disconnect', auth, (req, res) => {
  const ok = disconnectPort();
  res.json({ success: ok });
});

// ── Patients ──────────────────────────────────────────────────────────────────
app.get('/api/patients', auth, async (req, res) => {
  await getDb();
  res.json(query('SELECT * FROM patients ORDER BY created_at DESC'));
});

app.post('/api/patients', auth, async (req, res) => {
  await getDb();
  const { patient_id, name, age, gender } = req.body;
  try {
    run('INSERT INTO patients (patient_id, name, age, gender) VALUES (?, ?, ?, ?)',
      [patient_id, name, age, gender]);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.put('/api/patients/:id', auth, async (req, res) => {
  await getDb();
  const { name, age, gender } = req.body;
  run('UPDATE patients SET name=?, age=?, gender=? WHERE id=?',
    [name, age, gender, req.params.id]);
  res.json({ success: true });
});

// ── Sensor History ────────────────────────────────────────────────────────────
app.get('/api/history', auth, async (req, res) => {
  await getDb();
  res.json(query('SELECT * FROM sensor_data ORDER BY timestamp DESC LIMIT 100'));
});

// ── AI Analysis ──────────────────────────────────────────────────────────────
app.post('/api/ai-analysis', auth, async (req, res) => {
  await getDb();
  const { hr, pulseRaw, mic, cough, status, patientId } = req.body;

  // Fetch last 50 readings for trend analysis
  const history = query('SELECT heart_rate, pulse_raw, mic_value, cough, health_status, timestamp FROM sensor_data ORDER BY timestamp DESC LIMIT 50');

  // ── Trend calculations ────────────────────────────────────────────────────
  const hrValues  = history.map(r => r.heart_rate).filter(v => v > 0);
  const micValues = history.map(r => r.mic_value).filter(v => v >= 0);
  const coughCount = history.filter(r => r.cough === 1).length;
  const criticalCount = history.filter(r => r.health_status === 'Warning' || r.health_status === 'Critical').length;

  const avgHR  = hrValues.length  ? Math.round(hrValues.reduce((a,b)=>a+b,0)  / hrValues.length)  : null;
  const maxHR  = hrValues.length  ? Math.max(...hrValues)  : null;
  const minHR  = hrValues.length  ? Math.min(...hrValues)  : null;
  const avgMic = micValues.length ? Math.round(micValues.reduce((a,b)=>a+b,0) / micValues.length) : null;

  // HR trend: compare first half vs second half
  let hrTrend = 'Stable';
  if (hrValues.length >= 10) {
    const half = Math.floor(hrValues.length / 2);
    const recent = hrValues.slice(0, half).reduce((a,b)=>a+b,0) / half;
    const older  = hrValues.slice(half).reduce((a,b)=>a+b,0)  / half;
    if (recent - older > 8)  hrTrend = 'Increasing';
    if (older - recent > 8)  hrTrend = 'Decreasing';
  }

  // ── Risk Score (0–100) ────────────────────────────────────────────────────
  let riskScore = 0;
  const riskFactors = [];
  const recommendations = [];
  const findings = [];

  // Current HR
  if (hr > 120) { riskScore += 30; riskFactors.push({ factor: 'Tachycardia', severity: 'High',   detail: `Current HR ${hr} BPM exceeds 120 BPM threshold` }); }
  else if (hr > 100) { riskScore += 15; riskFactors.push({ factor: 'Elevated Heart Rate', severity: 'Moderate', detail: `Current HR ${hr} BPM is above normal range` }); }
  else if (hr < 50 && hr > 0) { riskScore += 25; riskFactors.push({ factor: 'Bradycardia', severity: 'High', detail: `Current HR ${hr} BPM is below 50 BPM threshold` }); }
  else if (hr >= 50 && hr <= 100) { findings.push('Heart rate within normal sinus range'); }

  // Cough
  if (cough) { riskScore += 20; riskFactors.push({ factor: 'Active Cough Event', severity: 'Moderate', detail: `Mic amplitude ${mic} exceeds cough threshold (2500)` }); }
  if (coughCount > 5)  { riskScore += 15; riskFactors.push({ factor: 'Frequent Coughing', severity: 'Moderate', detail: `${coughCount} cough events detected in last 50 readings` }); }
  else if (coughCount > 0) { findings.push(`${coughCount} cough event(s) recorded in session history`); }

  // Pulse signal
  if (pulseRaw < 500 && pulseRaw > 0) { riskScore += 20; riskFactors.push({ factor: 'Weak Pulse Signal', severity: 'High', detail: `IR signal ${pulseRaw} is very low — possible poor perfusion or sensor contact` }); }
  else if (pulseRaw >= 500) { findings.push('Pulse IR signal strength is adequate'); }

  // Historical trend
  if (hrTrend === 'Increasing' && avgHR > 90) { riskScore += 10; riskFactors.push({ factor: 'Rising HR Trend', severity: 'Low', detail: `Heart rate trending upward over session (avg ${avgHR} BPM)` }); }
  if (criticalCount > 10) { riskScore += 10; riskFactors.push({ factor: 'Repeated Abnormal Readings', severity: 'Moderate', detail: `${criticalCount} warning/critical events in last 50 readings` }); }

  riskScore = Math.min(riskScore, 100);

  // ── Risk Level ────────────────────────────────────────────────────────────
  let riskLevel, riskColor;
  if (riskScore >= 60)      { riskLevel = 'High Risk';     riskColor = 'red'; }
  else if (riskScore >= 30) { riskLevel = 'Moderate Risk'; riskColor = 'yellow'; }
  else if (riskScore > 0)   { riskLevel = 'Low Risk';      riskColor = 'blue'; }
  else                      { riskLevel = 'Normal';         riskColor = 'green'; }

  // ── Recommendations ───────────────────────────────────────────────────────
  if (hr > 120)        recommendations.push({ priority: 'Urgent',   text: 'Immediate clinical evaluation recommended for tachycardia' });
  if (hr < 50 && hr > 0) recommendations.push({ priority: 'Urgent', text: 'Evaluate for bradycardia — consider ECG referral' });
  if (coughCount > 5)  recommendations.push({ priority: 'High',     text: 'Persistent cough detected — consider chest X-ray or spirometry' });
  if (cough)           recommendations.push({ priority: 'High',     text: 'Active cough event — monitor for respiratory distress' });
  if (pulseRaw < 500 && pulseRaw > 0) recommendations.push({ priority: 'High', text: 'Weak perfusion signal — check sensor placement and peripheral circulation' });
  if (hrTrend === 'Increasing') recommendations.push({ priority: 'Moderate', text: 'Monitor heart rate trend — consider stress or activity factors' });
  if (riskScore === 0) recommendations.push({ priority: 'Routine',  text: 'Continue routine monitoring — all vitals within normal parameters' });

  // ── Lung Health Assessment ────────────────────────────────────────────────
  let lungAssessment;
  if (coughCount > 10 && hr > 100)     lungAssessment = { label: 'Possible Respiratory Distress', detail: 'Combination of elevated HR and frequent coughing may indicate respiratory compromise. Further evaluation advised.' };
  else if (coughCount > 5)             lungAssessment = { label: 'Possible Airway Irritation',    detail: 'Repeated cough events suggest possible airway irritation, infection, or obstructive pattern.' };
  else if (pulseRaw < 500 && pulseRaw > 0) lungAssessment = { label: 'Reduced Peripheral Perfusion', detail: 'Low IR signal may indicate reduced peripheral blood flow. Ensure proper sensor contact.' };
  else if (riskScore === 0)            lungAssessment = { label: 'No Acute Lung Concerns',        detail: 'Current readings do not indicate acute respiratory or cardiac abnormalities.' };
  else                                 lungAssessment = { label: 'Mild Abnormalities Noted',      detail: 'Some parameters outside normal range. Continue monitoring and review trends.' };

  const result = {
    riskScore,
    riskLevel,
    riskColor,
    riskFactors,
    recommendations,
    findings,
    lungAssessment,
    trends: { avgHR, maxHR, minHR, avgMic, hrTrend, coughCount, criticalCount, totalReadings: history.length },
    generatedAt: new Date().toISOString(),
    saved: false
  };

  // Save to database if patientId provided
  if (patientId) {
    try {
      console.log('Saving AI analysis for patient:', patientId);
      run(`INSERT INTO ai_analysis (
        patient_id, risk_score, risk_level, risk_color,
        lung_assessment_label, lung_assessment_detail,
        risk_factors, recommendations, findings, trends, sensor_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        patientId, riskScore, riskLevel, riskColor,
        lungAssessment.label, lungAssessment.detail,
        JSON.stringify(riskFactors), JSON.stringify(recommendations),
        JSON.stringify(findings), JSON.stringify({ avgHR, maxHR, minHR, avgMic, hrTrend, coughCount, criticalCount, totalReadings: history.length }),
        JSON.stringify({ hr, pulseRaw, mic, cough, status })
      ]);
      result.saved = true;
      console.log('AI analysis saved successfully');
    } catch (e) {
      console.error('Failed to save AI analysis:', e);
      result.saved = false;
    }
  }

  res.json(result);
});

// Get AI analysis history for a patient
app.get('/api/ai-analysis/:patientId', auth, async (req, res) => {
  await getDb();
  console.log('Fetching AI analyses for patient:', req.params.patientId);
  const analyses = query(`
    SELECT a.*, p.name, p.patient_id as pid
    FROM ai_analysis a
    LEFT JOIN patients p ON a.patient_id = p.patient_id
    WHERE a.patient_id = ?
    ORDER BY a.created_at DESC
  `, [req.params.patientId]);
  
  console.log('Found analyses:', analyses.length);
  
  // Parse JSON fields
  const parsed = analyses.map(a => ({
    ...a,
    riskFactors: JSON.parse(a.risk_factors || '[]'),
    recommendations: JSON.parse(a.recommendations || '[]'),
    findings: JSON.parse(a.findings || '[]'),
    trends: JSON.parse(a.trends || '{}'),
    sensorData: JSON.parse(a.sensor_data || '{}'),
  }));
  
  res.json(parsed);
});

// Debug endpoint to check all AI analyses
app.get('/api/debug/ai-analyses', auth, async (req, res) => {
  await getDb();
  const analyses = query('SELECT * FROM ai_analysis ORDER BY created_at DESC');
  res.json({ count: analyses.length, analyses });
});

// ── Demo mode ─────────────────────────────────────────────────────────────────
app.post('/api/demo', auth, (req, res) => {
  let t = 0;
  const interval = setInterval(() => {
    const hr       = Math.round(70 + Math.sin(t / 5) * 15 + Math.random() * 5);
    const pulseRaw = Math.round(1800 + Math.sin(t * 0.8) * 600 + Math.random() * 200);
    const mic      = Math.round(800 + Math.random() * 400 + (t % 15 === 0 ? 2000 : 0)); // spike every 15s
    const noFinger = false;
    const cough    = mic > 2500;
    const { status, alerts } = analyzeHealth(hr, pulseRaw, mic, noFinger);
    const payload = { hr, pulseRaw, mic, noFinger, cough, status, alerts, timestamp: new Date().toISOString() };
    io.emit('sensorData', payload);
    run('INSERT INTO sensor_data (heart_rate, pulse_raw, mic_value, cough, health_status) VALUES (?, ?, ?, ?, ?)',
      [hr, pulseRaw, mic, cough ? 1 : 0, status]);
    t++;
    if (t > 300) clearInterval(interval);
  }, 1000);
  res.json({ success: true, message: 'Demo mode started (300s)' });
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
});

// Init DB then start server
getDb().then(() => {
  server.listen(PORT, () => console.log(`DigiLung backend running on http://localhost:${PORT}`));
});
