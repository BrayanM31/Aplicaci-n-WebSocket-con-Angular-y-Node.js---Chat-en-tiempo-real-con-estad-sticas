// src/app/services/websocket.service.ts
import { Injectable, OnDestroy } from '@angular/core';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { Observable, Subject, timer, Subscription } from 'rxjs';
import { retryWhen, delayWhen, tap } from 'rxjs/operators';

export interface WSMessage {
  type?: string;
  payload?: any;
}

@Injectable({
  providedIn: 'root'
})
export class WebsocketService implements OnDestroy {
  private WS_URL = 'ws://localhost:8080';
  private socket$?: WebSocketSubject<WSMessage>;
  private connectionStatus$ = new Subject<boolean>();
  private incoming$ = new Subject<WSMessage>();
  private reconnectInterval = 3000;
  private manualClose = false;
  private sub?: Subscription;
  private isConnecting = false; // ← NUEVO: bandera para evitar múltiples conexiones

  public messages$(): Observable<WSMessage> {
    return this.incoming$.asObservable();
  }

  public status$(): Observable<boolean> {
    return this.connectionStatus$.asObservable();
  }

  constructor() {
    this.connect();
  }

  public connect() {
    // ← NUEVO: evitar múltiples conexiones simultáneas
    if (this.isConnecting || this.socket$) {
      console.log('[WS] Already connecting or connected');
      return;
    }

    this.isConnecting = true;
    this.manualClose = false;
    
    this.socket$ = webSocket<WSMessage>({
      url: this.WS_URL,
      openObserver: {
        next: () => {
          console.log('[WS] Connected');
          this.isConnecting = false; // ← NUEVO
          this.connectionStatus$.next(true);
        }
      },
      closeObserver: {
        next: () => {
          console.log('[WS] Disconnected');
          this.isConnecting = false; // ← NUEVO
          this.socket$ = undefined; // ← NUEVO: limpiar referencia
          this.connectionStatus$.next(false);
          if (!this.manualClose) this.tryReconnect();
        }
      }
    });

    this.sub = this.socket$
      .pipe(
        retryWhen(errors =>
          errors.pipe(
            tap(err => {
              console.warn('[WS] socket error', err);
              this.isConnecting = false; // ← NUEVO
              this.connectionStatus$.next(false);
            }),
            delayWhen(() => timer(this.reconnectInterval))
          )
        )
      )
      .subscribe(
        (msg) => {
          this.incoming$.next(msg);
        },
        (err) => {
          console.error('[WS] subscription error', err);
          this.isConnecting = false; // ← NUEVO
        }
      );
  }

  private tryReconnect() {
    // ← NUEVO: evitar reconexiones múltiples
    if (this.isConnecting || this.socket$ || this.manualClose) {
      return;
    }

    setTimeout(() => {
      if (!this.manualClose && !this.isConnecting && !this.socket$) {
        console.log('[WS] Attempting to reconnect...');
        this.connect();
      }
    }, this.reconnectInterval);
  }

  public send(msg: WSMessage) {
    try {
      if (this.socket$) {
        this.socket$.next(msg);
      } else {
        console.warn('[WS] socket not ready');
      }
    } catch (e) {
      console.error('[WS] send error', e);
    }
  }

  public close() {
    this.manualClose = true;
    this.isConnecting = false; // ← NUEVO
    
    if (this.sub) {
      this.sub.unsubscribe();
      this.sub = undefined; // ← NUEVO
    }
    
    if (this.socket$) {
      this.socket$.complete();
      this.socket$ = undefined; // ← NUEVO
    }
    
    this.connectionStatus$.next(false);
  }

  ngOnDestroy(): void {
    this.close();
    this.incoming$.complete();
    this.connectionStatus$.complete();
  }
}