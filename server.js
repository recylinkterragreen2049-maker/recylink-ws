const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

let clients = [];

let pendingCommands = {};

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
        ws.role = "esp";
        console.log("🤖 ESP Registered:", data.bin);
      }

      // ============================
      // FRONTEND REGISTER (optional)
      // ============================
      if(data.type === "frontend_register"){
        ws.bin = data.bin;
        ws.role = "frontend";
        console.log("🖥️ Frontend Registered:", data.bin);
      }

      // ============================
      // START SCAN → PUSH TO ESP
      // ============================
      if(data.type === "start_scan"){

        console.log("🔥 START SCAN:", data.bin);

        let sent = false;

        clients.forEach(c=>{
          if(
            c.readyState === WebSocket.OPEN &&
            c.role === "esp" &&
            c.bin === data.bin
          ){
            c.send(JSON.stringify({ type:"capture" }));
            sent = true;
          }
        });

        if(!sent){
          console.log("⚠️ No ESP online for:", data.bin);
        }
      }

      // ============================
      // ESP RESULT → SEND TO FRONTEND
      // ============================
      if(data.type === "result"){

        console.log("📸 RESULT FROM ESP:", data.bin);

        clients.forEach(c=>{
          if(
            c.readyState === WebSocket.OPEN &&
            c.role === "frontend" &&
            c.bin === data.bin
          ){
            c.send(JSON.stringify({
              type: "result",
              bin: data.bin,
              image: data.image,
              result: data.result || "captured"
            }));
          }
        });
      }

    } catch(e){
      console.log("❌ JSON ERROR", e);
    }

  });

  ws.on('close', ()=>{
    clients = clients.filter(c => c !== ws);
    console.log("🔴 Client disconnected");
  });

});

console.log("🚀 WebSocket server running...");
