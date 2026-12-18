import type { ClientMessage, ServerMessage } from '../shared/protocol.ts';

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectInfo: { roomCode: string; playerId: string; playerName: string } | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private intentionallyClosed = false;
  public connected = false;

  private onMessageCb: (msg: ServerMessage) => void;
  private onStatusCb: (connected: boolean) => void;

  constructor(
    onMessage: (msg: ServerMessage) => void,
    onStatus: (connected: boolean) => void
  ) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.url = `${proto}//${window.location.host}/ws`;
    this.onMessageCb = onMessage;
    this.onStatusCb = onStatus;
  }

  public connect(initialMessage?: ClientMessage): void {
    this.intentionallyClosed = false;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (initialMessage && this.ws.readyState === WebSocket.OPEN) {
        this.send(initialMessage);
      }
      return;
    }

    const socket = new WebSocket(this.url);
    this.ws = socket;

    socket.onopen = () => {
      this.connected = true;
      this.onStatusCb(true);
      if (initialMessage) {
        this.send(initialMessage);
      } else if (this.reconnectInfo) {
        this.send({
          type: 'room:reconnect',
          roomCode: this.reconnectInfo.roomCode,
          playerId: this.reconnectInfo.playerId,
          playerName: this.reconnectInfo.playerName,
        });
      }
    };

    socket.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as ServerMessage;
        if (msg.type === 'room:snapshot') {
          const self = msg.snapshot.players[msg.selfId];
          this.reconnectInfo = {
            roomCode: msg.snapshot.roomCode,
            playerId: msg.selfId,
            playerName: self?.name ?? 'Investigator',
          };
        }
        this.onMessageCb(msg);
      } catch {
        // Ignore malformed packets
      }
    };

    socket.onclose = () => {
      this.connected = false;
      this.onStatusCb(false);
      if (!this.intentionallyClosed && this.reconnectInfo) {
        this.reconnectTimer = setTimeout(() => {
          this.connect();
        }, 1800);
      }
    };

    socket.onerror = () => {
      // Handled via onclose reconnect
    };
  }

  public send(msg: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  public disconnect(): void {
    this.intentionallyClosed = true;
    this.reconnectInfo = null;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    this.onStatusCb(false);
  }
}
