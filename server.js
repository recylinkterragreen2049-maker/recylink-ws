const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

let clients = [];
let pendingCommands = {}; // 🔥 store pending triggers

console.log("🚀 WebSocket server running...");

// =====================
// CONNECTION
// =====================
wss.on("connection", (ws) => {

  console.log("🟢 New client connected");

  ws.on("message", (msg) => {

    let data;

    try{
      data = JSON.parse(msg);
    }catch(e){
      console.log("❌ Invalid JSON");
      return;
    }

    console.log("📩 Received:", data);

    // =====================
    // FRONTEND REGISTER
    // =====================
    if(data.type === "frontend_register"){

      ws.role = "frontend";
      ws.bin = data.bin;

      clients.push(ws);

      console.log("💻 Frontend Registered:", data.bin);
    }

    // =====================
    // ESP REGISTER
    // =====================
    if(data.type === "esp_register"){

      ws.role = "esp";
      ws.bin = data.bin;

      clients.push(ws);

      console.log("🤖 ESP Registered:", data.bin);

      // 🔥 SEND PENDING COMMAND IF EXIST
      if(pendingCommands[data.bin]){
        console.log("⚡ Sending pending command to ESP:", data.bin);

        ws.send(JSON.stringify({
          type:"capture"
        }));

        delete pendingCommands[data.bin];
      }
    }

    // =====================
    // START SCAN (FROM UI)
    // =====================
    if(data.type === "start_scan"){

      console.log("🔥 START SCAN:", data.bin);

      let sent = false;

      clients.forEach(c=>{
        if(c.role === "esp" && c.bin === data.bin){
          c.send(JSON.stringify({ type:"capture" }));
          sent = true;
          console.log("✅ SENT to ESP");
        }
      });

      // ❗ if ESP offline → store it
      if(!sent){
        console.log("⚠️ ESP offline, storing command");
        pendingCommands[data.bin] = "capture";
      }
    }

    // =====================
    // RESULT FROM ESP
    // =====================
    if(data.type === "result"){

      console.log("📸 RESULT RECEIVED:", data.bin);

      // send to frontend
      clients.forEach(c=>{
        if(c.role === "frontend" && c.bin === data.bin){
          c.send(JSON.stringify({
            type:"result",
            bin: data.bin,
            image: data.image,
            result: data.result
          }));
        }
      });
    }

  });

  // =====================
  // DISCONNECT
  // =====================
  ws.on("close", () => {

    console.log("🔴 Client disconnected");

    clients = clients.filter(c => c !== ws);
  });

});
