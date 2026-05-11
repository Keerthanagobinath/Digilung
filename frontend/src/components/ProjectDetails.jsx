import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity, Heart, Wind, Cpu, Users, TrendingUp,
  Wifi, Database, Shield, ArrowRight, Zap
} from 'lucide-react'

export default function ProjectDetails() {
  const navigate = useNavigate()

  const features = [
    { icon: Heart,      color: 'text-red-500',    bg: 'bg-red-50',    title: 'Heart Rate Monitoring',   desc: 'Real-time BPM tracking via MAX30100 pulse oximeter' },
    { icon: Activity,   color: 'text-emerald-500', bg: 'bg-emerald-50',title: 'Pulse Raw Signal',         desc: 'Continuous IR sensor waveform visualization' },
    { icon: Wind,       color: 'text-purple-500',  bg: 'bg-purple-50', title: 'Cough Detection',          desc: 'Microphone-based cough event detection (Mic > 2500)' },
    { icon: TrendingUp, color: 'text-blue-500',    bg: 'bg-blue-50',   title: 'AI Health Analysis',       desc: 'Rule-based lung health status: Normal / Warning / Critical' },
    { icon: Users,      color: 'text-orange-500',  bg: 'bg-orange-50', title: 'Patient Management',       desc: 'Register and manage patient records with SQLite' },
    { icon: Wifi,       color: 'text-cyan-500',    bg: 'bg-cyan-50',   title: 'Live WebSocket Streaming', desc: 'Real-time data via Socket.io from ESP32 device' },
    { icon: Database,   color: 'text-slate-500',   bg: 'bg-slate-50',  title: 'Sensor History',           desc: 'View and review last 100 sensor readings' },
    { icon: Shield,     color: 'text-green-500',   bg: 'bg-green-50',  title: 'JWT Authentication',       desc: 'Secure clinician login with token-based auth' },
  ]

  const stack = [
    { label: 'Frontend',  value: 'React + Vite + Tailwind CSS' },
    { label: 'Backend',   value: 'Node.js + Express + Socket.io' },
    { label: 'Database',  value: 'SQLite (via better-sqlite3)' },
    { label: 'Hardware',  value: 'ESP32 + MAX30100 + Pulse Sensor' },
    { label: 'Auth',      value: 'JWT (JSON Web Token)' },
    { label: 'Charts',    value: 'Chart.js + react-chartjs-2' },
  ]

  const healthRules = [
    { condition: 'Heart Rate 50–100 BPM', status: 'Normal',   color: 'text-green-600',  dot: 'bg-green-500' },
    { condition: 'Heart Rate > 100 BPM',  status: 'Warning',  color: 'text-yellow-600', dot: 'bg-yellow-500' },
    { condition: 'Heart Rate > 120 BPM',  status: 'Critical', color: 'text-red-600',    dot: 'bg-red-500' },
    { condition: 'Heart Rate < 50 BPM',   status: 'Critical', color: 'text-red-600',    dot: 'bg-red-500' },
    { condition: 'Mic Level > 2500',       status: 'Cough',    color: 'text-purple-600', dot: 'bg-purple-500' },
    { condition: 'No finger on sensor',    status: 'No Finger',color: 'text-slate-500',  dot: 'bg-slate-400' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-600">
      {/* Top Nav */}
      <header className="flex items-center justify-between px-8 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <span className="text-4xl">🫁</span>
          <div>
            <h1 className="text-white font-bold text-xl leading-tight">DigiLung</h1>
            <p className="text-blue-300 text-xs">Digital Low Cost Lung Screener</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 bg-white text-blue-700 font-semibold px-5 py-2.5 rounded-xl hover:bg-blue-50 transition-colors shadow-lg"
        >
          Go to Dashboard <ArrowRight size={16} />
        </button>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">

        {/* Hero */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 bg-white/10 text-blue-200 text-xs font-semibold px-4 py-1.5 rounded-full border border-white/20">
            <Zap size={12} /> Real-time Lung Health Monitoring System
          </div>
          <h2 className="text-4xl font-bold text-white">About This Project</h2>
          <p className="text-blue-200 text-base max-w-2xl mx-auto">
            DigiLung is a low-cost, real-time lung health screening system built with an ESP32 microcontroller,
            MAX30100 pulse oximeter, and a web-based dashboard for clinicians.
          </p>
        </div>

        {/* Tech Stack */}
        <div className="bg-white/10 backdrop-blur rounded-2xl p-6 border border-white/20">
          <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
            <Cpu size={18} className="text-blue-300" /> Technology Stack
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {stack.map(({ label, value }) => (
              <div key={label} className="bg-white/10 rounded-xl px-4 py-3">
                <p className="text-blue-300 text-xs font-semibold uppercase tracking-wide">{label}</p>
                <p className="text-white text-sm font-medium mt-0.5">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Features */}
        <div>
          <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
            <Activity size={18} className="text-blue-300" /> Key Features
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {features.map(({ icon: Icon, color, bg, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-4 flex items-start gap-4 shadow-md">
                <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
                  <Icon size={18} className={color} />
                </div>
                <div>
                  <p className="font-semibold text-slate-800 text-sm">{title}</p>
                  <p className="text-slate-500 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Health Rules */}
        <div className="bg-white rounded-2xl p-6 shadow-md">
          <h3 className="font-bold text-slate-800 text-lg mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-blue-600" /> AI Health Analysis Rules
          </h3>
          <div className="space-y-2">
            {healthRules.map(({ condition, status, color, dot }) => (
              <div key={condition} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <span className="text-slate-600 text-sm">{condition}</span>
                <span className={`flex items-center gap-1.5 text-sm font-semibold ${color}`}>
                  <span className={`w-2 h-2 rounded-full ${dot}`} /> {status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Hardware Wiring */}
        <div className="bg-white/10 backdrop-blur rounded-2xl p-6 border border-white/20">
          <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
            <Cpu size={18} className="text-blue-300" /> Hardware Wiring (ESP32)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-blue-300 text-xs font-semibold uppercase tracking-wide mb-2">MAX30100 Sensor</p>
              {[['VIN','3.3V'],['GND','GND'],['SDA','GPIO 21'],['SCL','GPIO 22']].map(([pin, esp]) => (
                <div key={pin} className="flex justify-between text-sm py-1 border-b border-white/10">
                  <span className="text-blue-200">{pin}</span>
                  <span className="text-white font-medium">{esp}</span>
                </div>
              ))}
            </div>
            <div>
              <p className="text-blue-300 text-xs font-semibold uppercase tracking-wide mb-2">Pulse Sensor</p>
              {[['VCC','3.3V'],['GND','GND'],['Signal','GPIO 34']].map(([pin, esp]) => (
                <div key={pin} className="flex justify-between text-sm py-1 border-b border-white/10">
                  <span className="text-blue-200">{pin}</span>
                  <span className="text-white font-medium">{esp}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center pb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-2 bg-white text-blue-700 font-bold px-8 py-3.5 rounded-2xl hover:bg-blue-50 transition-colors shadow-xl text-base"
          >
            Open Dashboard <ArrowRight size={18} />
          </button>
          <p className="text-blue-300 text-xs mt-3">© 2024 DigiLung Medical Systems · All rights reserved</p>
        </div>

      </div>
    </div>
  )
}
