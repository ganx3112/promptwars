/*
 * NavIC-Guard Chennai — ESP32 Hardware Telemetry Beacon
 * -----------------------------------------------------
 * Reads NMEA / NavIC GNSS sentences from an IRNSS/GNSS receiver over UART2
 * using TinyGPS++ and streams live coordinates over Wi-Fi to POST /api/telemetry.
 *
 * Required Arduino Libraries:
 *   - WiFi (built-in ESP32 core)
 *   - HTTPClient (built-in ESP32 core)
 *   - TinyGPSPlus by Mikal Hart (install via Arduino Library Manager)
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <TinyGPSPlus.h>

// Wi-Fi credentials (replace before flashing)
const char* WIFI_SSID = "YOUR_CHENNAI_FIELD_WIFI";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// NavIC-Guard backend telemetry endpoint & device authentication key
const char* TELEMETRY_ENDPOINT = "http://192.168.1.100:5000/api/telemetry";
const char* TELEMETRY_API_KEY = "navic-dev-telemetry-key-2026";

// Rescue unit metadata
const char* UNIT_ID = "esp32-navic-sar-01";
const char* UNIT_NAME = "ESP32 NavIC Rescue Beacon-01";
const char* SECTOR_NAME = "Velachery Bypass";
const char* UNIT_STATUS = "Deployed";

// UART2 pins connected to NavIC / NMEA GNSS module (TX -> GPIO16, RX -> GPIO17)
static const int GPS_RX_PIN = 16;
static const int GPS_TX_PIN = 17;
static const uint32_t GPS_BAUD = 9600;
static const unsigned long SEND_INTERVAL_MS = 3000;

TinyGPSPlus gps;
HardwareSerial gnssSerial(2);
unsigned long lastSendMs = 0;

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  Serial.print("[WiFi] Connecting to ");
  Serial.println(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 15000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("[WiFi] Connected. IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("[WiFi] Connection timeout; will retry.");
  }
}

void sendTelemetryPacket(double lat, double lng) {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
    if (WiFi.status() != WL_CONNECTED) return;
  }

  HTTPClient http;
  http.begin(TELEMETRY_ENDPOINT);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-telemetry-key", TELEMETRY_API_KEY);

  // Build compact JSON payload matching POST /api/telemetry schema
  String payload = "{";
  payload += "\"unit_id\":\"" + String(UNIT_ID) + "\",";
  payload += "\"unit_name\":\"" + String(UNIT_NAME) + "\",";
  payload += "\"sector\":\"" + String(SECTOR_NAME) + "\",";
  payload += "\"lat\":" + String(lat, 6) + ",";
  payload += "\"lng\":" + String(lng, 6) + ",";
  payload += "\"status\":\"" + String(UNIT_STATUS) + "\"";
  payload += "}";

  int httpCode = http.POST(payload);
  String response = http.getString();

  Serial.printf("[NavIC Telemetry] Sent (%.6f, %.6f) -> HTTP %d | %s\n", lat, lng, httpCode, response.c_str());
  http.end();
}

void setup() {
  Serial.begin(115200);
  gnssSerial.begin(GPS_BAUD, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);
  connectWiFi();
  Serial.println("[NavIC Beacon] ESP32 GNSS telemetry initialized.");
}

void loop() {
  // Continuously parse incoming NMEA / NavIC sentences
  while (gnssSerial.available() > 0) {
    gps.encode(gnssSerial.read());
  }

  unsigned long now = millis();
  if (now - lastSendMs >= SEND_INTERVAL_MS) {
    lastSendMs = now;

    if (gps.location.isValid()) {
      double lat = gps.location.lat();
      double lng = gps.location.lng();
      Serial.printf("[GNSS] Fix Sats=%u HDOP=%.2f\n", gps.satellites.value(), gps.hdop.hdop());
      sendTelemetryPacket(lat, lng);
    } else {
      Serial.println("[GNSS] Waiting for valid NavIC/GPS fix...");
    }
  }
}
