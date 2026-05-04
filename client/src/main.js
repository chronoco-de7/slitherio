import * as PIXI from "pixi.js";
import { AssetManager } from "./utils/assets";
import { MouseController } from "./utils/mouse";
import { Game } from "./game";
import { DataSocket } from "./network/socket";
import { ViewH, ViewW, INPUT } from "./utils/global";

// PIXI Mouse Follower Snake
class SlitherApp {
  constructor() {
    this.app = null;
    this.camera = null;
    this.canvas = document.getElementById("canvas");

    this.assets = new AssetManager();
    this.mouseController = null;
    this.gameController = null;
    this.dataSocket = null;
  }

  init() {
    this.app = new PIXI.Application({
      width: ViewW,
      height: ViewH,
      backgroundColor: 0x000000,
      view: this.canvas,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    document.getElementById("pixi-container").appendChild(this.app.view);

    this.camera = new PIXI.Container();
    this.app.stage.addChild(this.camera);
    this.app.sortableChildren = true;
    this.camera.sortableChildren = true;

    this.gameController = new Game(this.app, this.camera, this.assets);
    this.dataSocket = new DataSocket(this.gameController);
    this.dataSocket.setupWS();

    setInterval(() => {
      if (INPUT && this.dataSocket.socket) {
        // console.log("INPUT", INPUT);
        this.dataSocket.socket.send(
          JSON.stringify({ type: "input", d: INPUT })
        );
      }
    }, 100);

    this.mouseController = new MouseController(this.app, this.camera);

    this.gameController.setWorld();
    this.app.ticker.add(this.gameController.Process.bind(this.gameController));
    console.log("Game initialized!");
  }
}

// Initialize the application when the page loads
document.addEventListener("DOMContentLoaded", () => {
  const app = new SlitherApp();

  const startBtn = document.getElementById("bstart");
  startBtn.addEventListener("click", () => {
    document.getElementById("startup").style.display = "none";
    app.init();
  })
});
