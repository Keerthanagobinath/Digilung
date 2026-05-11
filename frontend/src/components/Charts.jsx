import React, { useState, useEffect } from 'react'
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  Tooltip, Filler, Legend
} from 'chart.js'
import annotationPlugin from 'chartjs-plugin-annotation'
import { Line } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler, Legend, annotationPlugin)

const MAX_POINTS = 60

function useBuffer(getValue, data) {
  const [buf, setBuf] = useState([])
  useEffect(() => {
    const val = getValue(data)
    if (val === undefined || val === null) return
    setBuf(prev => {
      const next = [...prev, val]
      return next.length > MAX_POINTS ? next.slice(-MAX_POINTS) : next
    })
  }, [data])
  return buf
}

function makeLabels(len) {
  return Array.from({ length: len }, (_, i) => {
    const s = len - 1 - i
    return s === 0 ? 'Now' : s % 10 === 0 ? `-${s}s` : ''
  })
}

// ── HR Chart — ECG style dark green on black ──────────────────────────────────
export function HRChart({ data, className = 'h-40' }) {
  const buf = useBuffer(d => d.hr, data)
  const latest = buf[buf.length - 1] ?? null

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    layout: { padding: { top: 8, right: 16, bottom: 4, left: 8 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        titleColor: '#94a3b8',
        bodyColor: '#f8fafc',
        borderColor: '#22c55e',
        borderWidth: 1,
        callbacks: { label: ctx => ` ${ctx.parsed.y} BPM` }
      },
      annotation: {
        annotations: {
          normalHigh: {
            type: 'line', yMin: 100, yMax: 100,
            borderColor: 'rgba(234,179,8,0.5)', borderWidth: 1,
            borderDash: [4, 4],
            label: { display: true, content: '100', position: 'end', color: 'rgba(234,179,8,0.8)', font: { size: 9 }, backgroundColor: 'transparent', padding: 0 }
          },
          normalLow: {
            type: 'line', yMin: 50, yMax: 50,
            borderColor: 'rgba(234,179,8,0.5)', borderWidth: 1,
            borderDash: [4, 4],
            label: { display: true, content: '50', position: 'end', color: 'rgba(234,179,8,0.8)', font: { size: 9 }, backgroundColor: 'transparent', padding: 0 }
          },
          normalBand: {
            type: 'box', yMin: 50, yMax: 100,
            backgroundColor: 'rgba(34,197,94,0.04)',
            borderWidth: 0,
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        grid: { color: 'rgba(255,255,255,0.05)', drawBorder: false },
        ticks: { color: '#475569', font: { size: 9 }, maxRotation: 0, autoSkip: false,
          callback: (_, i) => makeLabels(buf.length)[i] || ''
        }
      },
      y: {
        min: 20, max: 200,
        grid: { color: 'rgba(255,255,255,0.07)', drawBorder: false },
        ticks: { color: '#64748b', font: { size: 9 }, stepSize: 40,
          callback: v => `${v}`
        },
        title: { display: true, text: 'BPM', color: '#475569', font: { size: 9 } }
      }
    }
  }

  const chartData = {
    labels: makeLabels(buf.length),
    datasets: [{
      data: buf,
      borderColor: '#22c55e',
      backgroundColor: 'rgba(34,197,94,0.08)',
      borderWidth: 2,
      pointRadius: buf.map((_, i) => i === buf.length - 1 ? 4 : 0),
      pointBackgroundColor: '#22c55e',
      pointBorderColor: '#fff',
      pointBorderWidth: 1.5,
      tension: 0.3,
      fill: true,
    }]
  }

  return (
    <div className={`relative bg-slate-900 rounded-xl overflow-hidden ${className}`}>
      {/* Scanline overlay */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px)' }} />
      {latest !== null && (
        <div className="absolute top-2 left-3 z-10 flex items-baseline gap-1">
          <span className="text-green-400 font-bold text-xl font-mono">{latest}</span>
          <span className="text-green-600 text-xs">BPM</span>
        </div>
      )}
      <Line data={chartData} options={options} />
    </div>
  )
}

// ── Pulse Raw Chart — blue waveform ───────────────────────────────────────────
export function PulseRawChart({ data, className = 'h-40' }) {
  const buf = useBuffer(d => d.pulseRaw, data)
  const latest = buf[buf.length - 1] ?? null

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    layout: { padding: { top: 8, right: 16, bottom: 4, left: 8 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        titleColor: '#94a3b8',
        bodyColor: '#f8fafc',
        borderColor: '#38bdf8',
        borderWidth: 1,
        callbacks: { label: ctx => ` IR: ${ctx.parsed.y}` }
      },
      annotation: {
        annotations: {
          midLine: {
            type: 'line', yMin: 2048, yMax: 2048,
            borderColor: 'rgba(56,189,248,0.3)', borderWidth: 1, borderDash: [4, 4],
            label: { display: true, content: 'Mid', position: 'end', color: 'rgba(56,189,248,0.6)', font: { size: 9 }, backgroundColor: 'transparent', padding: 0 }
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        grid: { color: 'rgba(255,255,255,0.05)', drawBorder: false },
        ticks: { color: '#475569', font: { size: 9 }, maxRotation: 0, autoSkip: false,
          callback: (_, i) => makeLabels(buf.length)[i] || ''
        }
      },
      y: {
        min: 0, max: 4096,
        grid: { color: 'rgba(255,255,255,0.07)', drawBorder: false },
        ticks: { color: '#64748b', font: { size: 9 }, stepSize: 1024,
          callback: v => v >= 1000 ? `${(v/1000).toFixed(1)}k` : `${v}`
        },
        title: { display: true, text: 'IR', color: '#475569', font: { size: 9 } }
      }
    }
  }

  const chartData = {
    labels: makeLabels(buf.length),
    datasets: [{
      data: buf,
      borderColor: '#38bdf8',
      backgroundColor: 'rgba(56,189,248,0.07)',
      borderWidth: 2,
      pointRadius: buf.map((_, i) => i === buf.length - 1 ? 4 : 0),
      pointBackgroundColor: '#38bdf8',
      pointBorderColor: '#fff',
      pointBorderWidth: 1.5,
      tension: 0.3,
      fill: true,
    }]
  }

  return (
    <div className={`relative bg-slate-900 rounded-xl overflow-hidden ${className}`}>
      <div className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px)' }} />
      {latest !== null && (
        <div className="absolute top-2 left-3 z-10 flex items-baseline gap-1">
          <span className="text-sky-400 font-bold text-xl font-mono">{latest}</span>
          <span className="text-sky-600 text-xs">IR</span>
        </div>
      )}
      <Line data={chartData} options={options} />
    </div>
  )
}

// ── Mic / Cough Chart — purple with cough threshold line ──────────────────────
export function MicChart({ data, className = 'h-40' }) {
  const buf = useBuffer(d => d.mic, data)
  const latest = buf[buf.length - 1] ?? null
  const isCough = latest > 2500

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    layout: { padding: { top: 8, right: 16, bottom: 4, left: 8 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        titleColor: '#94a3b8',
        bodyColor: '#f8fafc',
        borderColor: '#a855f7',
        borderWidth: 1,
        callbacks: { label: ctx => ` Mic: ${ctx.parsed.y}` }
      },
      annotation: {
        annotations: {
          coughLine: {
            type: 'line', yMin: 2500, yMax: 2500,
            borderColor: 'rgba(239,68,68,0.7)', borderWidth: 1.5, borderDash: [5, 4],
            label: { display: true, content: 'Cough ⚠', position: 'end', color: 'rgba(239,68,68,0.9)', font: { size: 9, weight: 'bold' }, backgroundColor: 'transparent', padding: 0 }
          },
          coughZone: {
            type: 'box', yMin: 2500, yMax: 4096,
            backgroundColor: 'rgba(239,68,68,0.04)',
            borderWidth: 0,
          }
        }
      }
    },
    scales: {
      x: {
        display: true,
        grid: { color: 'rgba(255,255,255,0.05)', drawBorder: false },
        ticks: { color: '#475569', font: { size: 9 }, maxRotation: 0, autoSkip: false,
          callback: (_, i) => makeLabels(buf.length)[i] || ''
        }
      },
      y: {
        min: 0, max: 4096,
        grid: { color: 'rgba(255,255,255,0.07)', drawBorder: false },
        ticks: { color: '#64748b', font: { size: 9 }, stepSize: 1024,
          callback: v => v >= 1000 ? `${(v/1000).toFixed(1)}k` : `${v}`
        },
        title: { display: true, text: 'Amp', color: '#475569', font: { size: 9 } }
      }
    }
  }

  const chartData = {
    labels: makeLabels(buf.length),
    datasets: [{
      data: buf,
      borderColor: isCough ? '#ef4444' : '#a855f7',
      backgroundColor: isCough ? 'rgba(239,68,68,0.08)' : 'rgba(168,85,247,0.07)',
      borderWidth: 2,
      pointRadius: buf.map((_, i) => i === buf.length - 1 ? 4 : 0),
      pointBackgroundColor: isCough ? '#ef4444' : '#a855f7',
      pointBorderColor: '#fff',
      pointBorderWidth: 1.5,
      tension: 0.3,
      fill: true,
    }]
  }

  return (
    <div className={`relative bg-slate-900 rounded-xl overflow-hidden ${className}`}>
      <div className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px)' }} />
      {latest !== null && (
        <div className="absolute top-2 left-3 z-10 flex items-baseline gap-1">
          <span className={`font-bold text-xl font-mono ${isCough ? 'text-red-400' : 'text-purple-400'}`}>{latest}</span>
          <span className={`text-xs ${isCough ? 'text-red-500' : 'text-purple-600'}`}>{isCough ? '🔴 COUGH' : 'Mic'}</span>
        </div>
      )}
      <Line data={chartData} options={options} />
    </div>
  )
}
