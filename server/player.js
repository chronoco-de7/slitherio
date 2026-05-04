const msgpack = require("msgpack-lite");
//***********************************************************************************************************************
//***********************************************************************************************************************
class PlayerManager {
  constructor(World) {
    this.World = World; //ref
    this.GID = 0;
    this.Players = {};
    // Cache frequently used values
    this.LERPP = 0.05;
    this.updateDataTemplate = {
      type: "fast_update",
      view: null,
      pid: null,
      id: null,
      x: 0,
      y: 0,
      t: 0
    };
  }
  
  // Pre-calculate lerp function for better performance
  static MathLerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
  }
  //------------------------------------------------------------------------------------------------------------------
  //------------------------------------------------------------------------------------------------------------------
  Create(socket, name, type) {
    this.GID++;
    let d = {
      id: this.GID,
      socket: socket,
      uid: -1, //unit id when assigned
      type: type,
      alive: 1,
      remove: 0,
    };
    this.Players[this.GID] = d;
    socket.GID = this.GID; //track

    //Unit spawn
    this.World.PlayerSpawn(d);
    return d; //modify as needed after
  }
  //------------------------------------------------------------------------------------------------------------------
  //------------------------------------------------------------------------------------------------------------------
  Remove(socket) {
    console.log("[Remove Player]: " + socket.GID);
    const player = this.Players[socket.GID];
    if (player) {
      player.remove = 1;
    }
  }
  //------------------------------------------------------------------------------------------------------------------
  //------------------------------------------------------------------------------------------------------------------
  Input(socket, tx, ty, mouse) {
    const player = this.Players[socket.GID];
    if (!player) return;
    
    if (player.uid !== -1) {
      const unit = this.World.GetUnit(player.uid);
      if (unit) {
        unit.tx = unit.x - tx; // offset direction
        unit.ty = unit.y - ty; // offset direction
        if (mouse === 0 || mouse === 1) {
          unit.boost = mouse;
        }
      }
    }
  }
  //------------------------------------------------------------------------------------------------------------------
  //------------------------------------------------------------------------------------------------------------------
  CleanUp() {
    const playersToRemove = [];
    
    // Collect players to remove
    for (const [playerId, player] of Object.entries(this.Players)) {
      if (player.remove === 1) {
        playersToRemove.push(playerId);
      }
    }
    
    // Remove players in batch
    for (const playerId of playersToRemove) {
      delete this.Players[playerId];
    }
  }
  //------------------------------------------------------------------------------------------------------------------
  //------------------------------------------------------------------------------------------------------------------
  UpdatePlayers() {
    const currentTime = Date.now();
    
    //Current Players - optimized iteration
    for (const [playerId, player] of Object.entries(this.Players)) {
      // Skip removed or dead players early
      if (player.remove !== 0 || player.alive !== 1) continue;
      
      // Skip players without units
      if (player.uid === -1) continue;
      
      const unit = this.World.GetUnit(player.uid);
      if (!unit) {
        console.log("player unit is null " + player.uid);
        this.World.PlayerSpawn(player);
        continue;
      }
      
      // Create update data using template for better performance
      const updateData = Object.assign({}, this.updateDataTemplate, {
        view: this.World.GetView(unit),
        pid: playerId,
        id: player.uid,
        x: Math.floor(unit.x),
        y: Math.floor(unit.y),
        t: currentTime
      });
      
      try {
        player.socket.send(msgpack.encode(updateData));
      } catch (error) {
        console.log("Failed to send update to player", playerId, error.message);
        player.remove = 1;
      }
    }

    //CleanUp Closed Players
    this.CleanUp();
  }
}

module.exports = PlayerManager;
