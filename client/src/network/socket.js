import { PING, setPing } from "../utils/global";
import * as msgpack from "msgpack-js";

export class DataSocket {
  constructor(game) {
    this.SKIP_MS = false; //Debug
    //REFERENCE - > https://victorzhou.com/blog/build-an-io-game-part-1/#7-client-state
    this.RENDER_DELAY = 200;

    this.gameUpdates = [];
    this.gameStart = 0;
    this.firstServerTimestamp = 0;

    this.socket = null;
    this.game = game;
  }

  initState() {
    this.gameStart = 0;
    this.firstServerTimestamp = 0;
  }

  processGameUpdate(update) {
    if (!this.firstServerTimestamp) {
      this.firstServerTimestamp = update.t;
      this.gameStart = Date.now();
    }
    this.gameUpdates.push(update);

    // Keep only one game update before the current server time
    const base = this.getBaseUpdate();
    if (base > 0) {
      this.gameUpdates.splice(0, base);
    }
  }

  currentServerTime() {
    return (
      this.firstServerTimestamp +
      (Date.now() - this.gameStart) -
      this.RENDER_DELAY
    );
  }

  // Returns the index of the base update, the first game update before
  // current server time, or -1 if N/A.
  getBaseUpdate() {
    const serverTime = this.currentServerTime();
    for (let i = this.gameUpdates.length - 1; i >= 0; i--) {
      if (this.gameUpdates[i].t <= serverTime) {
        return i;
      }
    }
    return -1;
  }

  getCurrentState() {
    if (!this.firstServerTimestamp) {
      return null;
    }

    const base = this.getBaseUpdate();
    const serverTime = this.currentServerTime();

    // If base is the most recent update we have, use its state.
    // Else, interpolate between its state and the state of (base + 1).
    if (base < 0) {
      return this.gameUpdates[this.gameUpdates.length - 1];
    } else if (base === this.gameUpdates.length - 1) {
      return this.gameUpdates[base];
    } else {
      const baseUpdate = this.gameUpdates[base];
      const next = this.gameUpdates[base + 1];
      const r = (serverTime - baseUpdate.t) / (next.t - baseUpdate.t);

      let units = {};

      for (let id in baseUpdate.units) {
        if (baseUpdate.units.hasOwnProperty(id)) {
          let obj = baseUpdate.units[id];
          if (next.units.hasOwnProperty(id)) {
            let nobj = next.units[id];
            // Interpolate x, y, and angle for smoother movement
            obj[1] = obj[1] + (nobj[1] - obj[1]) * r;
            obj[2] = obj[2] + (nobj[2] - obj[2]) * r;
            // Interpolate angle for smoother rotation
            if (obj[8] !== undefined && nobj[8] !== undefined) {
              obj[8] = this.interpolateDirection(obj[8], nobj[8], r);
            }
            units[id] = obj;
          }
        }
      }
      baseUpdate.units = units; //replaced lerped

      return baseUpdate; //full update
    }
  }

  interpolateObject(object1, object2, ratio) {
    if (!object2) {
      return object1;
    }

    const interpolated = {};
    Object.keys(object1).forEach((key) => {
      if (key === "direction") {
        interpolated[key] = this.interpolateDirection(
          object1[key],
          object2[key],
          ratio
        );
      } else {
        interpolated[key] =
          object1[key] + (object2[key] - object1[key]) * ratio;
      }
    });
    return interpolated;
  }

  interpolateObjectArray(objects1, objects2, ratio) {
    return objects1.map((o) =>
      this.interpolateObject(
        o,
        objects2.find((o2) => o.id === o2.id),
        ratio
      )
    );
  }

  // Determines the best way to rotate (cw or ccw) when interpolating a direction.
  // For example, when rotating from -3 radians to +3 radians, we should really rotate from
  // -3 radians to +3 - 2pi radians.
  interpolateDirection(d1, d2, ratio) {
    const absD = Math.abs(d2 - d1);
    if (absD >= Math.PI) {
      // The angle between the directions is large - we should rotate the other way
      if (d1 > d2) {
        return d1 + (d2 + 2 * Math.PI - d1) * ratio;
      } else {
        return d1 - (d2 - 2 * Math.PI - d1) * ratio;
      }
    } else {
      // Normal interp
      return d1 + (d2 - d1) * ratio;
    }
  }

  async blobToArrayBuffer(blob) {
    try {
      const arrayBuffer = await blob.arrayBuffer();
      return arrayBuffer;
    } catch (error) {
      console.error("Error converting Blob to ArrayBuffer:", error);
      throw error;
    }
  }
  //*********************************************************************************************************************
  //*********************************************************************************************************************
  setupWS() {
    // Replace with your WebSocket server address (e.g., ws://localhost:8080)
    let HOST = "ws://localhost:3000"; //default
    if (location.hostname !== "localhost") {
      HOST = "ws://" + location.hostname + "/ws/"; //use HTTP for speed not HTTPS
    }
    //if(location.host === "game.iceturtlestudios.com"){
    //HOST = "wss://game.iceturtlestudios.com:3000/";
    //HOST = "wss://game.iceturtlestudios.com/ws/";//over HTTPS
    //}

    this.socket = new WebSocket(HOST);
    this.socket.binaryType = "arraybuffer";
    console.log("HOST", HOST);

    setInterval(() => {
      const sendTime = Date.now();
      this.socket.send(JSON.stringify({ type: "ping", timestamp: sendTime }));
    }, 1000); // Send a ping every few seconds

    this.socket.onopen = (event) => {
      console.log("Socket Open");
    };

    this.socket.onmessage = (event) => {
      this.messageHandler(event);
    };

    this.socket.onclose = (event) => {
      console.log("Socket Close", event);
    };

    this.socket.onerror = (error) => {
      console.log("Socket Error", error);
    };
  }

  messageHandler(event) {
    try {
      let d = msgpack.decode(new Uint8Array(event.data));

      switch (d.type) {
        case "fast_update":
          if (this.SKIP_MS) {
            this.processGameUpdate(d);

            let update = this.getCurrentState();
            if (update !== null) {
              this.game.onUpdate(update.id, update.x, update.y, update.view);
            } else {
              console.log("NO STATE");
            }
          } else {
            this.game.onUpdate(d.id, d.x, d.y, d.view);
          }

          break;
        case "pong":
          const receiveTime = Date.now();
          setPing(receiveTime - d.timestamp);
          //console.log(`Ping: ${PING}ms`);
          break;
      }
    } catch (err) {
      if (
        err instanceof RangeError &&
        err.message.includes("BUFFER_SHORTAGE")
      ) {
        console.error(
          "MessagePack decoding error: Incomplete buffer, BUFFER_SHORTAGE."
        );
        // Handle the incomplete buffer scenario, e.g., request more data, or discard.
      } else {
        console.error(
          "An unexpected error occurred during MessagePack decoding:",
          err
        );
        //throw err; // Re-throw other errors if not specifically handled
      }
      return null; // Or throw a custom error, or return a default value
    }
  }
}
