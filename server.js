const express = require('express');
const WebSocket = require('ws');

const app = express();
app.use(express.json());

const server = app.listen(process.env.PORT || 3001, () => {
  console.log("Server running");
});

const wss = new WebSocket.Server({ server });

let clients = [];

wss.on('connection', (ws) => {
  console.log("Client connected");
  clients.push(ws);

  ws.on('close', () => {
    clients = clients.filter(c => c !== ws);
  });
});

// 🔥 THIS IS KEY (PHP will call this)
app.post('/broadcast', (req, res) => {

  const data = JSON.stringify(req.body);

  clients.forEach(ws => {
    if(ws.readyState === WebSocket.OPEN){
      ws.send(data);
    }
  });

  res.json({ ok: true });
});
