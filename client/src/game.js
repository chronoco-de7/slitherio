import {
  MathLerp,
  RandInt,
  rotate_by_pivot,
  adjustBrightnessRGB,
  adjustSaturation,
} from "./utils/physics";
import * as PIXI from "pixi.js";
import {
  OBJS,
  GD,
  DATA,
  setData,
  LERPP,
  ViewH,
  ViewW,
  MapWH,
  INPUT,
  COLORS,
  COLORS_RGB,
} from "./utils/global";

export class Game {
  constructor(app, camera, assets) {
    // background
    this.background = null;
    this.graphics = null;

    this.assets = assets;
    this.app = app;
    this.camera = camera;
    this.PTX = 0;
    this.PTY = 0;
    this.background = null;
    // small texture cache to avoid repeated asset lookups
    this._tex = new Map();
  }

  getTex(name) {
    if (this._tex.has(name)) return this._tex.get(name);
    const t = this.assets.getImage(name);
    this._tex.set(name, t);
    return t;
  }

  setWorld() {
    this.camera.sortableChildren = true;
    this.background = new PIXI.TilingSprite(
      this.assets.getImage("tex_back"),
      ViewW,
      ViewH
    );
    this.background.position.set(0, 0);
    this.camera.addChild(this.background);

    this.graphics = new PIXI.Graphics();
    this.graphics.lineStyle(2, 0xff0000);
    this.graphics.drawCircle(MapWH / 2, MapWH / 2, MapWH / 2);

    this.camera.addChild(this.graphics);

    const textStyle = new PIXI.TextStyle({
      fontFamily: "Arial",
      fontSize: 14,
      fill: 0xffffff,
      align: "center",
      dropShadow: true,
      dropShadowColor: "#000000",
      dropShadowBlur: 4,
      dropShadowAngle: Math.PI / 6,
      dropShadowDistance: 6,
    });

    GD["info_text"] = new PIXI.Text("Hello, PixiJS!", textStyle);
    GD["info_text"].x = 512;
    GD["info_text"].y = 20;
    GD["info_text"].anchor.set(0.5); // Center the anchor point
    this.app.stage.addChild(GD["info_text"]);

    // const segments = [
    //   [1, 0, 0, 1000, 0, 32, 32, 16, '-2.29', 1, 1, 400, 400, 7, 1, 1, 2, -1],
    //   [1, 10, 0, 999, 0, 32, 32, 16, '-2.29', 1, 1, 400, 500, 7, 0, 0, 3, 2269],
    //   [1, 20, 0, 998, 0, 32, 32, 16, '-2.29', 1, 1, 400, 600, 7, 0, 0, 4, 2269],
    //   [1, 30, 0, 997, 0, 32, 32, 16, '-2.29', 1, 1, 400, 700, 7, 0, 0, 5, 2269],
    //   [1, 40, 0, 996, 0, 32, 32, 16, '-2.29', 1, 1, 400, 800, 7, 0, 0, 6, 2269],
    //   [1, 50, 0, 995, 0, 32, 32, 16, '-2.29', 1, 1, 400, 400, 7, 0, 0, 7, 2269],
    //   [1, 60, 0, 994, 0, 32, 32, 16, '-2.29', 1, 1, 400, 400, 7, 0, 0, 8, 2269],
    //   [1, 70, 0, 993, 0, 32, 32, 16, '-2.29', 1, 1, 400, 400, 7, 0, 0, 9, 2269],
    //   [1, 80, 0, 992, 0, 32, 32, 16, '-2.29', 1, 1, 400, 400, 7, 0, 0, 0, 2269],
    //   [1, 90, 0, 991, 0, 32, 32, 16, '-2.29', 1, 1, 400, 400, 7, 0, 0, 1, 2269],
    //   [1, 100, 0, 990, 0, 32, 32, 16, '-2.29', 1, 1, 400, 400, 7, 0, 0, 2, 2269],

    // ]
    // const snake = this.createSnake(segments, true);
    // this.updateBrightness(snake);
    // console.log(snake);
    // setTimeout(() => {
    //   this.updateSnake(snake);
    // }, 1000);
  }

  Process() {
    //Update Objects to tx/ty
    let id, obj;
    for (id in OBJS.dynamics) {
      if (OBJS.dynamics.hasOwnProperty(id)) {
        obj = OBJS.dynamics[id];
        obj.x = MathLerp(obj.x, obj.tx, LERPP);
        obj.y = MathLerp(obj.y, obj.ty, LERPP);
      }
    }

    for (id in OBJS.snakes) {
      if (OBJS.snakes.hasOwnProperty(id)) {
        obj = OBJS.snakes[id];
        this.updateSnake(obj);
        this.updateBrightness(obj);
      }
    }

    //Clean up removed Ids
    if (DATA) {
      this.CleanGroupObj(OBJS.dynamics, DATA.dynamics);
      this.CleanGroupObj(OBJS.snakes, DATA.snakes);
    }

    this.camera.pivot.x = MathLerp(this.camera.pivot.x, this.PTX, 0.1);
    this.camera.pivot.y = MathLerp(this.camera.pivot.y, this.PTY, 0.1);
    this.camera.x = this.app.screen.width / 2;
    this.camera.y = this.app.screen.height / 2;

    const btk = 1024; // background tile size
    const vx = this.camera.pivot.x - ViewW / 2;
    const vy = this.camera.pivot.y - ViewH / 2;
    const ox = Math.floor(vx / btk);
    const oy = Math.floor(vy / btk);

    this.background.tilePosition.x = ox * btk - vx;
    this.background.tilePosition.y = oy * btk - vy;
    this.background.x = this.camera.pivot.x - ViewW / 2;
    this.background.y = this.camera.pivot.y - ViewH / 2;
  }

  CleanGroupObj(Group, sGroup) {
    if (!Group || !sGroup) return;
    //auto clean up removed units
    let remove = [];
    for (const uid in Group) {
      if (!Group.hasOwnProperty(uid)) continue;
      // sGroup keys are numeric; use loose equality via == for fewer conversions
      if (sGroup[uid] === undefined) remove.push(uid);
    }
    for (let i = 0; i < remove.length; i++) {
      let kk = remove[i];
      let obj = Group[kk];
      if (obj.hasOwnProperty("head")) { // snake
        this.removeSnake(obj);
      } else {                          // dynamic
        if (obj.parent) {
          obj.parent.removeChild(obj);
        }
        obj.destroy();
      }

      delete Group[kk]; //remove
    }
  }

  onUpdate(pid, x, y, d) {
    let obj;
    let fspeed = 0.1;

    // ===== pid =====
    // Player ID ==> head of snake
    // ===== d.units[id] =====
    // 0: 1         type
    // 1: 7492      x
    // 2: 8006      y
    // 3: 1000      z
    // 4: 0         r
    // 5: 32        width
    // 6: 32        height
    // 7: 16        radius
    // 8: "-2.84"   angle
    // 9: 1         hp
    // 10: 1        max_hp
    // 11: 6842     tx
    // 12: 7803     ty
    // 13: 8        color-index
    // 14: 1        isLead ? head : body
    // 15: 0        glow on/off
    // 16: 8        tint bright
    // 17: 335      owner

    for (const id in d.dynamics) {
      if (!d.dynamics.hasOwnProperty(id)) continue;
      obj = d.dynamics[id];
      if (OBJS.dynamics.hasOwnProperty(id)) {
        let fObj = OBJS.dynamics[id];
        fObj.tx = obj[1];
        fObj.ty = obj[2];
        fObj.width = obj[5];
        fObj.height = obj[6];

        //fade in / out
        if (fObj.ADIR === 0) {
          fObj.alpha -= fspeed;
          if (fObj.alpha < 0.2) {
            fObj.alpha = 0.2;
            fObj.ADIR = 1;
          }
        } else {
          fObj.alpha += fspeed;
          if (fObj.alpha > 1) {
            fObj.alpha = 1;
            fObj.ADIR = 0;
          }
        }
      } else {
        OBJS.dynamics[id] = this.createCircle(
          "tex_food",
          obj[1],
          obj[2],
          obj[3],
          1
        );
        OBJS.dynamics[id].tint = COLORS[RandInt(COLORS.length - 1)];
        OBJS.dynamics[id].tx = obj[1];
        OBJS.dynamics[id].ty = obj[2];
        OBJS.dynamics[id].width = obj[5];
        OBJS.dynamics[id].height = obj[6];
        OBJS.dynamics[id].TYPE = obj[0];
        OBJS.dynamics[id].alpha = 0.5;
        OBJS.dynamics[id].ADIR = RandInt(1);
      }
    }

    // Build snakes in a single pass: head entries (owner === -1) create arrays, child entries push to owner
    const snakes = {};
    for (const key in d.units) {
      if (!d.units.hasOwnProperty(key)) continue;
      const seg = d.units[key];
      const owner = seg[17];
      if (owner === -1) {
        snakes[key] = [seg];
      } else {
        // If owner already created, push; otherwise create placeholder array to be merged if head appears later
        if (!snakes[owner]) snakes[owner] = [];
        snakes[owner].push(seg);
      }
    }
    setData({ ...d, snakes });
    for (const id in snakes) {
      if (!snakes.hasOwnProperty(id)) continue;
      const s = snakes[id];
      s.sort((a, b) => b[3] - a[3]); // sort by z-index

      if (OBJS.snakes.hasOwnProperty(id)) {
        // Update snake
        let snake = OBJS.snakes[id];
        this.moveSnake(snake, s);
      } else {
        // Create snake
        const snake = this.createSnake(s, id === pid.toString());
        OBJS.snakes[id] = snake;
      }

      if (id === pid.toString()) {
        const headSeg = s[0];
        this.PTX = headSeg[1];
        this.PTY = headSeg[2];
      }
    }
  }

  createCircle(image, x, y, z, w, h, rot = 0) {
    const texture = this.getTex(image);
    const sprite = new PIXI.Sprite(texture);
    sprite.position.set(x, y);
    sprite.anchor.set(0.5);
    sprite.width = w;
    sprite.height = h;
    sprite.rotation = rot;
    sprite.zIndex = z;
    this.camera.addChild(sprite);

    sprite.REMOVE = 0;
    return sprite;
  }

  createCapsule(image, x1, y1, x2, y2, z = 1000, thickness = 20) {
    const texture = this.getTex(image);
    const width = texture.width;
    let node = new PIXI.NineSlicePlane(
      texture,
      width * 0.5,
      width * 0.5,
      width * 0.5,
      width * 0.5
    );

    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    node.x = (x1 + x2) / 2;
    node.y = (y1 + y2) / 2;
    node.width = len + thickness;
    node.height = thickness;
    node.zIndex = z;
    node.pivot.set(node.width / 2, node.height / 2);
    node.rotation = angle;

    return node;
  }

  createSequence(image, segments, glow = false) {
    const container = new PIXI.Container();
    container.sortableChildren = true; // Enable zIndex sorting for this container
    if (!segments || segments.length < 2) return container;
    const nodes = [];

    let thickness = segments[0][5];
    if (glow) thickness += 80;
    const color = segments[0][13];
    const length = Math.max(0, segments.length - 1);

    for (let i = 0; i < length; i++) {
      const seg1 = segments[i];
      const seg2 = segments[i + 1];
      if (!seg1 || !seg2) continue;

      const [_, x1, y1, z] = seg1;
      const [__, x2, y2] = seg2;

      let node = this.createCapsule(image, x1, y1, x2, y2, z, thickness);
      if (glow) {
        if (i > 0 && i < length) node.alpha = 0.2;
        else node.alpha = 0.3;
      } else { node.alpha = 1; }

      node.tint = COLORS[color];
      node.zIndex = z;

      container.addChild(node);
      nodes.push(node);
    }

    container.zIndex = segments[0][3];
    container.nodes = nodes;
    // Set container zIndex to the head's z value to ensure proper layering with other game objects
    this.camera.addChild(container);
    this.camera.sortChildren();

    return container;
  }

  updateSequence(container, image, segments, glow) {
    if (!segments || segments.length < 2) return container;
    const nodes = container.nodes || [];
    const needed = Math.max(0, segments.length - 1);

    while (nodes.length < needed) {
      let node = this.createCapsule(image, 0, 0, 0, 0);
      container.addChild(node);
      nodes.push(node);
    }

    for (let i = needed; i < nodes.length; i++) {
      nodes[i].visible = false;
    }

    let thickness = segments[0][5];
    if (glow) thickness += 80;
    const color = segments[0][13];
    for (let i = 0; i < needed; i++) {
      const seg1 = segments[i];
      const seg2 = segments[i + 1];
      if (!seg1 || !seg2) continue;

      const [_, x1, y1, z] = seg1;
      const [__, x2, y2] = seg2;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      const node = nodes[i];
      node.visible = true;

      node.width = len + thickness;
      node.height = thickness;
      node.x = (x1 + x2) / 2;
      node.y = (y1 + y2) / 2;
      node.rotation = angle;
      node.pivot.set(node.width / 2, node.height / 2);
      node.zIndex = z + (needed - i);
      node.tint = COLORS[color];

      if (glow) {
        if (i > 0 && i < length) node.alpha = 0.2;
        else node.alpha = 0.3;
      } else { node.alpha = 1; }

      if (len < 100) {
        node.visible = true;
      } else {
        node.visible = false;
      }
    }

    // Update container zIndex to match head's z value for proper layering
    container.zIndex = segments[0][3];

    // Sort children after updating zIndex values to ensure proper rendering order
    container.sortChildren();
    return container;
  }

  updateBrightness(snake) {
    const { body, head, segments, fast_mode } = snake;
    const index = segments[0][13];
    const color = COLORS_RGB[index];
    const nodes = body.nodes;
    if (!nodes) return;

    const length = nodes.length;
    for (let i = 0; i < length; i++) {
      let node = nodes[i];
      const seg = segments[i];
      if (!node || !seg) continue;

      if (fast_mode) {
        const bright = segments[i][16];
        let value = bright < 5 ? (10 - bright) : bright;
        // node.tint = adjustBrightnessRGB(color[0], color[1], color[2], value * 8 - 40);
        const tint = adjustSaturation(color[0], color[1], color[2], (value - 5) / 30);
        node.tint = tint;

        if (head) head.tint = tint;
      } else {
        const tint = COLORS[index];
        node.tint = tint;
        if (head) head.tint = tint;
      }
    }
  }

  createSnake(segments, player) {
    // Snake glow
    const glow = this.createSequence("tex_glow", segments, true);
    glow.visible = true;
    glow.alpha = 0.1;

    // Snake body
    const body = this.createSequence("tex_head", segments, false); // create capsule array with points

    // variables
    const x = segments[0][1];
    const y = segments[0][2];
    const z = segments[0][3];
    const w = segments[0][5];
    const h = segments[0][6];
    const a = segments[0][8];
    const index = segments[0][13];
    const isHeader = segments[0][14];

    // Snake head
    let head = isHeader ? this.createCircle("tex_head", x, y, z + 1, w, h, a) : null;
    if (head) head.tint = COLORS[index];

    // Snake eyes
    let eyes = null, left_eye = null, right_eye = null;
    if (isHeader) {
      if (player) {
        // create dynamic two eyes
        left_eye = this.createCircle("tex_one_eye", x, y, z + 1, w, h);
        const lxy = rotate_by_pivot(x, y, a, w / 5, -w / 5);
        left_eye.x = lxy[0]; left_eye.y = lxy[1];
        left_eye.width = w; left_eye.height = h;

        right_eye = this.createCircle("tex_one_eye", x, y, z + 1, w, h);
        const rxy = rotate_by_pivot(x, y, a, w / 5, w / 5);
        right_eye.x = rxy[0]; right_eye.y = rxy[1];
        right_eye.width = w; right_eye.height = h;
      } else {
        // create static eyes
        eyes = this.createCircle("tex_two_eyes", x, y, z + 1, w, h, a);
        eyes.x = x; eyes.y = y; eyes.width = w; eyes.height = h;
      }
    }

    // Snake attributes
    let glow_up = 1;
    let fast_mode = segments[0][15];

    return { glow, body, head, eyes, left_eye, right_eye, glow_up, fast_mode, player, segments };
  }

  updateSnake(snake) {  // Process
    let { glow, body, head, eyes, left_eye, right_eye, glow_up, fast_mode, player, segments } = snake;

    // Update segments
    for (let i = 0; i < segments.length; i++) {
      const x = segments[i][1];
      const y = segments[i][2];
      const tx = segments[i][11];
      const ty = segments[i][12];

      segments[i][1] = MathLerp(x, tx, LERPP);
      segments[i][2] = MathLerp(y, ty, LERPP);
    }

    // Snake variables
    const x = segments[0][1];
    const y = segments[0][2];
    const z = segments[0][3];
    const w = segments[0][5];
    const h = segments[0][6];
    const a = segments[0][8];
    const isHeader = segments[0][14];

    if (glow) {
      glow = this.updateSequence(glow, "tex_glow", segments, true);
    }

    if (body) {
      body = this.updateSequence(body, "tex_head", segments, false);
    }

    if (!head && isHeader) {
      head = this.createCircle("tex_head", x, y, z, w, h, a);
    }
    if (head) {
      head.x = x; head.y = y; head.width = w; head.height = h; head.rotation = a;
    }

    if (!eyes && !player && isHeader) {
      eyes = this.createCircle("tex_two_eyes", x, y, z + 1, w, h, a);
    }
    if (eyes) {
      eyes.x = x; eyes.y = y; eyes.width = w; eyes.height = h; eyes.rotation = a;
    }

    if (left_eye) {
      const lxy = rotate_by_pivot(x, y, a, w / 4, -w / 5);
      left_eye.x = lxy[0]; left_eye.y = lxy[1];
      left_eye.width = w; left_eye.height = h;
      if (INPUT) {
        left_eye.rotation = Math.atan2(-INPUT[1], -INPUT[0]);
      }
    }

    if (right_eye) {
      const rxy = rotate_by_pivot(x, y, a, w / 4, w / 5);
      right_eye.x = rxy[0]; right_eye.y = rxy[1];
      right_eye.width = w; right_eye.height = h;
      if (INPUT) {
        right_eye.rotation = Math.atan2(-INPUT[1], -INPUT[0]);
      }
    }

    if (fast_mode === 0) {
      body.alpha = 0.95;
    }

    if (fast_mode === 1) {
      body.alpha = 1;
      glow_up = 1;
      this.updateBrightness(snake);
    }

    if (fast_mode === 0 && glow_up === 1) {
      glow_up = 0;
      this.updateBrightness(snake);
    }

    const glow_speed = 0.1;
    if (glow_up === 1) {
      if (!glow.visible) glow.visible = true;
      if (glow.alpha < 1) glow.alpha += glow_speed;
      if (glow.alpha > 1) glow.alpha = 1;
    } else {
      if (glow.alpha > 0) glow.alpha -= glow_speed;
      if (glow.alpha < 0) {
        glow.alpha = 0;
        glow.visible = false;
      }
    }
  }

  moveSnake(snake, new_segs) {
    if (!snake.segments) snake.segments = [];
    const segments = snake.segments;
  
    const len_org = segments.length;
    const len_new = new_segs.length;
  
    for (let i = 0; i < len_new; i++) {
      if (i < len_org) {
        segments[i][11] = new_segs[i][1];
        segments[i][12] = new_segs[i][2];
        segments[i][3]  = new_segs[i][3];
        segments[i][5]  = new_segs[i][5];
        segments[i][6]  = new_segs[i][6];
        segments[i][8]  = new_segs[i][8];
        segments[i][16] = new_segs[i][16];
      } else {
        segments.push(new_segs[i]);
        segments[i][1] = segments[i - 1][1];
        segments[i][2] = segments[i - 1][2];
      }
    }
    if (len_new < len_org) {
      segments.splice(len_new, len_org - len_new);
    }
  
    snake.fast_mode = new_segs[0][15];
  }

  removeSnake(snake) {
    const { glow, body, head, eyes, left_eye, right_eye } = snake;

    if (glow) {
      if (glow.parent) {
        glow.parent.removeChild(glow);
      }
      glow.destroy();
    }

    if (body) {
      if (body.parent) {
        body.parent.removeChild(body);
      }
      body.destroy();
    }

    if (head) {
      if (head.parent) {
        head.parent.removeChild(head);
      }
      head.destroy();
    }

    if (eyes) {
      if (eyes.parent) {
        eyes.parent.removeChild(eyes);
      }
      eyes.destroy();
    }

    if (left_eye) {
      if (left_eye.parent) {
        left_eye.parent.removeChild(left_eye);
      }
      left_eye.destroy();
    }

    if (right_eye) {
      if (right_eye.parent) {
        right_eye.parent.removeChild(right_eye);
      }
      right_eye.destroy();
    }
  }
}
