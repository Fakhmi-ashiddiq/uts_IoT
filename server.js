require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const mqtt = require('mqtt');
const app = express();
const port = 3000;

// =========================================
// STATIC → agar "/" langsung buka index.html
// =========================================
app.use(express.static("public"));

// =========================================
// KONEKSI DATABASE
// =========================================
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'utsiot'
});

// =========================================
// MQTT
// =========================================
const MQTT_BROKER = "mqtt://broker.mqtt.cool";
const MQTT_TOPIC = "wokwi-weather/data";

console.log("Menghubungkan ke MQTT...");
const mqttClient = mqtt.connect(MQTT_BROKER);

mqttClient.on("connect", () => {
  console.log("MQTT Terhubung!");
  mqttClient.subscribe(MQTT_TOPIC);
  console.log("Subscribe ke topic:", MQTT_TOPIC);
});

// =========================================
// TERIMA DATA MQTT LALU SIMPAN KE DATABASE
// =========================================
mqttClient.on("message", async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    console.log("Data MQTT diterima:", data);

    const suhu     = data.temperature;
    const humidity = data.humidity;
    const lux      = data.light;

    await db.query(
      "INSERT INTO data_sensor (suhu, humidity, lux, timestamp) VALUES (?,?,?, NOW())",
      [suhu, humidity, lux]
    );

    console.log("✔ Disimpan ke database.");

  } catch (err) {
    console.error("❌ Error MQTT:", err.message);
  }
});

// =========================================
// API UNTUK DASHBOARD
// =========================================
app.get('/sensor', async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM data_sensor ORDER BY id DESC LIMIT 50");

    if (rows.length === 0) {
      return res.json({ message: "Database masih kosong" });
    }

    // Hitung statistik
    const suhuMax = Math.max(...rows.map(r => r.suhu));
    const suhuMin = Math.min(...rows.map(r => r.suhu));
    const rataSuhu = (rows.reduce((a, b) => a + b.suhu, 0) / rows.length).toFixed(2);

    res.json({
      suhu_terbaru: rows[0].suhu,
      humidity_terbaru: rows[0].humidity,
      lux_terbaru: rows[0].lux,

      suhu_max: suhuMax,
      suhu_min: suhuMin,
      suhu_rata: rataSuhu,

      data_raw: rows
    });

  } catch (e) {
    res.json({ error: e.message });
  }
});

// =========================================
// API KENDALI RELAY
// =========================================
const MQTT_TOPIC_CMD = "wokwi-weather/cmd";

// =========================================
// API KENDALI RELAY
// =========================================
let relayStatus = 0; // Simpan status relay terakhir (0 = OFF, 1 = ON)

app.get('/relay/:state', (req, res) => {
  const state = req.params.state.toUpperCase();

  if (state === "ON") {
    relayStatus = 1;
  } else if (state === "OFF") {
    relayStatus = 0;
  }

  const payload = JSON.stringify({ relay: relayStatus });

  mqttClient.publish(MQTT_TOPIC_CMD, payload, () => {
    console.log("Perintah relay dikirim:", payload);
  });

  res.json({ status: "OK", relay: relayStatus });
});

// Endpoint tambahan untuk mengetahui status relay saat ini
app.get('/relay/status', (req, res) => {
  res.json({ relay: relayStatus });
});

// =========================================
// START SERVER
// =========================================
app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});
