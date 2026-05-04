import { rgbToHex } from "./physics";

export const OBJS = { units: {}, dynamics: {}, statics: {}, snakes: {} };
export const LERPP = 0.2;
export const GD = {};
export const ViewW = 2048;
export const ViewH = 2048;
export const MapWH = 10000;
export const COLORS = [
  rgbToHex(255, 255, 255), // original white
  rgbToHex(255, 182, 193), // light pink
  rgbToHex(173, 216, 230), // light blue
  rgbToHex(144, 238, 144), // light green
  rgbToHex(255, 218, 185), // peach
  rgbToHex(221, 160, 221), // plum
  rgbToHex(255, 255, 224), // light yellow
  rgbToHex(176, 196, 222), // light steel blue
  rgbToHex(255, 192, 203), // pink
  rgbToHex(152, 251, 152), // pale green
];
export const COLORS_RGB = [
  [255, 255, 255], // original white
  [255, 182, 193], // light pink
  [173, 216, 230], // light blue
  [144, 238, 144], // light green
  [255, 218, 185], // peach
  [221, 160, 221], // plum
  [255, 255, 224], // light yellow
  [176, 196, 222], // light steel blue
  [255, 192, 203], // pink
  [152, 251, 152], // pale green
];
export let DATA = null;
export let PING = -1;
export let INPUT = null;

export function setData(d) {
  DATA = d;
}

export function setPing(p) {
  PING = p;
}

export function setInput(i) {
  INPUT = i;
}
