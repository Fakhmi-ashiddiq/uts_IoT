const mqtt = require("mqtt");

// === harus sama dengan ESP32 ===
const BROKER = "mqtt://broker.mqtt.cool";
const TOPIC = "wokwi-weather";

let latestData = {
  temperature: null,
  humidity: null,
  light: null,
  relay: null
};

// ===============================
// CONNECT MQTT
// ===============================
const client = mqtt.connect(BROKER);

client.on("connect", () => {
  console.log("Backend tersambung ke MQTT broker!");
  client.subscribe(TOPIC, () => {
    console.log("Subscribe ke topic:", TOPIC);
  });
});

// ===============================
// TERIMA PESAN DARI WOKWI
// ===============================
client.on("message", (topic, message) => {
  try {
    latestData = JSON.parse(message.toString());
    console.log("Data masuk dari ESP32:", latestData);
  } catch (err) {
    console.log("Error parsing MQTT:", err);
  }
});

module.exports = { latestData };
