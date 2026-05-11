import React from 'react'
import { Heart, Activity, Wind, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react'
import { HRChart, PulseRawChart, MicChart } from './Charts'

function VitalBadge({ label, value, unit, normal, status }) {
  const colors = {
    normal:   'border-green-500/40 bg-green-500/10 text-green-400',
    warning:  'border-yellow-500/40 bg-yellow-500/10 text-yellow-400',
    critical: 'border-red-500/40 bg-red-500/10 text-red-400',
    inactive: 'border-slate-600 bg-slate-800 text-slate-500',
  }
  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border px-4 py-3 min-w-[90px] ${colors[status || 'inactive']}`}>
      <span className="text-[10px] font-semibold uppercase tracking-widest opacity-70 mb-1">{label}</span>
      <span className="text-2xl font-bold font-mono leading-none">
        {value ?? <span className="text-slate-600 text-lg">--</span>}
      </span>
      {value != null && <span className="text-[10px] opacity-60 mt-0.5">{unit}</span>}
      {normal && <span className="text-[9px] opacity-40 mt-1">{normal}</span>}
    </div>
  )
}

function hrStatus(v) {
  if (!v) return 'inactive'
  if (v > 120 || v < 50) return 'critical'
  if (v > 100 || v < 60) return 'warning'
  return 'normal'
}

export default function GraphsPage({ sensorData, connected }) {
  const { hr, pulseRaw, mic, cough } = sensorData
  const micStatus = mic > 2500 ? 'critical' : mic != null ? 'normal' : 'inactive'
  const irStatus  = pulseRaw != null ? 'normal' : 'inactive'
  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  return (
    <div className="min-h-full bg-slate-950 p-5 space-y-4">

      {/* ── Top Bar ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🫁</span>
          <div>
            <h2 className="text-white font-bold text-base tracking-wide">VITAL SIGNS MONITOR</h2>
            <p className="text-slate-500 text-xs tracking-widest uppercase">DigiLung · Real-time Waveform Display</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-500 text-xs font-mono">{now}</span>
          <div className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border
            ${connected ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-slate-800 text-slate-500 border-slate-700'}`}>
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 live-dot' : 'bg-slate-600'}`} />
            {connected ? 'LIVE' : 'OFFLINE'}
          </div>
        </div>
      </div>

      {/* ── Vitals Summary Bar ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-3">
        <VitalBadge label="Heart Rate" value={hr}       unit="BPM" normal="50–100 BPM" status={hrStatus(hr)} />
        <VitalBadge label="IR Signal"  value={pulseRaw} unit="raw" normal="0–4096"     status={irStatus} />
        <VitalBadge label="Mic Level"  value={mic}      unit="amp" normal="< 2500"     status={micStatus} />
        <VitalBadge label="Cough"      value={cough ? 'YES' : (mic != null ? 'NO' : null)} unit="" normal="Threshold 2500" status={cough ? 'critical' : mic != null ? 'normal' : 'inactive'} />
        <div className="ml-auto flex items-center">
          {hr || pulseRaw || mic ? (
            hr > 120 || hr < 50 || mic > 2500 ? (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-2 text-xs font-semibold">
                <AlertTriangle size={14} /> ALERT — Abnormal Reading
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl px-4 py-2 text-xs font-semibold">
                <CheckCircle size={14} /> All Vitals Normal
              </div>
            )
          ) : (
            <div className="text-slate-600 text-xs">Awaiting sensor data…</div>
          )}
        </div>
      </div>

      {/* ── Chart 1: Heart Rate ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Heart size={15} className="text-green-400" />
            <span className="text-green-400 font-bold text-sm tracking-wide">HEART RATE</span>
            <span className="text-slate-600 text-xs ml-2">ECG · Beats Per Minute</span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-600">Normal: <span className="text-yellow-500/70">50–100 BPM</span></span>
            <span className="text-slate-600">Critical: <span className="text-red-500/70">&gt;120 / &lt;50</span></span>
            {connected && <span className="text-green-500 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-400 live-dot" /> Live</span>}
          </div>
        </div>
        <div className="p-4">
          <HRChart data={sensorData} className="h-52" />
        </div>
      </div>

      {/* ── Chart 2: Pulse Raw ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Activity size={15} className="text-sky-400" />
            <span className="text-sky-400 font-bold text-sm tracking-wide">PULSE WAVEFORM</span>
            <span className="text-slate-600 text-xs ml-2">MAX30100 · IR Sensor Raw Signal</span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-600">Range: <span className="text-sky-500/70">0 – 4096</span></span>
            <span className="text-slate-600">Mid: <span className="text-sky-500/70">2048</span></span>
            {connected && <span className="text-green-500 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-400 live-dot" /> Live</span>}
          </div>
        </div>
        <div className="p-4">
          <PulseRawChart data={sensorData} className="h-52" />
        </div>
      </div>

      {/* ── Chart 3: Mic / Cough ── */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Wind size={15} className={cough ? 'text-red-400' : 'text-purple-400'} />
            <span className={`font-bold text-sm tracking-wide ${cough ? 'text-red-400' : 'text-purple-400'}`}>
              MIC / COUGH DETECTION
            </span>
            <span className="text-slate-600 text-xs ml-2">Acoustic Amplitude · Cough Threshold 2500</span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-600">Threshold: <span className="text-red-500/70">2500</span></span>
            {cough && <span className="text-red-400 font-bold flex items-center gap-1"><AlertTriangle size={11} /> COUGH DETECTED</span>}
            {connected && <span className="text-green-500 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-400 live-dot" /> Live</span>}
          </div>
        </div>
        <div className="p-4">
          <MicChart data={sensorData} className="h-52" />
        </div>
      </div>

      {/* ── Footer ── */}
      <div className="flex items-center justify-between text-slate-700 text-xs pb-2">
        <span>DigiLung Medical Systems · Waveform Display v1.0</span>
        <span>60-point rolling window · 1s interval</span>
      </div>

    </div>
  )
}
