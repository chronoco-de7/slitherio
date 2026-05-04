export function MathLerp(a, b, t) {
  return a + (b - a) * t;
}

export function RandInt(n) {
  return Math.floor(Math.random() * n);
}

//*********************************************************************************************************************
//*********************************************************************************************************************
export function rotate_by_pivot(px, py, pr, ox, oy) {
  //sets location by rotating around a different pivot point
  //pr = exports.NormalizeDegrees(pr);
  //var c_ = Math.cos(exports.degToRad(pr));
  //var s_ = Math.sin(exports.degToRad(pr));
  let c_ = Math.cos(pr); //use radians
  let s_ = Math.sin(pr);
  let x = px + (ox * c_ - oy * s_);
  let y = py + (oy * c_ + ox * s_);
  return [x, y];
}

export function rgbToHex(r, g, b) {
  const toHex = (c) => c.toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
//*********************************************************************************************************************
//*********************************************************************************************************************
export function adjustBrightnessRGB(r, g, b, amount) {
  // Increase or decrease each component by 'amount'
  let newR = r + amount;
  let newG = g + amount;
  let newB = b + amount;
  
  // Clamp values to 0-255 range
  newR = Math.min(255, Math.max(0, newR));
  newG = Math.min(255, Math.max(0, newG));
  newB = Math.min(255, Math.max(0, newB));
  
  return rgbToHex(newR, newG, newB); //{ r: newR, g: newG, b: newB };
}
//*********************************************************************************************************************
//*********************************************************************************************************************
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return [h, s, l];
}

function hslToRgb(h, s, l) {
  let r, g, b;

  if (s === 0) {
    r = g = b = l; // achromatic
  } else {
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;

    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

export function adjustSaturation(r, g, b, offset) {
  let [h, s, l] = rgbToHsl(r, g, b);
  s = Math.min(1, Math.max(0, s + offset)); // clamp 0–1
  l = Math.min(1, Math.max(0, l - offset));
  // console.log([r, g, b], hslToRgb(h, s, l));
  // return hslToRgb(h, s, l);
  let [rr, gg, bb] = hslToRgb(h, s, l);
  return rgbToHex(rr, gg, bb);
}