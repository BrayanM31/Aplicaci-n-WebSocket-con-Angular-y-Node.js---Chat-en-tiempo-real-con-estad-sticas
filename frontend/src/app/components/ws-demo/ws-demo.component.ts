// src/app/components/ws-demo/ws-demo.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { WebsocketService, WSMessage } from '../../services/websocket.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-ws-demo',
  template: `
    <div style="padding: 20px; max-width: 1000px; font-family: Arial, sans-serif;">
      <h2>🚀 WebSocket Demo (Angular 17)</h2>
      
      <!-- Panel de Estadísticas -->
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                  color: white; padding: 20px; border-radius: 10px; 
                  margin-bottom: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        <h3 style="margin-top: 0;">📊 Estadísticas en Tiempo Real</h3>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px;">
          <div style="background: rgba(255,255,255,0.2); padding: 15px; border-radius: 8px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold;">{{ stats.connectedUsers }}</div>
            <div style="font-size: 14px; opacity: 0.9;">👥 Usuarios Conectados</div>
          </div>
          <div style="background: rgba(255,255,255,0.2); padding: 15px; border-radius: 8px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold;">{{ stats.disconnectedUsers }}</div>
            <div style="font-size: 14px; opacity: 0.9;">❌ Usuarios Desconectados</div>
          </div>
          <div style="background: rgba(255,255,255,0.2); padding: 15px; border-radius: 8px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold;">{{ stats.totalMessages }}</div>
            <div style="font-size: 14px; opacity: 0.9;">💬 Mensajes Totales</div>
          </div>
        </div>
      </div>

      <!-- Estado de Conexión -->
      <p style="font-size: 18px;">
        Estado: 
        <strong [style.color]="connected ? 'green' : 'red'">
          {{ connected ? '🟢 Conectado' : '🔴 Desconectado' }}
        </strong>
      </p>

      <!-- Input de nombre de usuario -->
      <div style="margin-bottom: 15px;">
        <label style="font-weight: bold;">Tu nombre: </label>
        <input [(ngModel)]="userName" 
               placeholder="Tu nombre" 
               style="margin-left: 10px; padding: 8px; border: 1px solid #ddd; border-radius: 4px;" />
      </div>

      <!-- Enviar mensaje de texto -->
      <div style="margin-bottom: 15px; display: flex; gap: 10px;">
        <input [(ngModel)]="outMsg" 
               placeholder="Mensaje a enviar" 
               (keyup.enter)="send()"
               [disabled]="!connected"
               style="flex: 1; padding: 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px;" />
        <button (click)="send()" 
                [disabled]="!connected"
                style="padding: 10px 20px; background-color: #667eea; color: white; 
                       border: none; border-radius: 4px; cursor: pointer; font-weight: bold;"
                [style.opacity]="connected ? '1' : '0.5'">
          📤 Enviar Mensaje
        </button>
      </div>

      <!-- Enviar archivo -->
      <div style="margin-bottom: 15px; padding: 15px; border: 2px dashed #667eea; 
                  border-radius: 8px; background-color: #f8f9ff;">
        <label style="font-weight: bold; display: block; margin-bottom: 10px;">📎 Enviar Archivo:</label>
        <input type="file" 
               (change)="onFileSelected($event)"
               [disabled]="!connected"
               style="margin-bottom: 10px;" />
        <button (click)="sendFile()" 
                [disabled]="!selectedFile || !connected"
                style="padding: 8px 16px; background-color: #28a745; color: white; 
                       border: none; border-radius: 4px; cursor: pointer; font-weight: bold;"
                [style.opacity]="(selectedFile && connected) ? '1' : '0.5'">
          📨 Enviar Archivo
        </button>
        <span *ngIf="selectedFile" style="margin-left: 10px; color: #666;">
          ✓ {{ selectedFile.name }}
        </span>
      </div>

      <!-- Botones de conexión -->
      <div style="display: flex; gap: 10px;">
        <button (click)="connect()" 
                *ngIf="!connected"
                style="padding: 10px 20px; background-color: #28a745; color: white; 
                       border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">
          🔌 Conectar
        </button>
        <button (click)="disconnect()" 
                *ngIf="connected"
                style="padding: 10px 20px; background-color: #dc3545; color: white; 
                       border: none; border-radius: 4px; cursor: pointer; font-weight: bold;">
          🔌 Desconectar
        </button>
      </div>

      <!-- Lista de mensajes MEJORADA -->
      <h3 style="margin-top: 30px;">💬 Mensajes Recibidos</h3>
      <div style="max-height: 400px; overflow-y: auto; background: #f8f9fa; 
                  padding: 15px; border-radius: 8px;">
        <div *ngFor="let m of messages" 
             style="margin-bottom: 15px; padding: 15px; background: white; 
                    border-left: 4px solid #667eea; border-radius: 4px; 
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          
          <!-- Mensaje de archivo -->
          <div *ngIf="m.type === 'file'">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
              <span style="font-size: 24px;">📎</span>
              <div style="flex: 1;">
                <div style="font-weight: bold; color: #007bff; font-size: 16px;">
                  Archivo recibido
                </div>
                <div style="font-size: 13px; color: #666;">
                  De: <strong>{{ m.payload.sender }}</strong>
                </div>
              </div>
            </div>
            <div style="background: #f8f9fa; padding: 10px; border-radius: 4px; margin-bottom: 10px;">
              <div style="font-size: 14px; margin-bottom: 5px;">
                📄 <strong>{{ m.payload.fileName }}</strong>
              </div>
              <div style="font-size: 12px; color: #666;">
                Tipo: {{ m.payload.fileType }}
              </div>
            </div>
            <button (click)="downloadFile(m.payload)" 
                    style="padding: 8px 16px; background-color: #28a745; color: white; 
                           border: none; border-radius: 4px; cursor: pointer; font-size: 13px; font-weight: bold;">
              ⬇️ Descargar Archivo
            </button>
          </div>
          
          <!-- Mensaje de texto -->
          <div *ngIf="m.type === 'broadcast'">
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
              <span style="font-size: 20px;">💬</span>
              <div>
                <div style="font-weight: bold; color: #667eea;">
                  {{ m.payload.from }}
                </div>
                <div style="font-size: 11px; color: #999;">
                  {{ formatTimestamp(m.payload.receivedAt) }}
                </div>
              </div>
            </div>
            <div style="font-size: 14px; color: #333; padding-left: 30px;">
              {{ m.payload.message.text }}
            </div>
          </div>

          <!-- Mensaje del sistema -->
          <div *ngIf="m.type === 'system'">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="font-size: 20px;">ℹ️</span>
              <div style="font-size: 14px; color: #666; font-style: italic;">
                {{ m.payload.message }}
              </div>
            </div>
          </div>
        </div>

        <div *ngIf="messages.length === 0" 
             style="text-align: center; color: #999; padding: 40px;">
          No hay mensajes aún
        </div>
      </div>
    </div>
  `
})
export class WsDemoComponent implements OnInit, OnDestroy {
  messages: WSMessage[] = [];
  outMsg = '';
  userName = 'Usuario' + Math.floor(Math.random() * 1000);
  connected = false;
  selectedFile: File | null = null;
  
  // Estadísticas
  stats = {
    connectedUsers: 0,
    disconnectedUsers: 0,
    totalMessages: 0
  };
  
  private subMsg?: Subscription;
  private subStatus?: Subscription;

  constructor(private ws: WebsocketService) {}

  ngOnInit(): void {
    this.subMsg = this.ws.messages$().subscribe(msg => {
      if (msg.type === 'stats') {
        this.stats = msg.payload;
      } else {
        this.messages.unshift(msg);
      }
    });

    this.subStatus = this.ws.status$().subscribe(state => {
      this.connected = state;
    });
  }

  connect() {
    // Reconectar usando el servicio
    this.ws['connect'](); // Llamamos al método connect del servicio
  }

  send() {
    if (!this.outMsg.trim() || !this.connected) return;
    const message: WSMessage = { 
      type: 'chat', 
      payload: { 
        text: this.outMsg, 
        sender: this.userName,
        ts: Date.now() 
      } 
    };
    this.ws.send(message);
    this.outMsg = '';
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.selectedFile = file;
    }
  }

  sendFile() {
    if (!this.selectedFile || !this.connected) {
      alert('Por favor selecciona un archivo y asegúrate de estar conectado');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = (reader.result as string).split(',')[1];
      
      const fileMessage: WSMessage = {
        type: 'file',
        payload: {
          fileName: this.selectedFile!.name,
          fileType: this.selectedFile!.type,
          fileData: base64Data,
          sender: this.userName
        }
      };

      this.ws.send(fileMessage);
      alert(`Archivo "${this.selectedFile!.name}" enviado!`);
      this.selectedFile = null;
      
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    };

    reader.readAsDataURL(this.selectedFile);
  }

  downloadFile(filePayload: any) {
    const byteCharacters = atob(filePayload.fileData);
    const byteNumbers = new Array(byteCharacters.length);
    
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: filePayload.fileType });
    
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filePayload.fileName;
    link.click();
    
    window.URL.revokeObjectURL(url);
  }

  formatTimestamp(ts: number): string {
    const date = new Date(ts);
    return date.toLocaleTimeString();
  }

  disconnect() {
    this.ws.close();
  }

  ngOnDestroy(): void {
    if (this.subMsg) this.subMsg.unsubscribe();
    if (this.subStatus) this.subStatus.unsubscribe();
  }
}