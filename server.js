const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

let clients = [];
let lastCommand = {}; // per bin

wss.on('connection', function connection(ws) {

  console.log('🟢 New client connected');

  clients.push(ws);

  ws.on('message', function incoming(message) {

    try {
      const data = JSON.parse(message);

      console.log("📩 Received:", data);

      // ============================
      // ESP REGISTER
      // ============================
      if(data.type === "esp_register"){
        ws.bin = data.bin;
        console.log("🤖 ESP Registered:", data.bin);
      }

      // ============================
      // FRONTEND TRIGGER
      // ============================
      if(data.type === "start_scan"){

        lastCommand[data.bin] = {
          type: "capture",
          ts: Date.now()
        };

        console.log("🔥 START SCAN:", data.bin);
      }

      // ============================
      // ESP POLL
      // ============================
      if(data.type === "poll"){

        const cmd = lastCommand[data.bin];

        if(cmd){
          ws.send(JSON.stringify(cmd));
          delete lastCommand[data.bin];
        } else {
          ws.send(JSON.stringify({ type:"none" }));
        }
      }

      // ============================
      // ESP RESULT → BROADCAST
      // ============================
      if(data.type === "result"){

        console.log("📸 RESULT FROM ESP:", data.bin);

        clients.forEach(c=>{
          if(c.readyState === WebSocket.OPEN){
            c.send(JSON.stringify({
              type: "result",
              bin: data.bin,
              image: data.image,
              result: data.result
            }));
          }
        });
      }

    } catch(e){
      console.log("❌ JSON ERROR");
    }

  });

  ws.on('close', ()=>{
    clients = clients.filter(c => c !== ws);
    console.log("🔴 Client disconnected");
  });

});

console.log("🚀 WebSocket server running...");
