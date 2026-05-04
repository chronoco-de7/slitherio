import * as PIXI from "pixi.js";

export class AssetManager {
  constructor() {
    this.loadAssets();
  }

  async loadAssets() {
    this.images = {
      tex_head: await PIXI.Assets.load('./src/images/snake.png'),
      tex_two_eyes: await PIXI.Assets.load('./src/images/two_eyes.png'),
      tex_one_eye: await PIXI.Assets.load('./src/images/one_eye.png'),
      tex_food: await PIXI.Assets.load('./src/images/food.png'),
      tex_back: await PIXI.Assets.load('./src/images/bk.png'),
      tex_glow: await PIXI.Assets.load('./src/images/glow.png'),
    };
  }

  getImage(name) {
    return this.images[name];
  }

  getSound(name) {
    return this.sounds[name];
  }
}