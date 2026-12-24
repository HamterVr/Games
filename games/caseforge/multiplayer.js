(function () {
  window.CrateGame = window.CrateGame || {};

  const SAVED_SERVERS_KEY = "caseforge_saved_servers_v1";

  function normalizeServerUrl(input) {
    let s = String(input || "").trim().replace(/^["']|["']$/g, "");
    if (!s) return "";
    // Remove query string, trailing slash, /index.html, /server.js, and /ws suffix
    s = s.split("?")[0].split("#")[0];
    s = s.replace(/\/+(index\.html|server\.js|ws)$/i, "").replace(/\/+$/, "");

    if (/^wss?:\/\//i.test(s)) {
      s = s.replace(/^ws:/i, "http:").replace(/^wss:/i, "https:");
    } else if (!/^https?:\/\//i.test(s)) {
      // Bare IP / localhost -> http:// (default port 3000 if no port given)
      const isLocalOrIp =
        /^localhost(:\d+)?$/i.test(s) ||
        /^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(s);
      if (isLocalOrIp) {
        const hasPort = /:\d+$/.test(s);
        s = "http://" + s + (hasPort ? "" : ":3000");
      } else {
        // Tunnel / domain (e.g. abc.trycloudflare.com, mygame.onrender.com) -> https://
        s = "https://" + s;
      }
    }
    return s;
  }

  class MultiplayerClient {
    constructor() {
      this.ws = null;
      this.connected = false;
      this.manualDisconnect = false;
      this.pingMs = null;
      this.serverInfo = null;
      this.publicRooms = [];
      this.pingTimer = null;
      this.reconnectTimer = null;
      this.reconnectAttempts = 0;

      this.serverUrl = this.detectDefaultServerUrl();
      this.savedServers = this.loadSavedServers();
      this.roomCode = null;
      this.hostId = null;
      this.members = [];
      this.peers = new Map();
      this.cloudLeaderboard = [];
      this.callbacks = {};
    }

    detectDefaultServerUrl() {
      try {
        const params = new URLSearchParams(window.location.search);
        const paramServer = params.get("server");
        if (paramServer) return normalizeServerUrl(paramServer);
      } catch {}
      if (window.location.protocol === "http:" || window.location.protocol === "https:") {
        return window.location.origin;
      }
      return "http://localhost:3000";
    }

    loadSavedServers() {
      const defaults = [{ name: "This PC (Local)", url: "http://localhost:3000" }];
      try {
        const raw = localStorage.getItem(SAVED_SERVERS_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      } catch {}
      return defaults;
    }

    saveServersToDisk() {
      try {
        localStorage.setItem(SAVED_SERVERS_KEY, JSON.stringify(this.savedServers));
      } catch {}
    }

    addSavedServer(name, rawUrl) {
      const url = normalizeServerUrl(rawUrl);
      if (!url) return null;
      const label = String(name || "").trim().slice(0, 26) || url.replace(/^https?:\/\//, "");
      this.savedServers = this.savedServers.filter((s) => s.url !== url);
      this.savedServers.unshift({ name: label, url });
      if (this.savedServers.length > 12) this.savedServers = this.savedServers.slice(0, 12);
      this.saveServersToDisk();
      return { name: label, url };
    }

    removeSavedServer(url) {
      this.savedServers = this.savedServers.filter((s) => s.url !== url);
      this.saveServersToDisk();
    }

    setServerUrl(url) {
      const normalized = normalizeServerUrl(url);
      if (!normalized) return "";
      this.serverUrl = normalized;
      this.disconnect(true);
      this.serverInfo = null;
      this.publicRooms = [];
      this.pingMs = null;
      return normalized;
    }

    getWsUrl() {
      return this.serverUrl.replace(/^http:/i, "ws:").replace(/^https:/i, "wss:") + "/ws";
    }

    getInviteLink(roomCode = null) {
      const base = this.serverUrl;
      return roomCode ? `${base}/?join=${encodeURIComponent(roomCode)}` : base;
    }

    on(event, fn) {
      this.callbacks[event] = fn;
    }

    emit(event, data) {
      if (typeof this.callbacks[event] === "function") {
        this.callbacks[event](data);
      }
    }

    startPingLoop() {
      this.stopPingLoop();
      this.pingTimer = setInterval(() => {
        if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.send({ type: "ping", ts: Date.now() });
        }
      }, 15_000);
    }

    stopPingLoop() {
      if (this.pingTimer) {
        clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
    }

    disconnect(silent = false) {
      this.manualDisconnect = true;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.stopPingLoop();
      if (this.ws) {
        try { this.ws.close(); } catch {}
        this.ws = null;
      }
      this.connected = false;
      this.roomCode = null;
      this.hostId = null;
      this.members = [];
      this.peers.clear();
      this.pingMs = null;
      if (!silent) {
        this.emit("status", { connected: false, url: this.serverUrl });
        this.emit("lobby", null);
      }
    }

    scheduleReconnect() {
      if (this.manualDisconnect || this.reconnectTimer) return;
      if (this.reconnectAttempts >= 6) return;
      const delay = Math.min(15_000, 1500 * Math.pow(1.6, this.reconnectAttempts));
      this.reconnectAttempts++;
      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        if (!this.manualDisconnect && !this.connected) this.connect();
      }, delay);
    }

    connect() {
      this.manualDisconnect = false;
      return new Promise((resolve) => {
        if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
          resolve(true);
          return;
        }
        try {
          const ws = new WebSocket(this.getWsUrl());
          const timeout = setTimeout(() => {
            if (!this.connected) {
              try { ws.close(); } catch {}
              resolve(false);
            }
          }, 4000);

          ws.onopen = () => {
            clearTimeout(timeout);
            this.ws = ws;
            this.connected = true;
            this.reconnectAttempts = 0;
            this.startPingLoop();
            this.send({ type: "ping", ts: Date.now() });
            this.fetchInfo();
            this.fetchRooms();
            this.emit("status", { connected: true, url: this.serverUrl });
            resolve(true);
          };

          ws.onmessage = (ev) => {
            try {
              const msg = JSON.parse(ev.data);
              this.handleMessage(msg);
            } catch {}
          };

          ws.onclose = () => {
            this.stopPingLoop();
            this.connected = false;
            this.ws = null;
            this.roomCode = null;
            this.hostId = null;
            this.members = [];
            this.peers.clear();
            this.emit("status", { connected: false, url: this.serverUrl });
            this.emit("lobby", null);
            this.scheduleReconnect();
          };

          ws.onerror = () => {
            clearTimeout(timeout);
            resolve(false);
          };
        } catch {
          resolve(false);
        }
      });
    }

    handleMessage(msg) {
      if (msg.type === "pong") {
        if (typeof msg.ts === "number") {
          this.pingMs = Math.max(1, Date.now() - msg.ts);
          this.emit("ping", this.pingMs);
        }
        return;
      }
      if (msg.type === "lobby_state") {
        this.roomCode = msg.code;
        this.hostId = msg.hostId;
        this.members = msg.members || [];
        const ids = new Set(this.members.map((m) => m.id));
        for (const k of this.peers.keys()) {
          if (!ids.has(k)) this.peers.delete(k);
        }
        this.emit("lobby", msg);
      } else if (msg.type === "left_room") {
        this.roomCode = null;
        this.hostId = null;
        this.members = [];
        this.peers.clear();
        this.emit("lobby", null);
      } else if (msg.type === "peer_state") {
        this.peers.set(msg.id, {
          id: msg.id,
          username: msg.username,
          color: msg.color,
          x: msg.x,
          y: msg.y,
          angle: msg.angle,
          hp: msg.hp,
          maxHp: msg.maxHp,
          weaponType: msg.weaponType,
          weaponColor: msg.weaponColor,
          updatedAt: Date.now(),
        });
      } else if (msg.type === "peer_shot") {
        this.emit("peer_shot", msg);
      } else if (msg.type === "coop_started") {
        this.emit("coop_started", msg);
      } else if (msg.type === "world_sync") {
        this.emit("world_sync", msg);
      } else if (msg.type === "coop_case_open") {
        this.emit("coop_case_open", msg);
      } else if (msg.type === "coop_case_result") {
        this.emit("coop_case_result", msg);
      } else if (msg.type === "error") {
        this.emit("error", msg.message);
      }
    }

    send(obj) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(obj));
      }
    }

    async createRoom(profile, isPublic = true) {
      const ok = await this.connect();
      if (!ok) return false;
      this.send({ type: "create_room", isPublic, ...profile });
      return true;
    }

    async joinRoom(code, profile) {
      const ok = await this.connect();
      if (!ok) return false;
      this.send({ type: "join_room", code: String(code || "").toUpperCase(), ...profile });
      return true;
    }

    leaveRoom() {
      this.send({ type: "leave_room" });
      this.roomCode = null;
      this.hostId = null;
      this.members = [];
      this.peers.clear();
      this.emit("lobby", null);
    }

    isHost(myId) {
      return Boolean(this.roomCode && this.hostId === myId);
    }

    async fetchInfo() {
      try {
        const t0 = Date.now();
        const res = await fetch(this.serverUrl + "/api/info");
        if (!res.ok) return null;
        const data = await res.json();
        this.serverInfo = data;
        if (this.pingMs === null) this.pingMs = Math.max(1, Date.now() - t0);
        this.emit("info", data);
        return data;
      } catch {
        this.serverInfo = null;
        this.emit("info", null);
        return null;
      }
    }

    async fetchRooms() {
      try {
        const res = await fetch(this.serverUrl + "/api/rooms");
        if (!res.ok) return null;
        const data = await res.json();
        if (Array.isArray(data.rooms)) {
          this.publicRooms = data.rooms;
          this.emit("rooms", data.rooms);
          return data.rooms;
        }
      } catch {}
      return null;
    }

    async syncLeaderboard(entry) {
      try {
        const res = await fetch(this.serverUrl + "/api/leaderboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry),
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (Array.isArray(data.entries)) {
          this.cloudLeaderboard = data.entries;
          this.emit("cloud_lb", data.entries);
        }
        return true;
      } catch {
        return false;
      }
    }

    async fetchLeaderboard() {
      try {
        const res = await fetch(this.serverUrl + "/api/leaderboard");
        if (!res.ok) return null;
        const data = await res.json();
        if (Array.isArray(data.entries)) {
          this.cloudLeaderboard = data.entries;
          this.emit("cloud_lb", data.entries);
          return data.entries;
        }
      } catch {}
      return null;
    }
  }

  window.CrateGame.normalizeServerUrl = normalizeServerUrl;
  window.CrateGame.mp = new MultiplayerClient();
})();
