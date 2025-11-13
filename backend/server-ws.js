// server-ws.js
const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: 8080 }, () => {
  console.log('WebSocket server listening on ws://localhost:8080');
});

// Variables para el monitoreo
let totalMessages = 0;
let totalConnections = 0;  // Total histórico de conexiones
let totalDisconnections = 0;

// Función para enviar estadísticas a todos los clientes
function broadcastStats() {
  const stats = {
    type: 'stats',
    payload: {
      connectedUsers: wss.clients.size,
      disconnectedUsers: totalDisconnections,
      totalMessages: totalMessages
    }
  };

  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(stats));
    }
  });
}

// Monitoreo periódico (cada 10 segundos)
setInterval(() => {
  console.log('📊 Métricas actuales:');
  console.log(`Clientes conectados: ${wss.clients.size}`);
  console.log(`Mensajes totales: ${totalMessages}`);
  console.log('─────────────────────────────────');
}, 10000);

wss.on('connection', (ws, req) => {
  totalConnections++;
  console.log(`✅ Cliente conectado. Total: ${wss.clients.size}`);

  // Enviamos mensaje de bienvenida
  ws.send(JSON.stringify({ 
    type: 'system', 
    payload: { message: 'Bienvenido al WS de prueba' } 
  }));

  // Enviamos estadísticas actuales al nuevo cliente
  broadcastStats();

  ws.on('message', (raw) => {
    totalMessages++;
    console.log(`📩 Mensaje recibido: ${totalMessages}`);
    
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (e) {
      msg = { type: 'text', payload: raw.toString() };
    }

    // Manejar diferentes tipos de mensajes
    if (msg.type === 'file') {
      console.log(`📎 Broadcasting file: ${msg.payload.fileName}`);
      
      const fileMsg = JSON.stringify({
        type: 'file',
        payload: {
          fileName: msg.payload.fileName,
          fileType: msg.payload.fileType,
          fileData: msg.payload.fileData,
          sender: msg.payload.sender || 'Anónimo',
          timestamp: Date.now()
        }
      });

      // Enviar archivo a todos EXCEPTO al remitente
      wss.clients.forEach(client => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(fileMsg);
        }
      });
    } else {
      // Mensajes de texto normales
      const broadcast = JSON.stringify({
        type: 'broadcast',
        payload: { 
          from: msg.payload.sender || 'Anónimo',
          message: msg.payload, 
          receivedAt: Date.now() 
        }
      });

      // Broadcast a todos los clientes
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(broadcast);
        }
      });
    }

    // Enviar estadísticas actualizadas
    broadcastStats();
  });

  ws.on('close', () => {
    totalDisconnections++;
    console.log(`❌ Cliente desconectado. Total: ${wss.clients.size}`);
    
    // Enviar estadísticas actualizadas
    broadcastStats();
  });

  ws.on('error', (err) => {
    console.error('WS Error:', err);
  });
});