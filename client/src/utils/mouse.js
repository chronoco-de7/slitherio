import * as PIXI from "pixi.js";
import { DATA, OBJS, PING, GD, INPUT, MapWH, setInput } from "./global";

export class MouseController {
  constructor(app, camera) {
    this.app = app;
    this.camera = camera;

    this.isPressed = 0;

    this.mousePad = new PIXI.Sprite(PIXI.Texture.WHITE);
    this.mousePad.width = MapWH;
    this.mousePad.height = MapWH;
    // Tint it to whatever color you want, here red
    this.mousePad.tint = 0x111111;
    // Add a click handler
    this.mousePad.interactive = true;

    this.mousePad.on("pointerdown", this.pointerDown.bind(this));
    this.mousePad.on("pointermove", this.pointerMove.bind(this));
    this.mousePad.on("pointerup", this.pointerUp.bind(this));
    this.mousePad.on("pointerout", this.pointerOut.bind(this));
    this.camera.addChild(this.mousePad);
    this.mousePad.addEventListener("wheel", this.wheel.bind(this));
  }

  pointerDown(event) {
    const mx = Math.floor(event.data.global.x);
    const my = Math.floor(event.data.global.y);
    this.isPressed = 1;
    if (
      mx > 0 &&
      my > 0 &&
      mx < this.app.screen.width &&
      my < this.app.screen.height
    ) {
      const ox = this.app.screen.width / 2 - mx;
      const oy = this.app.screen.height / 2 - my;
      setInput([ox, oy, this.isPressed]);
    }
  }

  pointerMove(event) {
    const mx = Math.floor(event.data.global.x);
    const my = Math.floor(event.data.global.y);
    if (
      mx > 0 &&
      my > 0 &&
      mx < this.app.screen.width &&
      my < this.app.screen.height
    ) {
      //console.log(`Mouse X: ${mx}, Mouse Y: ${my}`);
      let dc = Object.keys(OBJS.dynamics).length;
      let uc = Object.keys(OBJS.units).length;
      if (DATA) {
        dc = dc + "/" + Object.keys(DATA.dynamics).length;
        uc = uc + "/" + Object.keys(DATA.units).length;
      }
      const ox = this.app.screen.width / 2 - mx;
      const oy = this.app.screen.height / 2 - my;
      let str = "[ " + mx + ", " + my + " ] dcount: " + dc + " ucount: " + uc;
      str = str + " offset: " + ox + "," + oy;
      str = str + " Zoom: " + this.camera.scale.x.toFixed(2);
      str = str + " Ping: " + PING + " ms";
      GD["info_text"].text = str;
      setInput([ox, oy, this.isPressed]);
    }
  }

  pointerUp(event) {
    let mx = Math.floor(event.data.global.x);
    let my = Math.floor(event.data.global.y);
    // console.log(`Mouse X: ${mx}, Mouse Y: ${my}`);
    this.isPressed = 0;
    if (
      mx > 0 &&
      my > 0 &&
      mx < this.app.screen.width &&
      my < this.app.screen.height
    ) {
      let ox = this.app.screen.width / 2 - mx;
      let oy = this.app.screen.height / 2 - my;
      setInput([ox, oy, this.isPressed]);
    }
  }

  pointerOut(event) {
    let mx = Math.floor(event.data.global.x);
    let my = Math.floor(event.data.global.y);
    // console.log(`OUT Mouse X: ${mx}, Mouse Y: ${my}`);
    this.isPressed = 0;
    if (
      mx > 0 &&
      my > 0 &&
      mx < this.app.screen.width &&
      my < this.app.screen.height
    ) {
      let ox = this.app.screen.width / 2 - mx;
      let oy = this.app.screen.height / 2 - my;
      setInput([ox, oy, this.isPressed]);
    }
  }

  wheel(event) {
    event.preventDefault(); // Prevent page scrolling
    const zoomFactor = 1.2; // Adjust for desired zoom speed

    if (event.deltaY < 0) {
      // Scrolling up (zoom in)
      if (this.camera.scale.x < 2) {
        this.camera.scale.x *= zoomFactor;
        this.camera.scale.y *= zoomFactor;
      }
    } else {
      // Scrolling down (zoom out)
      if (this.camera.scale.x > 0.7) {
        this.camera.scale.x /= zoomFactor;
        this.camera.scale.y /= zoomFactor;
      }
    }
  }
}
