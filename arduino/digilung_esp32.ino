/*
 * ============================================================
 *  DigiLung ESP32 Firmware
 *  Sensors:
 *    - MAX30102  → Heart Rate (via SparkFun MAX3010x library)
 *    - Pulse Sensor (analog) → GPIO 35
 *    - Microphone (analog)   → GPIO 34
 *
 *  Serial Output Format (115200 baud):
 *    BPM: 78 | PulseRaw: 2048 | Mic: 1200
 *    BPM: 78 | PulseRaw: 2048 | Mic: 2900 | Cough Detected
 *    BPM: 0  | PulseRaw: 2048 | Mic: 1100 | No Finger
 *
 *  Required Libraries (install via Arduino Library Manager):
 *    - SparkFun MAX3010x Pulse and Proximity Sensor Library
 *      (by SparkFun Electronics)
 *
 *  Wiring:
 *    MAX30102  VIN  → 3.3V
 *    MAX30102  GND  → GND
 *    MAX30102  SDA  → GPIO 21
 *    MAX30102  SCL  → GPIO 22
 *    Pulse Sensor OUT → GPIO 35
 *    Pulse Sensor VCC → 3.3V
 *    Pulse Sensor GND → GND
 *    Microphone  OUT  → GPIO 34
 *    Microphone  VCC  → 3.3V
 *    Microphone  GND  → GND
 * ============================================================
 */

#include <Wire.h>
#include "MAX30105.h"
#include "heartRate.h"

MAX30105 particleSensor;

// ── Pin Definitions ───────────────────────────────────────
#define PULSE_PIN     35
#define MIC_PIN       34
#define COUGH_THRESH  2500   // Mic ADC value above this = cough
#define IR_THRESHOLD  50000  // IR value below this = no finger

// ── Heart Rate Averaging ──────────────────────────────────
const byte RATE_SIZE = 4;
byte   rates[RATE_SIZE];
byte   rateSpot    = 0;
long   lastBeat    = 0;
float  beatsPerMinute = 0;
int    beatAvg     = 0;

// ── Timing ────────────────────────────────────────────────
unsigned long lastPrint = 0;
const unsigned long PRINT_INTERVAL = 200; // ms between serial prints

void setup() {
  Serial.begin(115200);

  // ESP32 ADC setup
  analogReadResolution(12);        // 0–4095
  analogSetAttenuation(ADC_11db);  // full 0–3.3V range

  Serial.println("DigiLung ESP32 Starting...");

  // MAX30102 init
  if (!particleSensor.begin(Wire, I2C_SPEED_FAST)) {
    Serial.println("ERROR: MAX30102 not found. Check wiring!");
    while (1) delay(1000);
  }

  particleSensor.setup();
  particleSensor.setPulseAmplitudeRed(0x0A);
  particleSensor.setPulseAmplitudeGreen(0);

  Serial.println("MAX30102 ready. Streaming data...");
}

void loop() {
  // ── MAX30102 Heart Rate ──────────────────────────────────
  long irValue = particleSensor.getIR();

  if (checkForBeat(irValue)) {
    long delta = millis() - lastBeat;
    lastBeat = millis();
    beatsPerMinute = 60.0 / (delta / 1000.0);

    if (beatsPerMinute > 20 && beatsPerMinute < 255) {
      rates[rateSpot++] = (byte)beatsPerMinute;
      rateSpot %= RATE_SIZE;

      beatAvg = 0;
      for (byte x = 0; x < RATE_SIZE; x++)
        beatAvg += rates[x];
      beatAvg /= RATE_SIZE;
    }
  }

  // ── Analog Sensors ──────────────────────────────────────
  int pulseValue = analogRead(PULSE_PIN);
  int micValue   = analogRead(MIC_PIN);

  // ── Serial Output at fixed interval ─────────────────────
  if (millis() - lastPrint >= PRINT_INTERVAL) {
    lastPrint = millis();

    // Build output line
    Serial.print("BPM: ");
    Serial.print(beatAvg);

    Serial.print(" | PulseRaw: ");
    Serial.print(pulseValue);

    Serial.print(" | Mic: ");
    Serial.print(micValue);

    // Flags — backend parser detects these with regex
    if (irValue < IR_THRESHOLD) {
      Serial.print(" | No Finger");
    }

    if (micValue > COUGH_THRESH) {
      Serial.print(" | Cough Detected");
    }

    Serial.println(); // REQUIRED — backend uses newline as delimiter
  }
}
