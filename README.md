# 🫁 DigiLung – Digital Low Cost Lung Screener

A professional real-time healthcare dashboard that monitors lung health using an ESP32 with MAX30100 pulse oximeter and pulse sensor.

---

## 📁 Project Structure

```
digilung/
├── backend/
│   ├── server.js          # Express + Socket.io server
│   ├── serialReader.js    # SerialPort COM reader + health analysis
│   ├── database.js        # SQLite schema + seed
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.jsx      # Auth page
│   │   │   ├── Dashboard.jsx  # Main monitoring dashboard
│   │   │   └── Charts.jsx     # Real-time Chart.js graphs
│   │   ├── main.jsx
│   │   └── index.css
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
├── arduino/
│   └── digilung_esp32.ino # ESP32 firmware
├── install.bat
├── start.bat
└── README.md
```

---

## ⚙️ Prerequisites

- **Node.js** v18+ → https://nodejs.org
- **Arduino IDE** → https://www.arduino.cc/en/software
- **ESP32 board** with MAX30100 + Pulse Sensor

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
# Double-click install.bat  OR run manually:
cd backend && npm install
cd ../frontend && npm install
```

### 2. Flash ESP32
1. Open `arduino/digilung_esp32.ino` in Arduino IDE
2. Install library: **MAX30100lib** by OXullo (Library Manager)
3. Select board: **ESP32 Dev Module**
4. Upload the sketch
5. Open Serial Monitor at **115200 baud** to verify output:
   ```
   HR:78,SpO2:97,Pulse:1
   ```

### 3. Start the Application
```bash
# Double-click start.bat  OR run manually:
# Terminal 1:
cd backend && npm start

# Terminal 2:
cd frontend && npm run dev
```

### 4. Open Browser
```
http://localhost:5173
```

**Default Login:**
- Email: `admin@digilung.com`
- Password: `admin123`

---

## 🔌 Connecting ESP32

1. Plug ESP32 via USB
2. Go to Dashboard → **ESP32 Device** panel
3. Click **Refresh** to list COM ports
4. Select your port (e.g., `COM3` or `/dev/ttyUSB0`)
5. Click **Connect**

> **No hardware?** Click **Demo** to stream simulated sensor data.

---

## 📡 Serial Data Format

ESP32 sends one line per second:
```
HR:78,SpO2:97,Pulse:1
```

| Field | Description         | Range   |
|-------|---------------------|---------|
| HR    | Heart Rate (BPM)    | 0–220   |
| SpO2  | Oxygen Saturation % | 0–100   |
| Pulse | Pulse signal (0/1)  | 0 or 1  |

---

## 🧠 AI Health Analysis Rules

| Condition         | Status   |
|-------------------|----------|
| SpO₂ ≥ 95%        | Normal   |
| SpO₂ 90–94%       | Warning  |
| SpO₂ < 90%        | Critical |
| Heart Rate > 120  | Risk Alert |
| Heart Rate < 50   | Low Pulse Alert |

---

## 🗄️ Database Schema (SQLite)

```sql
-- Patients
CREATE TABLE patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  age INTEGER,
  gender TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Sensor readings
CREATE TABLE sensor_data (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  heart_rate INTEGER,
  spo2 INTEGER,
  pulse INTEGER,
  health_status TEXT
);
```

---

## 🔌 Hardware Wiring

### MAX30100
| MAX30100 Pin | ESP32 Pin |
|-------------|-----------|
| VIN         | 3.3V      |
| GND         | GND       |
| SDA         | GPIO 21   |
| SCL         | GPIO 22   |

### Pulse Sensor
| Pulse Sensor | ESP32 Pin |
|-------------|-----------|
| VCC         | 3.3V      |
| GND         | GND       |
| Signal      | GPIO 34   |

---

## 🌐 API Endpoints

| Method | Endpoint         | Description              |
|--------|-----------------|--------------------------|
| POST   | /api/login       | Authenticate user        |
| GET    | /api/ports       | List available COM ports |
| POST   | /api/connect     | Connect to COM port      |
| POST   | /api/disconnect  | Disconnect COM port      |
| POST   | /api/demo        | Start demo mode          |
| GET    | /api/patients    | List all patients        |
| POST   | /api/patients    | Add new patient          |
| GET    | /api/history     | Last 100 sensor readings |

---

## 🎨 Features

- ✅ Professional medical UI (blue/white healthcare theme)
- ✅ Real-time SpO₂, Heart Rate, Pulse charts (Chart.js)
- ✅ WebSocket streaming via Socket.io
- ✅ ESP32 COM port connection panel
- ✅ Patient information management (SQLite)
- ✅ AI rule-based health analysis
- ✅ Alert banner for abnormal values
- ✅ Demo mode (no hardware needed)
- ✅ JWT authentication
- ✅ Responsive sidebar layout
- ✅ Live data indicator
