// characters.js — Keira, Mila and George, sculpted with sculpt.js.
// Every number here is a dial: positions in metres, colours in hex.
// Output: { root (Object3D named after the character), clips, height_m, tris }
import * as THREE from 'three';
import {
  sphere, ell, cone, tube, box, torus, half, inter, field, loft, plate, heartPlate,
  hex, mix, smooth, evalPart, partGeometry, meshPart, project, makeMaterial, makeSkeleton, clipFrom, ease, lerp,
} from './sculpt.js';

// ---------------- looks (colour + style dials) ----------------
export const LOOKS = {
  keira: {
    skin: '#f1c6a6', blush: '#eaa095', hair: '#3a2216', hairHi: '#6a4430',
    top: 'raglan', shirt: '#2f5d50', shirtTrim: '#2f5d50', shirtAlt: '#efe6d2', shorts: '#2b3550', // baseball tee; the old look was shirt '#5b2333' with gold trim '#c9a24a' and no top
    kicks: 'hightop', shoe: '#2b3550', shoeSole: '#c9a24a', shoeStripe: '#c9a24a', jet: '#ff9a3c',
    eye: '#24160f', brow: '#3a2216', lip: '#a35d5a',
    hairLen: 1.0, hairCover: 1.0, quality: 1,
    faceW: 1, jawW: 0.85, faceLen: 0.87, chin: 0.75, eyeSize: 1.15, eyeGap: 1, eyeY: -0.35, browY: 0, browTilt: 0, nose: 1, mouthW: 1, smile: 0.5, blush: 1, soft: 1,
  },
  mila: {
    skin: '#eab995', blush: '#ec9c8c', hair: '#b98f57', hairHi: '#e6c88f',
    shirt: '#e2566b', shirtTrim: '#2f8f8a', shorts: '#2f6f73',
    shoe: '#f4eee6', shoeSole: '#e1527a', shoeStripe: '#5fc3c9', jet: '#ff9a3c',
    eye: '#24160f', brow: '#7c5a35', lip: '#a8504e', // mouthOpen: true brings back her open grin with teeth
    shades: 1, shadesStyle: 'heart', shadesFrame: '#d62f4f', shadesLens: '#1a0c14',
    hairLen: 1.0, hairCover: 1.0, hairBulk: 1, quality: 1,
    faceW: 1, jawW: 0.85, faceLen: 0.87, chin: 0.75, eyeSize: 1.15, eyeGap: 1, eyeY: -0.35, browY: 0, browTilt: 0, nose: 1, mouthW: 1, smile: 0.8, blush: 1, soft: 1,
  },
  // Halloran Odd, the greengrocer: same build as the girls, grown-up frame
  odd: {
    skin: '#e7bf9c', blush: '#dfa48f', hair: '#8a8078', hairHi: '#a59c93',
    shirt: '#d8cdb6', shirtTrim: '#d8cdb6', shorts: '#3b3440', apron: '#2f6b63', cap: '#6b5a44',
    shoe: '#5c4630', shoeSole: '#2c2a33', shoeStripe: '#4a3826', jet: '#ff9a3c',
    eye: '#24160f', brow: '#8a8078', lip: '#a35d5a', quality: 1, moustache: 1, noMouth: 1,
    faceW: 1, jawW: 1, faceLen: 1, chin: 1, eyeSize: 1, eyeGap: 1, eyeY: 0, browY: 0, browTilt: 0, nose: 1, mouthW: 1, smile: 0, blush: 1, soft: 1,
  },
  // Dot Curdle, the milk lady: short and round in a white dairy coat, milky round glasses
  dot: {
    skin: '#eab995', blush: '#e89a8a', hair: '#c8c2c9', hairHi: '#dedae0',
    shirt: '#f4f0e4', shirtTrim: '#f4f0e4', shorts: '#2a2a33', coat: '#f4f0e4', kerchief: '#b53a2a', cap: '#f4f0e4', capPeak: '#16302c',
    shoe: '#b53a2a', shoeSole: '#2c2a33', shoeStripe: '#8f2c20', jet: '#ff9a3c',
    eye: '#24160f', brow: '#a8a2aa', lip: '#8a3c3a', quality: 1,
    curls: 1, shades: 1, shadesStyle: 'round', shadesFrame: '#2a2a33', shadesLens: '#f6f3ea',
    faceW: 1.08, jawW: 1.05, faceLen: 0.95, chin: 0.9, eyeSize: 1, eyeGap: 1, eyeY: 0, browY: 0.5, browTilt: -0.4, nose: 1.1, mouthW: 1.25, smile: 1.2, blush: 1.3, soft: 1,
  },
  // Opal Molar, the candy shop keeper: tiny, mint pinafore, silver hair piled high, a very wide white smile
  opal: {
    skin: '#eec3a2', blush: '#ea9a90', hair: '#d6d3de', hairHi: '#f0eef4',
    shirt: '#cfc3e0', shirtTrim: '#cfc3e0', shorts: '#e9e2d0', coat: '#a9dccb', buttonYs: [0.87], buttonColor: '#d6b26a', beehive: 1,
    shoe: '#b53a2a', shoeSole: '#7a241a', shoeStripe: '#8f2c20', jet: '#ff9a3c',
    eye: '#24160f', brow: '#b9b5c4', lip: '#8a2f3a', quality: 1, mouthOpen: true,
    faceW: 1.02, jawW: 0.95, faceLen: 0.92, chin: 0.85, eyeSize: 0.95, eyeGap: 1.05, eyeY: 0.2, browY: 0.6, browTilt: -0.5, nose: 0.9, mouthW: 1.9, smile: 1.9, teeth: 3.0, blush: 1.4, soft: 1,
  },
  // Ambrose Proof, the baker: the biggest person on the street, white apron, small white cap
  proof: {
    skin: '#e7bf9c', blush: '#dfa48f', hair: '#5a5048', hairHi: '#7a6e64',
    shirt: '#c9b79a', shirtTrim: '#c9b79a', shorts: '#4a4a58', coat: '#fbf6ea', coatW: 1.12, coatHem: 0.3, buttonYs: [], cap: '#fbf8f0', capPeak: '#fbf8f0',
    shoe: '#2a2a33', shoeSole: '#1b1b22', shoeStripe: '#2a2a33', jet: '#ff9a3c',
    eye: '#24160f', brow: '#5a5048', lip: '#8a4a44', quality: 1,
    faceW: 1.1, jawW: 1.1, faceLen: 1, chin: 1.1, eyeSize: 0.85, eyeGap: 1.05, eyeY: 0, browY: 0, browTilt: -0.3, nose: 1.3, mouthW: 0.9, smile: 0.15, blush: 1.2, soft: 1,
  },
  // Wren, 9, from over the pet shop: yellow raincoat with the hood up, black fringe down to her eyes, rubber boots
  wren: {
    skin: '#efc4a4', blush: '#e89a8a', hair: '#1c1820', hairHi: '#3a3442',
    shirt: '#e8b923', shirtTrim: '#e8b923', shorts: '#2b3550', coat: '#e8b923', coatW: 0.84, coatHem: 0.5, buttonYs: [0.86, 0.72], buttonColor: '#2a2a33', hood: '#e8b923',
    shoe: '#2f5d50', shoeSole: '#1f3d35', shoeStripe: '#2f5d50', jet: '#ff9a3c',
    eye: '#24160f', brow: '#1c1820', lip: '#a35d5a', quality: 1,
    faceW: 1, jawW: 0.85, faceLen: 0.87, chin: 0.75, eyeSize: 1.15, eyeGap: 1, eyeY: -0.35, browY: -0.15, browTilt: 0.45, nose: 1, mouthW: 0.85, smile: 0.1, blush: 0.9, soft: 1,
  },
  // living town (playthrough round 5): three new neighbours on Lakeview Lane
  // Mrs Hazel Thimble, number 15: small and old, short silver curls, round glasses, a lilac cardigan, always knitting
  thimble: {
    skin: '#eec3a6', blush: '#e89a90', hair: '#d9d6dc', hairHi: '#f2f0f4', hairStyle: 'crop',
    shirt: '#a68cb8', shirtTrim: '#a68cb8', shorts: '#6a5a6e', coat: '#a68cb8', coatW: 1.02, coatHem: 0.32, buttonYs: [0.9, 0.78, 0.66], buttonColor: '#f1ead8',
    shoe: '#5a3a4a', shoeSole: '#2c2a33', shoeStripe: '#5a3a4a', jet: '#ff9a3c',
    eye: '#24160f', brow: '#c8c4cc', lip: '#a35d6a', quality: 1,
    shades: 1, shadesStyle: 'round', shadesFrame: '#8a6a3a', shadesLens: '#eef2f4',
    faceW: 1.04, jawW: 0.95, faceLen: 0.95, chin: 0.85, eyeSize: 0.9, eyeGap: 1, eyeY: 0.1, browY: 0.5, browTilt: -0.3, nose: 1.05, mouthW: 1.1, smile: 0.9, blush: 1.3, soft: 1,
  },
  // Mr Barnaby Quill, number 17: the retired postman, tall and thin, grey-blue coat with brass buttons, his old cap, white moustache
  quill: {
    skin: '#e3b898', blush: '#d99a88', hair: '#e8e4dc', hairHi: '#f6f3ee',
    shirt: '#55657e', shirtTrim: '#55657e', shorts: '#2e3442', coat: '#55657e', coatW: 0.96, coatHem: 0.3, buttonYs: [0.92, 0.8, 0.68, 0.56], buttonColor: '#d6b26a', cap: '#3c4a62', capPeak: '#1b1b22',
    shoe: '#2a2a33', shoeSole: '#1b1b22', shoeStripe: '#2a2a33', jet: '#ff9a3c',
    eye: '#24160f', brow: '#e8e4dc', lip: '#a35d5a', quality: 1, moustache: 1, noMouth: 1,
    faceW: 0.98, jawW: 0.95, faceLen: 1.0, chin: 1, eyeSize: 0.95, eyeGap: 1, eyeY: 0, browY: 0.45, browTilt: -0.45, nose: 1.2, mouthW: 1, smile: 0, blush: 1.1, soft: 1,
  },
  // Captain Elsie Brine, number 5: retired ferry captain, sturdy, navy peacoat with gold buttons, a sea-blue cap, grey curls
  brine: {
    skin: '#d9a888', blush: '#d0907e', hair: '#a8a2a6', hairHi: '#c8c2c6',
    shirt: '#1f2a44', shirtTrim: '#1f2a44', shorts: '#232a3c', coat: '#1f2a44', coatW: 1.06, coatHem: 0.4, buttonYs: [0.9, 0.78, 0.66], buttonColor: '#d6b26a', cap: '#f2efe6', capPeak: '#14141a', kerchief: '#d6a83a',
    shoe: '#2a2a33', shoeSole: '#1b1b22', shoeStripe: '#2a2a33', jet: '#ff9a3c',
    eye: '#24160f', brow: '#8a8488', lip: '#8a4a44', quality: 1, curls: 1,
    faceW: 1.06, jawW: 1.05, faceLen: 0.97, chin: 1.0, eyeSize: 0.9, eyeGap: 1, eyeY: 0, browY: 0.3, browTilt: -0.25, nose: 1.1, mouthW: 1.05, smile: 0.8, blush: 1.2, soft: 1,
  },
  // The standalone Couch World family (2026-12-01). Dad: beard, trucker hat, plaid shirt, jeans, grey work socks.
  dad: {
    // round 16 (Luke: "he's the main character so he's got to look polished"): every part redone, flag r16
    r16: 1,
    skin: '#e8b996', blush: '#e0907c', hair: '#6e4329', hairHi: '#a06c45', beardC: '#64412b', beardHi: '#9a6d4a',
    shirt: '#c23a2e', shirtTrim: '#c23a2e', plaid: '#5c1619', plaidLine: '#2c1214', shirtHem: 0.705, hem: 0.15, shorts: '#2f4c7c', belly: 0.6, fit: 1, jeans: 1, tee: '#d9d4cb',
    trucker: '#24406a', truckerFront: '#f3ecdc', truckerPatch: '#e08a2c', beard: 1, moustache: 1, ears: 1, lids: 0.42,
    socks: '#8b8e94', sockToe: '#8b8e94', sockBand: '#c23a2e', boots: '#c98c45', bootSole: '#4a2f1f', bootCollar: '#6b4128', laces: '#7a4b28',
    shoe: '#c98c45', shoeSole: '#4a2f1f', shoeStripe: '#c98c45', jet: '#ff9a3c',
    eye: '#24160f', brow: '#4a2f1f', lip: '#a85e54', quality: 1, browThick: 2.3,
    faceW: 1.05, jawW: 1.05, faceLen: 1.0, chin: 1.05, eyeSize: 1.0, eyeGap: 1.04, eyeY: 0, browY: 0.25, browTilt: -0.35, nose: 1.6, mouthW: 0.95, smile: 0.55, blush: 1.4, soft: 1,
  },
  // Luke 2026-12-03: "keep the old look just in case". Dad as he was up to round 15; build('dadClassic') or the
  // shipped model art/family/dad-round15.glb (copy it over public/cast/dad.glb and rebuild to switch back)
  dadClassic: {
    skin: '#e6b998', blush: '#dd9a86', hair: '#3a2a20', hairHi: '#5a4232',
    shirt: '#a8392e', shirtTrim: '#a8392e', plaid: '#5c1a1c', shirtHem: 0.705, hem: 0.115, shorts: '#34496b', belly: 0.6, fit: 1, jeans: 1,
    trucker: '#27405e', truckerFront: '#efe7d3', truckerPatch: '#d9892b', beard: 1,
    socks: '#8f9296', sockToe: '#efe9dc', sockBand: '#b3352b',
    shoe: '#8f9296', shoeSole: '#8f9296', shoeStripe: '#8f9296', jet: '#ff9a3c',
    eye: '#24160f', brow: '#33241b', lip: '#9a5a52', quality: 1, browThick: 1.5,
    faceW: 1.05, jawW: 1.05, faceLen: 1.0, chin: 1.05, eyeSize: 0.92, eyeGap: 1.02, eyeY: 0, browY: 0.1, browTilt: -0.2, nose: 1.25, mouthW: 0.95, smile: 0.55, blush: 0.9, soft: 1,
  },
  // 2026-12-06: the in-game Dad goes back to the old model (Luke: "i loved the way he moved in game when you drew him 3d"),
  // dressed like Luke's Meshy pictures: front cap with the orange patch, muted red flannel untucked, light worn jeans
  // (not rolled), grey socks with the red band, smudges
  dadWork: {
    skin: '#e6b998', blush: '#dd9a86', hair: '#3a2a20', hairHi: '#5a4232',
    shirt: '#86302a', shirtTrim: '#86302a', plaid: '#4a1918', shirtHem: 0.64, hem: 0.115, shorts: '#5f86b5', belly: 0.15, fit: 1, jeans: 1, smudge: 0, wide: 0.93, thick: 0.95, legW: 0.84, tall: 1.14, headSize: 1.02,   // Luke 2026-12-06: slim, proportions from his Meshy lumberjack picture, no smudges in the climb
    trucker: '#27405e', truckerFront: '#efe7d3', truckerPatch: '#d9892b', beard: 1,
    socks: '#9a9da1', sockToe: '#efe9dc', sockBand: '#b3352b',
    shoe: '#9a9da1', shoeSole: '#9a9da1', shoeStripe: '#9a9da1', jet: '#ff9a3c',
    eye: '#24160f', brow: '#33241b', lip: '#9a5a52', quality: 1, browThick: 1.5,
    faceW: 1.05, jawW: 1.05, faceLen: 1.0, chin: 1.05, eyeSize: 0.92, eyeGap: 1.02, eyeY: 0, browY: 0.1, browTilt: -0.2, nose: 1.25, mouthW: 0.95, smile: 0.55, blush: 0.9, soft: 1,
  },
  // Mom: brunette, long soft waves, a fitted knee-length dress with a flared skirt, flats.
  mom: {
    skin: '#f1c6a8', blush: '#ea9a8e', hair: '#4b2c1d', hairHi: '#8a5a3c',
    dress: '#e0a526', dressBelt: '#7a3a24', shirt: '#e0a526', shirtTrim: '#e0a526', shorts: '#b9861c', sleeve: 0.35, waist: 0.82, bust: 1, legW: 1.14,
    flats: 1, shoe: '#7a3a24', shoeSole: '#4a2216', shoeStripe: '#7a3a24', jet: '#ff9a3c',
    eye: '#24160f', brow: '#4b2c1d', lip: '#c2485a', quality: 1, browThick: 1.0, lashes: 1, lips: 1.5,
    faceW: 0.98, jawW: 0.86, faceLen: 0.93, chin: 0.8, eyeSize: 1.12, eyeGap: 1, eyeY: -0.2, browY: 0.25, browTilt: -0.25, nose: 0.9, mouthW: 1.12, smile: 1.0, blush: 1.1, soft: 1,
  },
  george: {
    fur: '#d9b27c', belly: '#ecd3a6', mask: '#2a211c', tongue: '#e57a88', collar: '#3a5a8a', tag: '#d9b24a',
    boot: '#33313a', jet: '#ff9a3c', eye: '#1a120e', quality: 1,
  },
};

const skinC0 = (look) => hex(look.skin);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// a lighter shade of a cloth colour, for its soft edge glow
const tint = (c, t = 0.35) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), t).getHexString();

// ---------------- the girls ----------------
// Base proportions are Keira's (about 1.31 m). Mila is the same build scaled
// to a 6-year-old (shorter body, relatively bigger head).
function girlFrame(who, look = {}) {
  const EXTRA = { thimble: [[0.98, 0.94, 0.98], 1.02, 1.0], quill: [[0.96, 1.34, 0.96], 1.04, 1.0], brine: [[1.2, 1.1, 1.15], 1.1, 1.18], dad: [[1.3, 1.33, 1.18], 1.07, 1.2], dadClassic: [[1.3, 1.33, 1.18], 1.07, 1.2], dadWork: [[1.3, 1.33, 1.18], 1.07, 1.2], mom: [[0.95, 1.27, 0.96], 1.02, 0.93] };
  if (EXTRA[who]) {
    let [sb, sh, rb] = EXTRA[who];
    // the Couch World Studio's body dials (2026-12-05): taller, wider, a bigger head, chunkier arms and legs
    sb = [sb[0] * (look.wide ?? 1), sb[1] * (look.tall ?? 1), sb[2] * (look.wide ?? 1)]; sh *= look.headSize ?? 1; rb *= look.thick ?? 1;
    const hcY = 1.09 * sb[1] + 0.08 * sh;
    return {
      S: (p) => [p[0] * sb[0], p[1] * sb[1], p[2] * sb[2]],
      Hd: (p) => [p[0] * sh, (p[1] - 1.17) * sh + hcY, p[2] * sh],
      rb, rh: sh, grown: true,
    };
  }
  if (who === 'mila') {
    const sb = [0.91, 0.872, 0.91], sh = 0.975;
    const neckTop = 1.09 * sb[1];
    const hcY = neckTop + 0.096 * sh; // a little more neck: with less, her chin sat on her collar and read as a heavy chin
    return {
      S: (p) => [p[0] * sb[0], p[1] * sb[1], p[2] * sb[2]],
      Hd: (p) => [p[0] * sh, (p[1] - 1.17) * sh + hcY, p[2] * sh],
      rb: 0.92, rh: sh,
    };
  }
  if (who === 'dot') {
    // short and wide: barely taller than Keira, with a slightly bigger head
    const sb = [1.1, 0.9, 1.1], sh = 1.17;
    const hcY = 1.09 * sb[1] + 0.08 * sh;
    return {
      S: (p) => [p[0] * sb[0], p[1] * sb[1], p[2] * sb[2]],
      Hd: (p) => [p[0] * sh, (p[1] - 1.17) * sh + hcY, p[2] * sh],
      rb: 1.1, rh: sh, grown: true,
    };
  }
  if (who === 'opal') {
    // tiny: a head shorter than Mila, with a full-size head
    const sb = [0.86, 0.62, 0.86], sh = 0.98;
    const hcY = 1.09 * sb[1] + 0.08 * sh;
    return {
      S: (p) => [p[0] * sb[0], p[1] * sb[1], p[2] * sb[2]],
      Hd: (p) => [p[0] * sh, (p[1] - 1.17) * sh + hcY, p[2] * sh],
      rb: 0.86, rh: sh, grown: true,
    };
  }
  if (who === 'proof') {
    // tall and very wide, thick arms and legs
    const sb = [1.45, 1.2, 1.3], sh = 1.2;
    const hcY = 1.09 * sb[1] + 0.08 * sh;
    return {
      S: (p) => [p[0] * sb[0], p[1] * sb[1], p[2] * sb[2]],
      Hd: (p) => [p[0] * sh, (p[1] - 1.17) * sh + hcY, p[2] * sh],
      rb: 1.4, rh: sh, grown: true,
    };
  }
  if (who === 'wren') {
    // a child a little taller than Keira, in long sleeves and boots (no rocket shoes)
    const sb = [1.0, 1.05, 1.0], sh = 1.0;
    const hcY = 1.09 * sb[1] + 0.08 * sh;
    return {
      S: (p) => [p[0] * sb[0], p[1] * sb[1], p[2] * sb[2]],
      Hd: (p) => [p[0] * sh, (p[1] - 1.17) * sh + hcY, p[2] * sh],
      rb: 1.0, rh: sh, grown: true,
    };
  }
  if (who === 'odd') {
    // very tall and narrow: long legs and trunk, a head only a little bigger than Keira's
    const sb = [1.0, 1.42, 1.0], sh = 1.05;
    const hcY = 1.09 * sb[1] + 0.08 * sh;
    return {
      S: (p) => [p[0] * sb[0], p[1] * sb[1], p[2] * sb[2]],
      Hd: (p) => [p[0] * sh, (p[1] - 1.17) * sh + hcY, p[2] * sh],
      rb: 1.06, rh: sh, grown: true,
    };
  }
  return { S: (p) => p, Hd: (p) => p, rb: 1, rh: 1 };
}

function girlBones(F) {
  const { S, Hd } = F;
  const B = [
    ['Root', null, [0, 0, 0]],
    ['Hips', 'Root', S([0, 0.68, 0])],
    ['Spine', 'Hips', S([0, 0.80, 0])],
    ['Chest', 'Spine', S([0, 0.93, 0])],
    ['Neck', 'Chest', S([0, 1.03, -0.005])],
    ['Head', 'Neck', Hd([0, 1.10, -0.005])],
    ['Eye_L', 'Head', Hd([0.034, 1.153, 0.09])],
    ['Eye_R', 'Head', Hd([-0.034, 1.153, 0.09])],
  ];
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    B.push(['UpperArm_' + L, 'Chest', S([s * 0.145, 0.995, -0.005])]);
    B.push(['LowerArm_' + L, 'UpperArm_' + L, S([s * 0.172, 0.80, -0.012])]);
    B.push(['Hand_' + L, 'LowerArm_' + L, S([s * 0.186, 0.635, 0.0])]);
    B.push(['UpperLeg_' + L, 'Hips', S([s * 0.066, 0.66, 0])]);
    B.push(['LowerLeg_' + L, 'UpperLeg_' + L, S([s * 0.06, 0.37, 0.008])]);
    B.push(['Foot_' + L, 'LowerLeg_' + L, S([s * 0.058, 0.09, -0.005])]);
    if (!F.grown) B.push(['Flame_' + L, 'Foot_' + L, [s * 0.058 * (F.S([1, 0, 0])[0]), 0.0, S([0, 0, 0.012])[2]]]);
  }
  return B;
}

function girlParts(who, look, F) {
  const { S, Hd, rh } = F; let { rb } = F;
  const q = look.quality || 1;
  const parts = [];
  const C = (c) => hex(c);
  // face dials (1 or 0 = as designed); the studio's sliders drive these
  const fw = look.faceW ?? 1, chinK = look.chin ?? 1, eyeK = look.eyeSize ?? 1, gapK = look.eyeGap ?? 1, eyeDy = (look.eyeY ?? 0) * 0.012,
    browDy = (look.browY ?? 0) * 0.01, browT = (look.browTilt ?? 0) * 0.006, noseK = look.nose ?? 1, mouthK = look.mouthW ?? 1, smileK = look.smile ?? 0.5, blushK = look.blush ?? 1, softK = look.soft ?? 1;
  const eyeX = 0.034 * gapK, eyeYy = 1.153 + eyeDy;
  // round 16: where Dad's beard starts (under the nose in front, up to the sideburns at the ears); his hair stops there
  const beardEdge = (p) => { const a = Math.abs(Math.atan2(p[0], p[2] - Hd([0, 0, 0])[2])); return Hd([0, 0, 0])[1] + (1.108 + 0.07 * smooth(0.62, 1.4, a)) * rh; };

  // ---- skin: head, neck, arms, hands, legs ----
  // The head is its own finely meshed part so the face holds up close; hands likewise.
  const skinOps = [], limbOps = [], handOps = [];
  let add = (prim, bone, k = 0.02) => skinOps.push({ add: prim, bone, k });
  add(sphere(Hd([0, 1.19, -0.008]), 0.107 * rh), 'Head', 0);
  // jawW narrows the lower face, faceLen shortens it: together they set how full the cheeks and jaw read
  const jawW = look.jawW ?? 1, faceLen = look.faceLen ?? 1, lowY = 1.135 + (1 - faceLen) * 0.05;
  add(ell(Hd([0, lowY, 0.012]), [0.088 * rh * fw * (0.45 + 0.55 * jawW), 0.092 * rh * faceLen, 0.088 * rh]), 'Head', 0.06);
  add(ell(Hd([0, 1.084 + (1 - faceLen) * 0.085 - (chinK - 1) * 0.012, 0.022]), [0.056 * rh * fw * jawW * (0.7 + 0.3 * chinK), 0.036 * rh * chinK, 0.05 * rh]), 'Head', 0.08);
  add(cone(S([0, 0.965, -0.005]), Hd([0, 1.10, -0.012]), 0.036 * rb, 0.032 * rb), 'Neck', 0.03);
  // round 16: Dad's ears stick out a little under the hat (marked, so the hair and beard do not grow over them)
  if (look.ears) for (const s of [1, -1]) skinOps.push({ add: ell(Hd([s * 0.106, 1.152, -0.022]), [0.016 * rh, 0.03 * rh, 0.021 * rh], [0, s * -18, s * -8]), bone: 'Head', k: 0.012, ear: true });
  // round 16: a thicker neck for Dad, so the head does not sit on a stalk
  if (look.r16) skinOps.push({ add: cone(S([0, 0.975, -0.008]), Hd([0, 1.09, -0.02]), 0.05 * rb, 0.044 * rb), bone: 'Neck', k: 0.03 });
  add = (prim, bone, k = 0.02) => limbOps.push({ add: prim, bone, k });
  const hadd = (prim, bone, k = 0.02) => handOps.push({ add: prim, bone, k });
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    hadd(cone(S([s * 0.145, 0.995, -0.005]), S([s * 0.172, 0.80, -0.012]), 0.037 * rb, 0.028 * rb), 'UpperArm_' + L, 0.0);
    hadd(cone(S([s * 0.172, 0.80, -0.012]), S([s * 0.186, 0.638, 0.0]), 0.028 * rb, 0.022 * rb), 'LowerArm_' + L, 0.012);
    hadd(ell(S([s * 0.177, 0.745, -0.006]), [0.029 * rb, 0.05 * rb, 0.028 * rb]), 'LowerArm_' + L, 0.02);
    if (look.r16 || look.rolled) hadd(ell(S([s * 0.179, 0.718, -0.005]), [0.034 * rb, 0.06 * rb, 0.032 * rb]), 'LowerArm_' + L, 0.03);   // round 16: a working man's forearms
    // hand: wrist stub, palm, four soft fingers curled a little, and a thumb
    const Hb = 'Hand_' + L;
    { const rb0 = rb; rb = rb0 * (look.r16 ? 1.12 : (look.handK ?? 1));
    hadd(ell(S([s * 0.189, 0.598, 0.004]), [0.0135 * rb, 0.03 * rb, 0.027 * rb], [0, 0, s * 4]), Hb, 0.022);
    for (let f = 0; f < 4; f++) {
      const z = 0.024 - f * 0.0135, len = [0.03, 0.036, 0.033, 0.025][f], r = [0.0068, 0.0072, 0.0068, 0.006][f];
      hadd(tube([S([s * 0.19, 0.578, z]), S([s * 0.189, 0.578 - len * 0.6, z * 1.04]), S([s * 0.184, 0.578 - len, z * 1.04])], [r * rb, r * 0.96 * rb, r * 0.82 * rb]), Hb, 0.006);
    }
    hadd(tube([S([s * 0.186, 0.612, 0.024]), S([s * 0.182, 0.592, 0.04]), S([s * 0.179, 0.571, 0.044])], [0.0095 * rb, 0.0082 * rb, 0.0068 * rb]), Hb, 0.012);
    rb = rb0; }
    const lw = (look.legW ?? 1) * rb;
    add(cone(S([s * 0.066, 0.66, 0]), S([s * 0.06, 0.37, 0.008]), 0.056 * lw, 0.04 * lw), 'UpperLeg_' + L, 0.0);
    add(cone(S([s * 0.06, 0.37, 0.008]), S([s * 0.058, 0.09, -0.005]), 0.039 * lw, 0.026 * lw), 'LowerLeg_' + L, 0.02);
    add(ell(S([s * 0.06, 0.28, -0.012]), [0.037 * lw, 0.075 * lw, 0.036 * lw]), 'LowerLeg_' + L, 0.04);
    if (look.flats) { const x = S([s * 0.058, 0, 0])[0];
      add(cone(S([s * 0.058, 0.09, -0.005]), [x, 0.05, 0.0], 0.026 * lw, 0.027 * rb), 'LowerLeg_' + L, 0.01);
      add(ell([x, 0.034, 0.026], [0.03 * rb, 0.03, 0.074 * rb]), 'Foot_' + L, 0.02); }
  }
  const skinPart = { name: 'head', h: 0.0052 / q, ne: 0.0035, ops: skinOps, blend: 0.016 };
  // nose: find the face surface first, then add a soft bump
  const noseHit = project(skinPart, Hd([0, 1.128, 0.3]), [0, 0, -1]);
  if (noseHit) skinOps.push({ add: sphere([noseHit.p[0], noseHit.p[1] - (look.r16 ? 0.004 : 0), noseHit.p[2] - 0.0095 * rh - (1 - Math.min(1, noseK)) * 0.012 + (look.r16 ? 0.006 : 0)], 0.0125 * rh * Math.max(0.6, noseK)), bone: 'Head', k: look.r16 ? 0.014 : 0.026 });
  const blushL = Hd([0.056, 1.118, 0.075]), blushR = Hd([-0.056, 1.118, 0.075]);
  const skinC = C(look.skin), blushC = C(look.blush);
  skinPart.color = (p) => {
    const d = Math.min(Math.hypot(p[0] - blushL[0], p[1] - blushL[1], p[2] - blushL[2]), Math.hypot(p[0] - blushR[0], p[1] - blushR[1], p[2] - blushR[2]));
    let c = mix(skinC, blushC, (1 - smooth(0.006, 0.03 * rh, d)) * 0.42 * blushK);
    if (look.r16 && noseHit) { const dn = Math.hypot(p[0] - noseHit.p[0], p[1] - noseHit.p[1] + 0.004, p[2] - noseHit.p[2] - 0.012); c = mix(c, blushC, (1 - smooth(0.004, 0.022, dn)) * 0.55); }   // round 16: a rosy nose
    // a touch of warmth at knees and elbows
    return c;
  };
  // Skin is lit softly on purpose: no grey sheen, and a little of its own warmth so the shadow side never turns to stubble.
  skinPart.mat = { name: 'skin', rough: 0.7, emissive: look.skin, ei: 0.13 };
  // The face is shaded as one smooth front: below the eyes the normals lean up and forward, so the jaw and chin
  // catch the same light as the cheeks instead of darkening into a five o'clock shadow.
  { const hc = Hd([0, 1.15, 0]), y0 = Hd([0, 1.162, 0])[1], y1 = Hd([0, 1.118, 0])[1], yn = Hd([0, 1.052, 0])[1], yn2 = Hd([0, 1.03, 0])[1];
    skinPart.normal = (p, n) => {
      let k = smooth(y0, y1, p[1]) * smooth(hc[2] + 0.0, hc[2] + 0.05 * rh, p[2]) * smooth(yn2, yn, p[1]) * 0.78 * softK;
      if (look.r16 && noseHit) k *= smooth(0.012, 0.026, Math.hypot(p[0] - noseHit.p[0], p[1] - noseHit.p[1] + 0.004));   // round 16: Dad's nose keeps its own shading
      if (k <= 0) return n;
      let tx = (p[0] - hc[0]) * 5.5, ty = 0.42, tz = 1; const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
      const x = n[0] + (tx - n[0]) * k, y = n[1] + (ty - n[1]) * k, z = n[2] + (tz - n[2]) * k, l = Math.hypot(x, y, z) || 1;
      return [x / l, y / l, z / l];
    }; }
  parts.push(skinPart);
  const skinMat = skinPart.mat;
  parts.push({ name: 'skin', h: 0.0085 / q, ne: 0.003, ops: limbOps, blend: 0.016, colorHex: look.skin, mat: skinMat });
  parts.push({ name: 'arms', h: 0.0036 / q, ne: 0.0022, ops: handOps, blend: 0.014, colorHex: look.skin, mat: skinMat });

  // ---- face features (painted onto the face by projection) ----
  const face = (x, y) => project(skinPart, Hd([x, y, 0.3]), [0, 0, -1]);
  const eyesOps = [], shineOps = [];
  for (const s of [1, -1]) {
    const hit = face(s * eyeX, eyeYy);
    if (!hit) continue;
    const c = [hit.p[0] - hit.n[0] * 0.0022, hit.p[1] - hit.n[1] * 0.0022, hit.p[2] - hit.n[2] * 0.0022];
    eyesOps.push({ add: ell(c, [0.0105 * rh * eyeK, 0.0148 * rh * eyeK, 0.0062 * rh], [0, s * 16, 0]), bone: s > 0 ? 'Eye_L' : 'Eye_R' });
    shineOps.push({ add: sphere([c[0] + s * 0.0035 * rh * eyeK, c[1] + 0.0058 * rh * eyeK, c[2] + 0.0045 * rh], 0.0032 * rh * eyeK), bone: s > 0 ? 'Eye_L' : 'Eye_R' });
  }
  parts.push({ name: 'eyes', h: 0.0013, ops: eyesOps, colorHex: look.eye, mat: { name: 'eyes', rough: 0.12, coat: 1, coatRough: 0.05 } });
  // round 16: heavy, sleepy upper lids for Dad (tired from work, always a bit dazed), with a dark lash line at the edge
  if (look.lids) {
    const lidOps = [], cuts = [];
    for (const s of [1, -1]) {
      const hit = face(s * eyeX, eyeYy);
      if (!hit) continue;
      const ry = 0.0148 * rh * eyeK, c = [hit.p[0] - hit.n[0] * 0.0012, hit.p[1], hit.p[2] - hit.n[2] * 0.0012];
      const yCut = c[1] + ry * (1 - 2 * look.lids) - s * 0.0;
      cuts.push(yCut);
      lidOps.push({ add: inter(ell(c, [0.0122 * rh * eyeK, ry * 1.1, 0.0078 * rh], [0, s * 16, 0]), field((p) => yCut - p[1] - (p[0] * s - Math.abs(c[0])) * 0.12, c, 0.03), 0.0012), bone: 'Head' });
    }
    const lidC = mix(skinC0(look), hex(look.blush), 0.3).map((v) => v * 0.94), lashC = hex('#2a1a12'), cut = cuts[0] ?? 0, ex = Math.abs(face(eyeX, eyeYy)?.p[0] ?? eyeX);
    parts.push({ name: 'lids', h: 0.0009, ne: 0.0009, ops: lidOps, mat: { name: 'lids', rough: 0.7, emissive: look.skin, ei: 0.1 },
      color: (p) => (p[1] < cut - (Math.abs(p[0]) - ex) * 0.12 + 0.0017 ? lashC : lidC) });
  }
  parts.push({ name: 'eyeshine', h: 0.0012, ops: shineOps, colorHex: '#ffffff', mat: { name: 'eyeshine', rough: 0.3, emissive: '#ffffff', ei: 0.6 } });

  // brows + mouth share one "features" material, coloured per vertex
  const featOps = [];
  const browC = C(look.brow), lipC = C(look.lip);
  const surf = (x, y, out = 0.0004) => { const h = face(x, y); return h ? [h.p[0] + h.n[0] * out, h.p[1] + h.n[1] * out, h.p[2] + h.n[2] * out] : null; };
  const browY = who === 'mila' ? [1.187, 1.192, 1.185] : [1.180, 1.1835, 1.1825];
  for (const s of [1, -1]) {
    const bx = (eyeX - 0.034), by = browDy + eyeDy * 0.6;
    const pts = [surf(s * (0.019 + bx), browY[0] + by - browT), surf(s * (0.035 + bx), browY[1] + by), surf(s * (0.051 + bx), browY[2] + by + browT)];
    if (pts.every(Boolean)) featOps.push({ add: tube(pts, [0.0019, 0.0027, 0.0012].map((r) => r * rh * (look.browThick ?? (F.grown ? 1.7 : 1)))), bone: 'Head' });
  }
  let mouthY = 0;
  if (look.mouthOpen) {
    const m = face(0, 1.093);
    if (m) {
      mouthY = m.p[1];
      const mc = [m.p[0], m.p[1], m.p[2] - 0.004];
      featOps.push({ add: inter(ell(mc, [0.019 * rh * mouthK, 0.013 * rh * (0.5 + 0.5 * Math.max(0.2, smileK)), 0.008 * rh]), half([0, 1, 0], mc[1] + 0.002)), bone: 'Head' });
    }
  } else if (!look.noMouth) {
    const mw = 0.0155 * mouthK, lift = 0.006 * smileK;
    const pts = [surf(-mw, 1.0955 + lift), surf(-mw * 0.52, 1.0955 + lift * 0.23), surf(0, 1.0955), surf(mw * 0.52, 1.0955 + lift * 0.23), surf(mw, 1.0955 + lift)];
    if (pts.every(Boolean)) featOps.push({ add: tube(pts, [0.0011, 0.002, 0.0023, 0.002, 0.0011].map((r) => r * (look.lips ?? 1))), bone: 'Head' });
  }
  const browTop = Hd([0, 1.17, 0])[1];
  parts.push({
    name: 'features', h: 0.0011, ne: 0.0012, ops: featOps, mat: { name: 'features', rough: 0.7 },
    color: (p) => (p[1] > browTop ? browC : lipC),
  });
  if (look.mouthOpen && mouthY) {
    const m = face(0, 1.093);
    parts.push({ name: 'teeth', h: 0.0014, colorHex: '#fbf6ee', mat: { name: 'teeth', rough: 0.3 },
      ops: [{ add: ell([m.p[0], m.p[1] - 0.0004 - ((look.teeth ?? 1) - 1) * 0.0012, m.p[2] - 0.0008], [0.0128 * rh * mouthK * (1 + 0.13 * ((look.teeth ?? 1) - 1)), 0.003 * rh * (look.teeth ?? 1), 0.0058 * rh]), bone: 'Head' }] });
  }

  // ---- lashes: one small flick at the outer corner of each eye ----
  if (look.lashes) {
    const lOps = [];
    for (const s of [1, -1]) {
      const a = surf(s * (eyeX + 0.0085 * eyeK), eyeYy + 0.0095 * eyeK, 0.0012), b = surf(s * (eyeX + 0.0165 * eyeK), eyeYy + 0.0175 * eyeK, 0.0012);
      if (a && b) lOps.push({ add: tube([a, b], [0.0019 * rh, 0.0007 * rh]), bone: 'Head' });
    }
    parts.push({ name: 'lashes', h: 0.001, ne: 0.001, ops: lOps, colorHex: '#1c120e', mat: { name: 'lashes', rough: 0.6 } });
  }
  // ---- beard: a short full beard round the jaw, with the mouth left clear ----
  if (look.beard) {
    const r16 = !!look.r16, o = r16 ? 0.0056 : 0.0048, bC = hex(look.beardC ?? look.hair), bHi = hex(look.beardHi ?? look.hairHi);
    const y0 = Hd([0, 0, 0])[1], cz = Hd([0, 0, 0.0])[2];
    // the top edge: under the nose in front, climbing to the sideburns at the ears
    const edge = r16 ? beardEdge
      : (p) => { const a = Math.abs(Math.atan2(p[0], p[2] - cz)); return y0 + (1.112 + 0.058 * smooth(0.5, 1.35, a)) * rh; };
    const mth = face(0, 1.0955);
    const headOps = { ops: skinOps.filter((op) => op.bone === 'Head' && !op.ear) };
    const ops = [
      { add: field((p) => evalPart(headOps, p) - o, Hd([0, 1.1, 0.02]), 0.14 * rh) },
      r16 ? { add: ell(Hd([0, 1.06, 0.034]), [0.062 * rh, 0.04 * rh, 0.054 * rh]), k: 0.035 }   // round 16: a full, rounded chin
        : { add: ell(Hd([0, 1.066, 0.03]), [0.05 * rh, 0.034 * rh, 0.05 * rh]), k: 0.03 },   // a little fuller under the chin
      { and: field((p) => p[1] - edge(p), [0, 0, 0], 0), k: 0.008 },
      { and: half([0, 0, -1], -Hd([0, 0, r16 ? -0.004 : -0.03])[2]), k: 0.02 },   // nothing behind the ears (round 16: the sideburns stop in front of the ear)
      { and: half([0, -1, 0], -Hd([0, 1.034, 0])[1]), k: 0.012 },
    ];
    if (mth) ops.push({ sub: ell([mth.p[0], mth.p[1] + 0.0015, mth.p[2]], [0.021 * rh * mouthK, 0.0085 * rh, 0.03]), k: 0.004 });
    if (r16) {
      // round 16: a groomed beard. Soft clumps running down the jaw (no rough noise), lighter at the chin, a clean cheek line
      const hc = Hd([0, 1.12, 0]);
      const u = (p) => Math.atan2(p[0], p[2] - cz) * 0.11 + Math.sin(p[1] * 60) * 0.004;
      parts.push({ name: 'beard', h: 0.003 / q, ne: 0.0018, ops, bone: 'Head', pad: 0.012, mat: { name: 'hair', rough: 0.62, sheen: 0.5, sheenRough: 0.45, sheenColor: '#b48a64' },
        displace: (p, d) => hairGroove(p, d, u(p), 0.016, 0.006, 0.0016, 0.0003),
        color: (p) => { const cl = 0.5 + 0.5 * Math.cos((u(p) / 0.016) * Math.PI * 2); return mix(bC, bHi, 0.12 + cl * 0.16 + smooth(hc[1] - 0.02, hc[1] - 0.085, p[1]) * 0.22); } });
    } else
    parts.push({ name: 'beard', h: 0.0034 / q, ne: 0.002, ops, bone: 'Head', pad: 0.012, mat: { name: 'hair', rough: 0.7, sheen: 0.4, sheenRough: 0.5, sheenColor: '#8a6a52' },
      displace: (p, d) => d + (Math.sin(p[0] * 430 + p[1] * 90) * Math.sin(p[1] * 380 + p[2] * 140)) * 0.0007 * Math.exp(-Math.abs(d) / 0.006),
      color: (p) => mix(bC, bHi, 0.25 + 0.25 * Math.sin(p[0] * 300 + p[1] * 210)) });
  }

  // ---- sunglasses: chunky rounded shades ----
  if ((look.shades ?? 0) > 0.5) {
    const frameOps = [], lensOps = [], outer = [];
    for (const s of [1, -1]) {
      const hit = face(s * (eyeX + 0.003), eyeYy - 0.003);
      if (!hit) continue;
      const c = [hit.p[0] + hit.n[0] * 0.011, hit.p[1], hit.p[2] + Math.max(0.011, hit.n[2] * 0.011)];
      const rot = [0, s * 12, s * -3];
      if (look.shadesStyle === 'heart') {
        const hs = 0.06 * rh, hr = [0, s * 12, s * -8];
        frameOps.push({ add: heartPlate([c[0] + s * 0.002, c[1] - 0.002, c[2]], hs, 0.0045, hr, 0.002, 0.002), bone: 'Head' });
        lensOps.push({ add: heartPlate([c[0] + s * 0.002, c[1] - 0.002, c[2] + 0.0025], hs, 0.0032, hr, -0.0055, 0.0015), bone: 'Head' });
      } else if (look.shadesStyle === 'round') {
        frameOps.push({ add: plate(c, [0.03 * rh, 0.03 * rh, 0.004], 0.03 * rh, rot, 0.002), bone: 'Head' });
        lensOps.push({ add: plate([c[0], c[1], c[2] + 0.0022], [0.0255 * rh, 0.0255 * rh, 0.003], 0.0255 * rh, rot, 0.0015), bone: 'Head' });
      } else {
      frameOps.push({ add: plate(c, [0.0335 * rh, 0.0255 * rh, 0.0045], 0.016 * rh, rot, 0.002), bone: 'Head' });
      lensOps.push({ add: plate([c[0], c[1] - 0.0008, c[2] + 0.0025], [0.0282 * rh, 0.0205 * rh, 0.0032], 0.013 * rh, rot, 0.0015), bone: 'Head' });
      }
      outer.push([c[0] + s * 0.03 * rh, c[1] + 0.009, c[2] - 0.008]);
    }
    if (outer.length === 2) {
      const mid = face(0, 1.157);
      const z = mid ? mid.p[2] + 0.009 : outer[0][2] + 0.01;
      frameOps.push({ add: tube([[0.012, outer[0][1] - 0.002, z - 0.002], [0, outer[0][1] - 0.0005, z], [-0.012, outer[1][1] - 0.002, z - 0.002]], [0.0045, 0.0045, 0.0045]), bone: 'Head', k: 0.004 });
      for (const o of outer) {
        const sx = Math.sign(o[0]);
        frameOps.push({ add: tube([o, [sx * 0.094 * rh, o[1] + 0.001, o[2] - 0.035]], [0.0045, 0.0038]), bone: 'Head', k: 0.006 });
      }
    }
    parts.push({ name: 'shades', h: 0.0024, ne: 0.0016, ops: frameOps, colorHex: look.shadesFrame, mat: { name: 'shades', rough: 0.2, coat: 1, coatRough: 0.05 } });
    const lensC = hex(look.shadesLens), lensWarm = mix(lensC, hex('#b8607e'), 0.3);
    const ly = [Hd([0, 1.132, 0])[1], Hd([0, 1.168, 0])[1]];
    if (look.shadesStyle === 'round') parts.push({ name: 'lenses', h: 0.002, ne: 0.002, ops: lensOps, colorHex: look.shadesLens, mat: { name: 'lenses', rough: 0.22, coat: 1, coatRough: 0.1, emissive: look.shadesLens, ei: 0.12 } }); // milky, you never see her eyes
    else parts.push({ name: 'lenses', h: 0.002, ne: 0.002, ops: lensOps, mat: { name: 'lenses', rough: 0.03, metal: 0.4, coat: 1, coatRough: 0.02 },
      color: (p) => mix(lensWarm, lensC, smooth(ly[0], ly[1], p[1])) });
  }

  // ---- hair ----
  if (look.cap || look.trucker) {
    const mOps = [];
    for (const s of [1, -1]) {
      const pts = look.r16 ? [surf(s * 0.003, 1.111, 0.002), surf(s * 0.022, 1.106, 0.003), surf(s * 0.036, 1.097, 0.002)]
        : [surf(s * 0.004, 1.112, 0.006), surf(s * 0.028, 1.106, 0.007), surf(s * 0.05, 1.09, 0.004), surf(s * 0.062, 1.07, 0.002)];
      if (pts.every(Boolean)) mOps.push({ add: tube(pts, look.r16 ? [0.0082 * rh, 0.0086 * rh, 0.005 * rh] : [0.0105 * rh, 0.0125 * rh, 0.009 * rh, 0.0045 * rh]), bone: 'Head', k: 0.006 });
    }
    const greyC = hex(look.beardC ?? look.hair), greyHi = hex(look.beardHi ?? look.hairHi);
    if (look.moustache) parts.push({ name: 'moustache', h: 0.0028, ne: 0.0018, ops: mOps, mat: look.r16 ? { name: 'hair', rough: 0.62, sheen: 0.5, sheenRough: 0.45, sheenColor: '#b48a64' } : { name: 'hair', rough: 0.6, sheen: 0.5, sheenRough: 0.45, sheenColor: '#cfc8c0' },
      displace: (p, d) => d + Math.sin(p[0] * 520) * 0.0004 * Math.exp(-Math.abs(d) / 0.006),
      color: (p) => mix(greyC, greyHi, 0.5 + 0.5 * Math.sin(p[0] * 300)) });
    // grey hair showing under the cap, round the sides and back
    if (look.r16) {
      // round 16: Dad's hair under the hat. A real short haircut, not a painted shell: thicker, warm brown with soft
      // clumps, a tidy taper at the nape, sideburns that run into the beard, and two little tufts that stick out over
      // the ears (he never looks quite put together)
      const headF = { ops: skinOps.filter((op) => op.bone === 'Head' && !op.ear) };
      const hC = hex(look.hair), hHi = hex(look.hairHi), hcY = Hd([0, 1.17, 0])[1];
      const nape = (p) => Hd([0, 1.13, 0])[1] + (Hd([0, 1.04, 0])[1] - Hd([0, 1.13, 0])[1]) * Math.min(1, Math.max(0, (Hd([0, 0, 0.0])[2] - p[2]) / 0.1)) * (1 - 0.3 * smooth(0.04, 0.1, Math.abs(p[0]))) - p[1];
      const tufts = [1, -1].map((sx) => ({ add: ell(Hd([sx * 0.112, 1.205, -0.035]), [0.022 * rh, 0.02 * rh, 0.034 * rh], [0, 0, sx * -25]), k: 0.012 }));
      const back = [-0.06, -0.02, 0.02, 0.06].map((x) => ({ add: ell(Hd([x, 1.1, -0.112]), [0.026 * rh, 0.024 * rh, 0.02 * rh], [-20, 0, 0]), k: 0.012 }));
      const u = (p) => Math.atan2(p[0], p[2] + 0.02) * 0.1;
      parts.push({ name: 'hair', h: 0.0042, ne: 0.0018, bone: 'Head', pad: 0.02, mat: { name: 'hair', rough: 0.6, sheen: 0.3, sheenRough: 0.5, sheenColor: '#a87650' },
        ops: [{ add: field((p) => evalPart(headF, p) - 0.0068, Hd([0, 1.17, 0]), 0.16 * rh) },
          { sub: ell(Hd([0, 1.128, 0.11]), [0.094 * rh, 0.118 * rh, 0.1 * rh]), k: 0.012 },
          ...(look.ears ? [1, -1].map((sx) => ({ sub: ell(Hd([sx * 0.106, 1.15, -0.024]), [0.03 * rh, 0.036 * rh, 0.028 * rh]), k: 0.006 })) : []),
          { sub: ell(Hd([0, 1.128, 0.118]), [0.083 * rh, 0.125 * rh, 0.1 * rh]), k: 0.02 },
          { and: field(nape, [0, 0, 0], 0), k: 0.018 },
          ...(look.beard ? [{ and: field((p) => (p[2] > Hd([0, 0, -0.025])[2] ? beardEdge(p) - 0.004 - p[1] : -1), [0, 0, 0], 0), k: 0.006 }] : [])],
        displace: (p, d) => d + (hairGroove(p, d, u(p), 0.02, 0.007, 0.0022, 0.0004) - d) * smooth(0.004, 0.02, -nape(p)),
        color: (p) => { const cl = 0.5 + 0.5 * Math.cos((u(p) / 0.02) * Math.PI * 2); const c = mix(hC, hHi, 0.1 + cl * 0.2 + smooth(hcY - 0.04, hcY + 0.03, p[1]) * 0.15);
          return mix(c, mix(hC, hex(look.skin), 0.55), 1 - smooth(0, 0.022, -nape(p))); } });   // a soft fade at the neckline, not a bowl cut
    } else
    parts.push({ name: 'hair', h: 0.0062, ne: 0.002, colorHex: look.hair, bone: 'Head', mat: { name: 'hair', rough: 0.6, sheen: 0.5, sheenRough: 0.45, sheenColor: '#cfc8c0' },
      ops: [{ add: look.trucker ? field((p) => evalPart({ ops: skinOps.filter((op) => op.bone === 'Head' && !op.ear) }, p) - 0.0055, Hd([0, 1.17, 0]), 0.16 * rh) : ell(Hd([0, 1.185, -0.018]), [0.114 * rh, 0.085 * rh, 0.116 * rh]) },
        { sub: ell(Hd([0, 1.128, 0.118]), [0.083 * rh, 0.125 * rh, 0.1 * rh]), k: 0.02 },
        // round 14: under the trucker hat the hair runs down the back of the head to the nape (it stopped at the ears: bald from behind)
        look.trucker ? { and: field((p) => Hd([0, 1.135, 0])[1] + (Hd([0, 1.05, 0])[1] - Hd([0, 1.135, 0])[1]) * Math.min(1, Math.max(0, (Hd([0, 0, 0.02])[2] - p[2]) / 0.11)) - p[1], [0, 0, 0], 0), k: 0.012 }
          : { and: half([0, -1, 0], -Hd([0, 1.135, 0])[1]), k: 0.012 },
        // soft curls at the sides and a bun at the back, for a lady under a cap
        ...(look.curls ? [[0.1, 1.165, 0.012, 0.036], [-0.1, 1.165, 0.012, 0.036], [0.108, 1.118, -0.004, 0.04], [-0.108, 1.118, -0.004, 0.04], [0.096, 1.078, -0.02, 0.034], [-0.096, 1.078, -0.02, 0.034], [0, 1.12, -0.118, 0.052]].map(([x, y, z, r]) => ({ add: sphere(Hd([x, y, z]), r * rh), k: 0.012 })) : [])] });
    if (look.trucker && look.r16) {
      // round 16: the trucker hat, made like a real one. A tall foam front that stands up flat, panels that hug the back of
      // the head, a fine mesh, a snap strap at the back, a curved bill (bent down at the sides, green underneath) and a
      // stitched patch. It sits a touch low and back, the way a dad wears it.
      const tc = look.trucker;
      const zF = Hd([0, 0, 0.11])[2], zB = Hd([0, 0, -0.12])[2], yF = Hd([0, 1.208, 0])[1], yB = Hd([0, 1.142, 0])[1];
      const rimAt = (z) => yB + (yF - yB) * Math.min(1.15, Math.max(-0.1, (z - zB) / (zF - zB)));
      const yMid = Hd([0, 1.24, 0])[1], zFace = Hd([0, 0, 0.122])[2];
      const crown = [{ add: ell(Hd([0, 1.2, -0.008]), [0.126 * rh, 0.13 * rh, 0.131 * rh]) },
        { add: ell(Hd([0, 1.236, 0.044]), [0.112 * rh, 0.098 * rh, 0.09 * rh], [-4, 0, 0]), k: 0.022 },
        { and: field((p) => p[2] - zFace + (p[1] - yMid) * 0.42 + p[0] * p[0] * 3.2, [0, 0, 0], 0), k: 0.022 },   // the flat-ish foam front
        { and: field((p) => rimAt(p[2]) - p[1], [0, 0, 0], 0), k: 0.003 }];
      const meshC = hex(tc), meshD = meshC.map((v) => v * 0.8), yStrap = yB + 0.026, snapC = hex('#e9e3d4');
      parts.push({ name: 'cap', h: 0.0038, ne: 0.0018, bone: 'Head', ops: [...crown, { add: sphere(Hd([0, 1.327, -0.01]), 0.0085 * rh), k: 0.002 }],
        color: (p) => {
          const a = Math.atan2(p[0], p[2] + 0.01);
          if (Math.abs(Math.sin(a * 3)) < 0.045 && p[1] > yStrap) return meshD.map((v) => v * 0.9);   // panel seams up to the button
          if (p[2] < zB + 0.03 && p[1] < yStrap && Math.abs(p[0]) < 0.045) {   // the snap strap across the back
            if (p[1] > yStrap - 0.004) return meshD;
            const sx = Math.abs(Math.abs(p[0]) - 0.016); return (sx < 0.0035 || Math.abs(p[0]) < 0.0035) && Math.abs(p[1] - (yStrap - 0.012)) < 0.0035 ? snapC : meshC; }
          const g = Math.abs(Math.sin(p[0] * 600)) > 0.9 || Math.abs(Math.sin(p[1] * 600)) > 0.9; return g ? mix(meshC, meshD, 0.7) : meshC; },
        mat: { name: 'cap', rough: 0.8, sheen: 0.35, sheenRough: 0.55, sheenColor: tint(tc) } });
      const fz = Hd([0, 0, 0.035])[2];
      const frC = hex(look.truckerFront), frS = frC.map((v) => v * 0.88);
      parts.push({ name: 'capfront', h: 0.0028, ne: 0.0016, bone: 'Head', displace: (p, d) => d - 0.0018,
        ops: [...crown, { and: field((p) => Math.max(fz - p[2] + Math.abs(p[0]) * 0.55, rimAt(p[2]) + 0.0035 - p[1]), [0, 0, 0], 0), k: 0.002 }],
        color: (p) => (Math.abs(p[0]) < 0.0018 ? frS : frC),
        mat: { name: 'capfront', rough: 0.78, sheen: 0.35, sheenRough: 0.55, sheenColor: '#ffffff' } });
      const capFront = parts[parts.length - 1], ph = project(capFront, Hd([0, 1.262, 0.4]), [0, 0, -1]);
      if (ph && look.truckerPatch) {
        // a stitched patch: cream border stitches round an orange badge with a little navy pine tree
        const pc = [ph.p[0], ph.p[1], ph.p[2] + 0.0004], pw = 0.029 * rh, phh = 0.019 * rh;
        const orC = hex(look.truckerPatch), stC = hex('#f6ecd6'), trC = hex(tc);
        parts.push({ name: 'cappatch', h: 0.0011, ne: 0.0011, bone: 'Head', mat: { name: 'cappatch', rough: 0.6, sheen: 0.3, sheenRough: 0.6, sheenColor: '#fff2dc' },
          ops: [{ add: plate(pc, [pw, phh, 0.0018], 0.007 * rh, [-22, 0, 0], 0.001) }],
          color: (p) => {
            const dx = Math.abs(p[0] - pc[0]), dy = (p[1] - pc[1]);
            const e = Math.min(pw - dx, phh - Math.abs(dy));
            if (e < 0.0042 && e > 0.0022 && Math.sin((p[0] + p[1]) * 900) > -0.2) return stC;
            const tr = Math.abs(dx) < (phh * 0.6 - dy) * 0.5 && dy > -phh * 0.45 && dy < phh * 0.55;   // a little pine tree
            if (tr || (dx < 0.0016 && dy < -phh * 0.3 && dy > -phh * 0.62)) return trC;
            return orC; } });
      }
      // the bill: one thin curved plate, bent down at the sides and a little toward the tip
      const bz0 = Hd([0, 0, 0.07])[2], bzc = Hd([0, 0, 0.128])[2], bax = 0.094 * rh, baz = 0.082 * rh, by0 = Hd([0, 1.212, 0])[1];
      const billY = (p) => by0 - p[0] * p[0] * 2.4 - Math.max(0, p[2] - bzc) * 0.28;
      const billD = (p) => Math.max(Math.abs(p[1] - billY(p)) - 0.0034, (Math.hypot(p[0] / bax, (p[2] - bzc) / baz) - 1) * Math.min(bax, baz), bz0 - p[2]);
      const underC = hex('#3c5b4a'), billC = hex(tc), edgeC = billC.map((v) => v * 0.82);
      parts.push({ name: 'cappeak', h: 0.0024, ne: 0.0014, bone: 'Head', mat: { name: 'cappeak', rough: 0.72, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(tc) },
        ops: [{ add: field(billD, Hd([0, 1.2, 0.13]), 0.12 * rh) }],
        color: (p) => { const r = Math.hypot(p[0] / bax, (p[2] - bzc) / baz); if (p[1] < billY(p) - 0.0015) return underC; return r > 0.9 && r < 0.94 ? edgeC : billC; } });
    } else if (look.trucker) {
      // trucker hat (round 14, Luke: "more put together and less like a balloon on his head"): the crown is fitted to the
      // skull and sits down over the back of the head, the rim slopes from the brow to the nape, a firm foam front with a
      // centre seam, a mesh back, a flatter, shorter bill that meets the brow, and a small button on top
      const tc = look.trucker, rimY = Hd([0, 1.222, 0])[1];
      const zF = Hd([0, 0, 0.11])[2], zB = Hd([0, 0, -0.12])[2], yF = Hd([0, 1.212, 0])[1], yB = Hd([0, 1.148, 0])[1];
      const rimAt = (z) => yB + (yF - yB) * Math.min(1.15, Math.max(-0.1, (z - zB) / (zF - zB)));
      const crown = [{ add: ell(Hd([0, 1.192, -0.006]), [0.1245 * rh, 0.1205 * rh, 0.1295 * rh]) },
        { add: ell(Hd([0, 1.226, 0.046]), [0.108 * rh, 0.088 * rh, 0.088 * rh], [-6, 0, 0]), k: 0.02 },
        { and: field((p) => rimAt(p[2]) - p[1], [0, 0, 0], 0), k: 0.003 }];
      const meshC = hex(tc), meshD = meshC.map((v) => v * 0.78);
      parts.push({ name: 'cap', h: 0.0042, ne: 0.002, bone: 'Head', ops: [...crown, { add: sphere(Hd([0, 1.313, -0.006]), 0.0078 * rh), k: 0.002 }],
        // the mesh back: a fine dark grid, and six panel seams running up to the button
        color: (p) => { const a = Math.atan2(p[0], p[2] + 0.01); const seam = Math.abs(Math.sin(a * 3)) < 0.06; const g = Math.abs(Math.sin(p[0] * 520)) > 0.86 || Math.abs(Math.sin(p[1] * 520)) > 0.86; return seam ? meshD.map((v) => v * 0.85) : g ? meshD : meshC; },
        mat: { name: 'cap', rough: 0.82, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(tc) } });
      const fz = Hd([0, 0, 0.03])[2];
      const frC = hex(look.truckerFront), frS = frC.map((v) => v * 0.86);
      parts.push({ name: 'capfront', h: 0.0034, ne: 0.0018, bone: 'Head', displace: (p, d) => d - 0.0016,
        ops: [...crown, { and: field((p) => Math.max(fz - p[2] + Math.abs(p[0]) * 0.5, rimAt(p[2]) + 0.004 - p[1]), [0, 0, 0], 0), k: 0.002 }],
        color: (p) => (Math.abs(p[0]) < 0.0022 ? frS : frC),
        mat: { name: 'capfront', rough: 0.8, sheen: 0.3, sheenRough: 0.6, sheenColor: '#ffffff' } });
      const capFront = parts[parts.length - 1], ph = project(capFront, Hd([0, 1.258, 0.4]), [0, 0, -1]);
      if (ph && look.truckerPatch) parts.push({ name: 'cappatch', h: 0.0014, bone: 'Head', colorHex: look.truckerPatch, mat: { name: 'cappatch', rough: 0.55 },
        ops: [{ add: plate([ph.p[0], ph.p[1], ph.p[2] + 0.0005], [0.026 * rh, 0.016 * rh, 0.0018], 0.006 * rh, [-14, 0, 0], 0.001) }] });
      parts.push({ name: 'cappeak', h: 0.003, ne: 0.0016, bone: 'Head', colorHex: tc, mat: { name: 'cappeak', rough: 0.75, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(tc) },
        ops: [{ add: ell(Hd([0, 1.205, 0.122]), [0.092 * rh, 0.024 * rh, 0.09 * rh], [9, 0, 0]) },
          { sub: ell(Hd([0, 1.171, 0.12]), [0.2 * rh, 0.038 * rh, 0.2 * rh], [9, 0, 0]), k: 0.002 },
          { and: half([0, 0, -1], -Hd([0, 0, 0.07])[2]), k: 0.003 }] });
    } else {
    // flat cap: a soft squashed crown and a short peak
    const capC = hex(look.cap), capD = look.capPeak ? hex(look.capPeak) : capC.map((v) => v * 0.72);
    const peakY = Hd([0, 1.246, 0])[1];
    parts.push({ name: 'cap', h: 0.0058, ne: 0.0026, bone: 'Head', mat: { name: 'cap', rough: 0.9, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(look.cap) },
      ops: [{ add: ell(Hd([0, 1.268, -0.006]), [0.121 * rh, 0.046 * rh, 0.128 * rh], [7, 0, 0]) },
        { add: ell(Hd([0, 1.252, 0.03]), [0.112 * rh, 0.034 * rh, 0.105 * rh], [14, 0, 0]), k: 0.03 },
        ...(look.capPeak ? [] : [{ add: ell(Hd([0, 1.236, 0.112]), [0.082 * rh, 0.01 * rh, 0.048 * rh], [16, 0, 0]), k: 0.012 }])],
      color: (p) => (!look.capPeak && p[1] < peakY && p[2] > Hd([0, 0, 0.085])[2] ? capD : capC) });
    // a dark peak as its own piece, so its edge is clean
    if (look.capPeak) parts.push({ name: 'cappeak', h: 0.0036, ne: 0.002, bone: 'Head', colorHex: look.capPeak, mat: { name: 'cappeak', rough: 0.35, coat: 0.6, coatRough: 0.25 },
      ops: [{ add: ell(Hd([0, 1.236, 0.108]), [0.086 * rh, 0.0085 * rh, 0.052 * rh], [16, 0, 0]) }] });
    }
  } else if (look.hood) {
    // a black bob with a heavy fringe, under a raincoat hood that is always up
    parts.push({ name: 'hair', h: 0.0058 / q, ne: 0.002, bone: 'Head', colorHex: look.hair, mat: { name: 'hair', rough: 0.5, sheen: 0.25, sheenRough: 0.5, sheenColor: '#6a6478' },
      ops: [{ add: ell(Hd([0, 1.195, -0.012]), [0.119 * rh, 0.114 * rh, 0.122 * rh]) },
        { add: ell(Hd([0, 1.13, -0.022]), [0.12 * rh, 0.09 * rh, 0.108 * rh]), k: 0.02 },
        { sub: box(Hd([0, 1.092, 0.13]), [0.076 * rh, 0.087 * rh, 0.1 * rh], 0.022), k: 0.006 },
        { and: half([0, -1, 0], -Hd([0, 1.125, 0])[1]), k: 0.012 }],
      });
    parts.push({ name: 'hood', h: 0.0066 / q, ne: 0.0026, colorHex: look.hood, pad: 0.02, mat: { name: 'hood', rough: 0.45, coat: 0.5, coatRough: 0.35 },
      weights(p) { const w = smooth(Hd([0, 1.03, 0])[1], Hd([0, 1.11, 0])[1], p[1]); return [['Head', w + 1e-4], ['Chest', 1 - w + 1e-4]]; },
      ops: [{ add: ell(Hd([0, 1.202, -0.024]), [0.137 * rh, 0.134 * rh, 0.142 * rh]) },
        { add: ell(Hd([0, 1.085, -0.03]), [0.132 * rh, 0.085 * rh, 0.122 * rh]), k: 0.06 },
        { sub: ell(Hd([0, 1.142, 0.135]), [0.099 * rh, 0.118 * rh, 0.118 * rh]), k: 0.016 },
        { sub: ell(Hd([0, 0.99, 0.11]), [0.062 * rh, 0.09 * rh, 0.1 * rh]), k: 0.02 }] });
  } else if (look.beehive) {
    // silver hair wound up into a tall beehive
    const hairC = hex(look.hair), hiC = hex(look.hairHi), topY = Hd([0, 1.2, 0])[1];
    parts.push({ name: 'hair', h: 0.006 / q, ne: 0.0022, bone: 'Head', pad: 0.02, mat: { name: 'hair', rough: 0.5, sheen: 0.6, sheenRough: 0.4, sheenColor: '#ffffff' },
      ops: [{ add: ell(Hd([0, 1.195, -0.014]), [0.118 * rh, 0.112 * rh, 0.122 * rh]) },
        { add: ell(Hd([0, 1.31, -0.018]), [0.104 * rh, 0.085 * rh, 0.104 * rh]), k: 0.03 },
        { add: ell(Hd([0, 1.41, -0.022]), [0.088 * rh, 0.075 * rh, 0.088 * rh]), k: 0.03 },
        { add: ell(Hd([0, 1.495, -0.026]), [0.062 * rh, 0.058 * rh, 0.062 * rh]), k: 0.03 },
        { sub: ell(Hd([0, 1.128, 0.118]), [0.082 * rh, 0.112 * rh, 0.1 * rh]), k: 0.02 },
        { and: half([0, -1, 0], -Hd([0, 1.1, 0])[1]), k: 0.014 }],
      displace: (p, d) => (p[1] < topY ? d : d + Math.sin(p[1] * 105 + Math.atan2(p[0], p[2]) * 3.0) * 0.0019 * Math.exp(-Math.abs(d) / 0.012)),
      color: (p) => mix(hairC, hiC, 0.5 + 0.5 * Math.sin(p[1] * 105 + Math.atan2(p[0], p[2]) * 3.0)) });
  } else parts.push(who === 'mom' ? momHair(look, F, q) : look.hairStyle === 'crop' ? cropHair(look, F, q, who) : who === 'mila' ? milaHair(look, F, q) : keiraHair(look, F, q));

  // ---- t-shirt ----
  const shirtOps = [];
  const sh = (prim, bone, k = 0.05) => shirtOps.push({ add: prim, bone, k });
  const r16 = !!look.r16;   // round 16: Dad is broader in the chest and shoulders, his belly part of him, not a ball stuck on
  sh(ell(S([0, 0.925, r16 ? 0.0 : -0.005]), [0.131 * rb, 0.113 * rb, 0.085 * rb * (r16 ? 1.12 : 1)]), 'Chest', 0);
  sh(cone(S([-0.13, 0.997, -0.006]), S([0.13, 0.997, -0.006]), (r16 ? 0.049 : 0.046) * rb), 'Chest', 0.06);
  sh(ell(S([0, 0.80, 0]), [0.114 * rb * (look.waist ?? 1), 0.1 * rb, 0.082 * rb * (look.waist ?? 1)]), 'Spine', 0.07);
  if (look.bust) for (const s of [1, -1]) sh(ell(S([s * 0.05, 0.915, 0.044]), [0.05 * rb, 0.036, 0.046 * rb]), 'Chest', 0.045);
  sh(ell(S([0, 0.715, 0.0]), [(look.fit ? 0.135 : 0.147) * rb, 0.085 * rb, 0.104 * rb]), 'Hips', 0.06);
  const am = r16 ? 1.1 : 1;
  { const sl = look.sleeve ?? 1; for (const [s, L] of [[1, 'L'], [-1, 'R']]) sh(cone(S([s * 0.135, 0.993, -0.006]), S([s * lerp(0.135, 0.17, sl), lerp(0.993, 0.872, sl), -0.01]), 0.053 * rb * am, lerp(0.05, 0.047, sl) * rb * am), 'UpperArm_' + L, look.fit ? 0.02 : 0.035); }
  if (F.grown && !look.dress) for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    sh(cone(S([s * 0.17, 0.872, -0.01]), S([s * 0.172, 0.80, -0.012]), 0.047 * rb * am, 0.04 * rb * am), 'UpperArm_' + L, 0.02);
    // round 16: sleeves rolled to the middle of the forearm (a working man's sleeves)
    if (r16 || look.rolled) sh(cone(S([s * 0.172, 0.80, -0.012]), S([s * 0.1765, 0.762, -0.009]), 0.042 * rb, 0.04 * rb), 'LowerArm_' + L, 0.02);
    else sh(cone(S([s * 0.172, 0.80, -0.012]), S([s * 0.1845, 0.662, -0.001]), 0.04 * rb, 0.031 * rb), 'LowerArm_' + L, 0.02);
  }
  if (look.belly && r16) {
    // round 16: the belly grows out of the chest in one curve (seen from the side, a barrel, not a ball under a shelf)
    sh(ell(S([0, 0.80, 0.01]), [0.12 * rb, 0.13 * rb, 0.1 * rb]), 'Spine', 0.06);
    sh(ell(S([0, 0.772, 0.03]), [0.108, 0.15, 0.13]), 'Spine', 0.06);
  } else if (look.belly) sh(look.fit ? ell(S([0, 0.79, 0.03]), [0.2 * look.belly, 0.25 * look.belly, 0.235 * look.belly]) : ell(S([0, 0.79, 0.016]), [0.27 * look.belly, 0.25 * look.belly, 0.235 * look.belly]), 'Spine', look.fit ? 0.045 : 0.06); // a big round middle (round 13 'fit': forward, not out into the sleeves)
  if (look.untuck) sh(ell(S([0, 0.64, 0.004]), [0.145 * rb * look.untuck, 0.2 * rb, 0.1 * rb * look.untuck]), 'Hips', 0.05);   // 2026-12-06: the untucked shirt hangs straight past the belt, not round the crotch
  shirtOps.push({ and: half([0, -1, 0], -S([0, look.shirtHem ?? 0.70, 0])[1]), k: 0.012 });
  { const nk = look.dress ? 1.22 : 1; shirtOps.push({ sub: ell(S([0, 1.05, 0.016]), [0.058 * rb * nk, 0.05 * rb * nk, 0.062 * rb * nk]), k: 0.012 }); }
  const trimC = C(look.shirtTrim), shirtC = C(look.shirt);
  const neckC = S([0, 1.035, 0.016]);
  const shirt = {
    name: 'shirt', h: 0.0062 / q, ne: 0.003, ops: shirtOps, blend: look.fit ? 0.014 : 0.03,
    // cloth glow tinted with the cloth's own colour: a white sheen washed the clothes out to grey under the house lights
    mat: { name: 'shirt', rough: 0.88, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(look.shirt) },
  };
  if (who === 'mila') {
    // soft tie-dye bands (her favourite kind of top)
    const bands = [look.shirt, '#f08a5d', look.shirt, '#7a3b69'].map(hex);
    shirt.color = (p) => {
      const t = (p[1] * 7 + Math.sin(p[0] * 21 + p[2] * 9) * 0.5 + Math.sin(p[0] * 9 - p[1] * 13) * 0.4 + 10) % bands.length;
      const i = Math.floor(t), f = t - i;
      let c = mix(bands[i], bands[(i + 1) % bands.length], smooth(0.55, 1, f));
      return c;
    };
  } else if (F.grown) {
    shirt.colorHex = look.shirt;
    if (look.plaid) {
      // check shirt: dark bands across and down, cut as their own thin layer so the edges are clean. Round 14 (Luke: "a little
      // more quality"): a finer check, the layer lies flatter on the cloth (it stood up like a cage), and where the bands
      // cross the cloth is darker again, the way woven flannel looks
      const per = 0.062 * rb, band = (v) => (Math.abs((((v / per) % 1) + 1) % 1 - 0.5) - 0.17) * per;
      const pl = hex(look.plaid), pl2 = pl.map((v) => v * 0.62);
      look._plaidPaint = (p) => { const a = band(p[1]) < 0, b = band(p[0] + per * 0.5) < 0; return a && b ? pl2 : a || b ? pl : hex(look.shirt); };
      // the check is woven into the shirt itself now (painted on a finer shirt), so it can never stand up off the cloth
      if (look.r16 || look.softPlaid) {
        // round 16: a proper woven flannel. Wide dark bands with soft edges, darker where they cross, and a thin dark line
        // through the middle of every red square (a tartan sett, not a tablecloth)
        const P = 0.056 * rb, lineC = hex(look.plaidLine ?? look.plaid), base = hex(look.shirt), aa = 0.0016;
        const w = (v, off) => { const f = ((((v + off) / P) % 1) + 1) % 1, dd = Math.abs(f - 0.5) * P; return { band: 1 - smooth(0.16 * P - aa, 0.16 * P + aa, dd), line: 1 - smooth(0.022 * P - aa * 0.6, 0.022 * P + aa * 0.6, Math.abs(dd - 0.5 * P)) }; };
        look._plaidPaint = (p) => {
          const a = w(p[1], 0), b = w(p[0], P * 0.5);
          let c = mix(base, pl, Math.max(a.band, b.band));
          c = mix(c, pl2, a.band * b.band);
          // (round 16 tried a thin line through each square: it made a window in every square and creased the cloth, so no)
          return c; };
      }
      shirt.color = look._plaidPaint; shirt.h = 0.0034 / q; shirt.share = 11000;
    }
  } else {
    const hemY = S([0, 0.893, 0])[1];
    const neck = (p) => Math.hypot(p[0] - neckC[0], (p[1] - neckC[1]) / 0.85, (p[2] - neckC[2]) / 1.05) - 0.0655 * rb; // a slim neckband: the thick one sat under the jaw like a chin strap
    // Patterns are cut out as their own thin layer of cloth over the shirt, so every edge is a clean sculpted edge, not smeared paint.
    const layer = (name, region, colorHex, h = 0.004, out = 0.0022) => parts.push({ name, h: h / q, ops: [...shirtOps, { and: field(region, [0, 0, 0], 0), k: 0.003 }], colorHex, blend: 0.03,
      displace: (p, d) => d - out, mat: { name, rough: 0.85, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(colorHex) } });
    const alt = look.shirtAlt || '#efe6d2';
    shirt.colorHex = look.shirt;
    if (look.top === 'stripes') {
      // sailor stripes: cream cloth, dark bands
      const per = S([0, 0.04, 0])[1], y0 = S([0, 0.7, 0])[1];
      layer('trim', (p) => { const t = (((p[1] - y0) / per) % 1 + 1) % 1; return Math.min(neck(p), (Math.abs(t - 0.5) - 0.21) * per); }, look.shirt, 0.0036);
      shirt.colorHex = alt;
    } else if (look.top === 'moon') {
      // night tee: a crescent moon on the chest
      const c = S([0.004, 0.905, 0]), r = 0.04 * rb;
      layer('trim', neck, look.shirtTrim);
      layer('emblem', (p) => { const dx = p[0] - c[0], dy = p[1] - c[1]; return Math.max(Math.hypot(dx, dy) - r, r * 0.86 - Math.hypot(dx - r * 0.42, dy - r * 0.2), 0.02 - p[2]); }, alt, 0.003, 0.0026);
    } else if (look.top === 'raglan') {
      // baseball tee: cream body, coloured sleeves that run up to the neck
      const a = S([0.05, 1.03, 0]), b = S([0.128, 0.9, 0]), len = Math.hypot(b[0] - a[0], b[1] - a[1]), lowY = S([0, 0.845, 0])[1];
      // named 'sleeves', not 'trim': the house reshapes anything called trim as a neckband
      layer('sleeves', (p) => {
        const ax = Math.abs(p[0]);
        const t = ((ax - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / len;
        return Math.min(neck(p), p[1] < b[1] ? Math.max(b[0] - ax, lowY - p[1]) : t);
      }, look.shirt);
      shirt.colorHex = alt;
    } else {
      layer('trim', (p) => Math.min(neck(p), Math.max(0.149 * rb - Math.abs(p[0]), p[1] - hemY)), look.shirtTrim);
    }
  }
  if (false) {
    shirt.color = (p) => {
      // gold ringer trim at the collar and sleeve ends
      const dn = Math.hypot((p[0] - neckC[0]) / 1.0, (p[1] - neckC[1]) / 0.85, (p[2] - neckC[2]) / 1.05);
      const ax = Math.abs(p[0]);
      const sleeveEnd = smooth(0.145 * rb, 0.152 * rb, ax) * smooth(S([0, 0.9, 0])[1], S([0, 0.888, 0])[1], p[1]);
      const t = Math.max(1 - smooth(0.066 * rb, 0.074 * rb, dn), sleeveEnd);
      return mix(shirtC, trimC, t);
    };
  }
  parts.push(shirt);
  if (F.grown && look.plaid && look._plaidPaint) {
    // round 14: a proper work shirt. A turned-down collar, a button placket down the front, two flap pockets on the chest.
    const paintP = look._plaidPaint, sC = hex(look.shirt);
    const lay = (name, region, out, h = 0.0034) => parts.push({ name, h: h / q, ne: 0.0018, blend: look.fit ? 0.014 : 0.03, displace: (p, d) => d - out,
      ops: [...shirtOps, { and: field(region, [0, 0, 0], 0), k: 0.0015 }], color: paintP,
      mat: { name, rough: 0.9, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(look.shirt) } });
    const front = (p) => 0.03 - p[2];
    lay('placket', (p) => Math.max(Math.abs(p[0]) - 0.0125 * rb, front(p)), 0.0024);
    const pkY0 = S([0, 0.872, 0])[1], pkY1 = S([0, 0.935, 0])[1], fl0 = S([0, 0.918, 0])[1], px0 = 0.034 * rb, px1 = 0.092 * rb;
    lay('pockets', (p) => Math.max(px0 - Math.abs(p[0]), Math.abs(p[0]) - px1, pkY0 - p[1], p[1] - pkY1, front(p)), 0.002);
    const lay2 = (name, region, out, dk) => { lay(name, region, out); const prt = parts[parts.length - 1]; prt.color = (p) => paintP(p).map((v) => v * dk(p)); };
    lay2('flaps', (p) => Math.max(px0 - 0.003 - Math.abs(p[0]), Math.abs(p[0]) - px1 - 0.003, fl0 - p[1] + Math.abs(Math.abs(p[0]) - (px0 + px1) / 2) * 0.25, p[1] - pkY1 - 0.003, front(p)), 0.0036,
      (p) => 0.92 - 0.3 * smooth(fl0 + 0.012, fl0 - 0.002, p[1] - Math.abs(Math.abs(p[0]) - (px0 + px1) / 2) * 0.25));
    // the collar: a band round the neck and two points laid down on the chest
    const cOps = [{ add: torus(S([0, 1.03, 0.012]), (look.r16 ? 0.068 : 0.065) * rb, (look.r16 ? 0.0085 : 0.0062) * rb, [look.r16 ? 7 : 16, 0, 0]), bone: 'Chest' }];
    const shirtPart = parts.find((x) => x.name === 'shirt');
    for (const sx of [1, -1]) { const hit = project(shirtPart, S([sx * 0.034, 1.0, 0.5]), [0, 0, -1]);
      if (hit) cOps.push({ add: plate([hit.p[0], hit.p[1], hit.p[2] + 0.003], [0.026 * rb, 0.02 * rb, 0.0028], 0.006, [-28, sx * 8, sx * -34]), bone: 'Chest', k: 0.006 }); }
    parts.push({ name: 'collar', h: 0.0032 / q, ne: 0.0018, ops: cOps, color: () => sC, mat: { name: 'collar', rough: 0.9, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(look.shirt) } });
    const bOps = [];
    for (const y of [0.975, 0.91, 0.845, 0.78, 0.725]) { const hit = project(shirtPart, S([0, y, 0.6]), [0, 0, -1]); if (hit) bOps.push({ add: ell([hit.p[0], hit.p[1], hit.p[2] + 0.0035], [0.0072, 0.0072, 0.0032]), bone: y > 0.88 ? 'Chest' : y > 0.76 ? 'Spine' : 'Hips' }); }
    for (const sx of [1, -1]) { const hit = project(shirtPart, S([sx * (px0 + px1) / 2 / S([1, 0, 0])[0], 0.918, 0.6]), [0, 0, -1]); if (hit) bOps.push({ add: ell([hit.p[0], hit.p[1] - 0.004, hit.p[2] + 0.0045], [0.006, 0.006, 0.003]), bone: 'Chest' }); }
    if (bOps.length) parts.push({ name: 'buttons', h: 0.0018, ops: bOps, colorHex: '#e9e0cc', mat: { name: 'buttons', rough: 0.3, coat: 0.6, coatRough: 0.3 } });
    if (look.r16 || look.rolled) {   // 2026-12-06 'rolled': just the rolled sleeves, no tee (Luke's lumberjack picture)
      // round 16: the rolled-up sleeve ends (two folds of the check), and a grey tee under the open collar
      const rOps = [];
      for (const [sx, L] of [[1, 'L'], [-1, 'R']]) {
        rOps.push({ add: loft([{ c: S([sx * 0.1758, 0.773, -0.01]), ax: 0.0465 * rb, az: 0.045 * rb }, { c: S([sx * 0.1772, 0.748, -0.008]), ax: 0.0445 * rb, az: 0.043 * rb }], 0.005), bone: 'LowerArm_' + L });
      }
      parts.push({ name: 'rolls', h: 0.0026 / q, ne: 0.0016, ops: rOps, color: (p) => mix(paintP([p[0] * 2.2, p[1] * 1.4, p[2]]), hex(look.shirt), 0.35),
        mat: { name: 'rolls', rough: 0.9, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(look.shirt) } });
      if (look.r16) {
      const tOps = [{ add: torus(S([0, 1.028, 0.018]), 0.05 * rb, 0.0075, [18, 0, 0]), bone: 'Chest' },
        { add: ell(S([0, 1.0, 0.05]), [0.032 * rb, 0.03, 0.012]), bone: 'Chest', k: 0.01 }];
      const teeC = hex(look.tee ?? '#d9d4cb');
      parts.push({ name: 'tee', h: 0.0024 / q, ne: 0.0016, ops: tOps, color: (p) => teeC.map((v) => v * (0.97 + 0.03 * Math.sin(p[0] * 900))), mat: { name: 'tee', rough: 0.92, sheen: 0.25, sheenRough: 0.6, sheenColor: '#ffffff' } });
      }
    }
  }

  // ---- shorts ----
  const jw = (look.r16 ? 1.08 : 1) * (look.jeanW ?? 1);   // round 16: sturdier legs for Dad (jeanW 2026-12-06: slimmer jeans, a gap between the legs)
  const shortsOps = [
    { add: ell(S([0, 0.735, 0]), [0.122 * rb * jw, 0.09 * rb, 0.085 * rb * jw]), bone: 'Hips' },
    { add: cone(S([0.068, 0.69, 0]), S([0.072, 0.50, 0.004]), 0.07 * rb * jw, 0.064 * rb * jw), bone: 'UpperLeg_L', k: 0.04 },
    { add: cone(S([-0.068, 0.69, 0]), S([-0.072, 0.50, 0.004]), 0.07 * rb * jw, 0.064 * rb * jw), bone: 'UpperLeg_R', k: 0.04 },
    { and: half([0, 1, 0], S([0, 0.79, 0])[1]), k: 0.01 },
    { and: half([0, -1, 0], -S([0, F.grown && !look.dress ? (look.hem ?? 0.085) : 0.505, 0])[1]), k: 0.012 },
  ];
  if (F.grown && !look.dress) for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    shortsOps.splice(3, 0, { add: cone(S([s * 0.072, 0.50, 0.004]), S([s * 0.062, 0.37, 0.008]), 0.064 * rb * jw, 0.05 * rb * jw), bone: 'UpperLeg_' + L, k: 0.02 },
      { add: cone(S([s * 0.062, 0.37, 0.008]), S([s * 0.058, 0.08, -0.003]), 0.05 * rb * jw, 0.042 * rb * jw), bone: 'LowerLeg_' + L, k: 0.02 });
    // round 13 (Luke: "holes in the back of his pants"): the calf under the jeans bulged out through the back of the
    // leg. The jeans get a calf of their own, a little roomier than the leg inside, and a fuller knee.
    if (look.jeans) { const lw = (look.legW ?? 1) * rb;
      shortsOps.splice(3, 0, { add: ell(S([s * 0.06, 0.25, -0.012]), [0.037 * lw + 0.012, 0.12 * lw, 0.036 * lw + 0.014]), bone: 'LowerLeg_' + L, k: 0.04 },
        { add: sphere(S([s * 0.062, 0.37, 0.004]), 0.053 * rb), bone: 'LowerLeg_' + L, k: 0.03 }); }
  }
  parts.push({ name: 'shorts', h: 0.007 / q, ne: 0.003, ops: shortsOps, colorHex: look.shorts, blend: 0.025,
    mat: look.r16 ? { name: 'shorts', rough: 0.92, sheen: 0.18, sheenRough: 0.7, sheenColor: tint(look.shorts, 0.25) } : { name: 'shorts', rough: 0.85, sheen: 0.25, sheenRough: 0.6, sheenColor: tint(look.shorts) },
    color: (p) => {
      const c = hex(look.shorts);
      const hem = F.grown ? 0 : smooth(S([0, 0.53, 0])[1], S([0, 0.515, 0])[1], p[1]);
      let out = mix(c, c.map((v) => v * 0.72), hem * 0.6);
      if (look.jeans) {
        // plain jeans from behind: two back pockets with a stitch line, a seam down the middle and down each side
        const y = p[1], ax = Math.abs(p[0]), dk = c.map((v) => v * 0.7), st = [0.86, 0.66, 0.36];
        const py0 = S([0, 0.6, 0])[1], py1 = S([0, 0.69, 0])[1], px0 = S([0.025, 0, 0])[0], px1 = S([0.105, 0, 0])[0];
        if (p[2] < -0.02 && y > py0 - 0.01 && y < py1 && ax > px0 && ax < px1) {
          const e = Math.min(ax - px0, px1 - ax, y - py0 + 0.01 * (1 - Math.abs((ax - (px0 + px1) / 2) / ((px1 - px0) / 2))), py1 - y);
          out = e < 0.006 ? dk : e < 0.010 ? (look.r16 ? out : mix(out, st, 0.3)) : out.map((v) => v * (look.r16 ? 0.96 : 0.93));
        }
        if (p[2] < 0 && ax < 0.0045 && y > S([0, 0.6, 0])[1]) out = dk;                       // the seat seam
        if (Math.abs(p[2] + 0.004) < 0.004 && ax > 0.11) out = mix(out, dk, 0.6);            // outside leg seams
        if (!look.r16 && Math.abs(p[2] + 0.004) < 0.0075 && Math.abs(p[2] + 0.004) > 0.0045 && ax > 0.11) out = mix(out, [0.78, 0.6, 0.3], 0.45);   // round 14: gold topstitch beside them (round 16: gone, it read as a stripe)
        if (look.r16) { const kneeY = S([0, 0.42, 0])[1], thY = S([0, 0.58, 0])[1];   // round 16: soft worn fade down the front of the thighs and at the knees
          const fade = smooth(0.0, 0.05, p[2]) * Math.max(Math.exp(-((y - thY) ** 2) / 0.006), 0.6 * Math.exp(-((y - kneeY) ** 2) / 0.002));
          out = mix(out, out.map((v) => Math.min(1, v * 1.45 + 0.03)), fade * 0.55); }
        // round 14: the front pockets' curved openings, with the gold stitch line
        if (p[2] > 0.02 && y > S([0, 0.6, 0])[1]) { const u = (y - S([0, 0.6, 0])[1]) / (S([0, 0.7, 0])[1] - S([0, 0.6, 0])[1]); const cx = S([0.1, 0, 0])[0] - 0.05 * Math.sqrt(Math.max(0, u));
          const e = Math.abs(ax - cx); if (u < 1 && e < 0.0035) out = dk; else if (!look.r16 && u < 1 && e < 0.0065 && ax < cx) out = mix(out, [0.78, 0.6, 0.3], 0.4); }
      }
      return out;
    } });

  // 2026-12-06 (Luke: the in-game Dad goes back to this model, dressed like his Meshy pictures): a working dad's smudges,
  // soft dark grease blotches on the shirt and the jeans. look.smudge = how many and how strong (0..1)
  if (look.smudge) {
    const blobs = [], rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(7);
    const box = [[-0.2, 0.2], [0.12, 0.98], [-0.17, 0.17]];
    for (let i = 0; i < 80; i++) blobs.push({ c: S([box[0][0] + rnd() * (box[0][1] - box[0][0]), box[1][0] + rnd() * (box[1][1] - box[1][0]), box[2][0] + rnd() * (box[2][1] - box[2][0])]), r: (0.022 + 0.034 * rnd()) * rb, k: 0.6 + 0.35 * rnd() });
    const dirt = hex('#2e2b1e'), W = (p) => { let w = 0; for (const b of blobs) { const d = Math.hypot(p[0] - b.c[0], p[1] - b.c[1], (p[2] - b.c[2]) * 0.35) / b.r; if (d < 1.6) w = Math.max(w, b.k * (1 - smooth(0.35, 1.0 + 0.35 * Math.sin(p[0] * 190 + p[1] * 230), d))); } return w * look.smudge; };
    for (const pt of parts) if (['shirt', 'shorts', 'placket', 'pockets', 'flaps'].includes(pt.name)) {
      const f = pt.color ?? ((c) => () => c)(hex(pt.colorHex));
      const kk = pt.name === 'shorts' ? 0.7 : 1; pt.color = (p) => mix(f(p), dirt, W(p) * kk);
    }
  }
  if (look.jeans && F.grown) {
    // round 14: the jeans rolled up once at the ankle, the paler inside of the denim showing
    const cuC = hex(look.shorts).map((v) => Math.min(1, v * 1.35 + 0.05)), cOps = [];
    const cw = look.r16 ? 0.056 : 0.047, ch = look.r16 ? 0.034 : 0.042;
    for (const [sx, L] of [[1, 'L'], [-1, 'R']]) cOps.push({ add: loft([{ c: S([sx * 0.0585, (look.hem ?? 0.085) + ch, -0.003]), ax: cw * rb, az: cw * rb }, { c: S([sx * 0.058, (look.hem ?? 0.085) + 0.001, -0.003]), ax: cw * rb, az: cw * rb }], 0.004), bone: 'LowerLeg_' + L });
    parts.push({ name: 'cuffs', h: 0.0036 / q, ne: 0.002, ops: cOps, color: (p) => mix(cuC, hex(look.shorts), smooth(S([0, (look.hem ?? 0.085) + ch - 0.012, 0])[1], S([0, (look.hem ?? 0.085) + ch, 0])[1], p[1]) * 0.5),
      mat: { name: 'cuffs', rough: 0.85, sheen: 0.25, sheenRough: 0.6, sheenColor: tint(look.shorts) } });
  }

  // ---- dress: a flared skirt from the waist to the knee, and a thin belt ----
  if (look.dress) {
    const R = (y, ax, az, z = 0.004) => ({ c: S([0, y, z]), ax: ax * rb, az: az * rb });
    const wst = look.waist ?? 1, hipY = S([0, 0.7, 0])[1], hemY = S([0, 0.405, 0])[1], topY = S([0, 0.815, 0])[1];
    const dC = hex(look.dress), dD = dC.map((v) => v * 0.82);
    parts.push({ name: 'dress', h: 0.0072 / q, ne: 0.003, blend: 0.03,
      ops: [{ add: loft([R(0.815, 0.112 * wst, 0.084 * wst), R(0.76, 0.136, 0.104), R(0.68, 0.166, 0.128), R(0.55, 0.196, 0.152), R(0.405, 0.226, 0.176)], 0.014) }],
      displace: (p, d) => { const u = smooth(topY, hemY, p[1]); return d + Math.sin(Math.atan2(p[0], p[2]) * 9) * 0.0065 * u * u * Math.exp(-Math.abs(d) / 0.03); },   // soft folds, deeper toward the hem
      weights(p) {
        const side = smooth(-0.04, 0.04, p[0]), leg = smooth(hipY + 0.03, hipY - 0.2, p[1]) * 0.8;
        return [['Hips', 1 - leg + 1e-4], ['UpperLeg_L', leg * side + 1e-4], ['UpperLeg_R', leg * (1 - side) + 1e-4]];
      },
      color: (p) => mix(dC, dD, (0.5 - 0.5 * Math.sin(Math.atan2(p[0], p[2]) * 9)) * smooth(topY, hemY, p[1]) * 0.55),
      mat: { name: 'dress', rough: 0.86, sheen: 0.35, sheenRough: 0.55, sheenColor: tint(look.dress) } });
    parts.push({ name: 'belt', h: 0.0032 / q, ne: 0.002, colorHex: look.dressBelt || '#3a2a20', bone: 'Spine',
      ops: [{ add: loft([R(0.826, 0.112 * wst + 0.0075, 0.084 * wst + 0.0075, 0.002), R(0.802, 0.115 * wst + 0.0075, 0.087 * wst + 0.0075, 0.002)], 0.004) }],
      mat: { name: 'belt', rough: 0.5, coat: 0.3, coatRough: 0.4 } });
  }

  // ---- long apron (front only, a shell of cloth that hangs to the shins) ----
  if (look.apron) {
    const R = (y, ax, az, d = 0) => ({ c: S([0, y, 0.004]), ax: (ax - d) * rb, az: (az - d) * rb });
    const bl = look.belly ? 1.45 : 1, rows = [[0.985, 0.096, 0.116], [0.9, 0.118, 0.118 * bl], [0.76, 0.15, 0.121 * bl], [0.5, 0.152, 0.116 * bl], [0.19, 0.15, 0.112]];
    const kneeY = S([0, 0.37, 0])[1], hipY = S([0, 0.69, 0])[1], chestY = S([0, 0.9, 0])[1];
    const apC = hex(look.apron), apD = apC.map((v) => v * 0.8);
    const pocket = [S([0, 0.6, 0])[1], S([0, 0.5, 0])[1]];
    parts.push({ name: 'apron', h: 0.0068 / q, ne: 0.003, blend: 0.03,
      ops: [{ add: loft(rows.map((r) => R(...r)), 0.012) }, { sub: loft(rows.map((r, i) => R(r[0] + (i === 0 ? 0.03 : i === rows.length - 1 ? -0.03 : 0), r[1], r[2], 0.011)), 0.01), k: 0.004 },
        { and: half([0, 0, -1], 0.012), k: 0.01 },
        { add: torus(S([0, 0.8, 0]), 0.118 * rb, 0.0065), k: 0.008 }],
      weights(p) {
        if (p[1] > hipY) { const w = smooth(hipY, chestY, p[1]); return [['Chest', w * 0.7 + 1e-4], ['Spine', 0.3 * w + 1e-4], ['Hips', 1 - w + 1e-4]]; }
        const side = smooth(-0.035, 0.035, p[0]), low = smooth(kneeY + 0.06, kneeY - 0.06, p[1]), hip = smooth(hipY - 0.16, hipY, p[1]) * 0.6;
        const leg = 1 - hip;
        return [['Hips', hip + 1e-4], ['UpperLeg_L', leg * side * (1 - low) + 1e-4], ['UpperLeg_R', leg * (1 - side) * (1 - low) + 1e-4], ['LowerLeg_L', leg * side * low + 1e-4], ['LowerLeg_R', leg * (1 - side) * low + 1e-4]].sort((a, b) => b[1] - a[1]).slice(0, 4);
      },
      color: (p) => (Math.abs(p[0]) < 0.05 && p[1] < pocket[0] && p[1] > pocket[1] && p[2] > 0.06 ? apD : apC),
      mat: { name: 'apron', rough: 0.9, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(look.apron) } });
  }

  // ---- round dairy coat: a bell of cloth from the shoulders to the knees, and a neckerchief ----
  if (look.coat) {
    const cw = look.coatW ?? 1, R = (y, ax, az) => ({ c: S([0, y, 0.012]), ax: ax * rb * cw, az: az * rb * cw });
    const rows = [[1.0, 0.098, 0.085], [0.9, 0.146, 0.13], [0.74, 0.166, 0.172], [0.54, 0.172, 0.18], [look.coatHem ?? 0.36, 0.15, 0.156]];
    const hipY = S([0, 0.69, 0])[1], chestY = S([0, 0.9, 0])[1], btnX = 0.012;
    const coatC = hex(look.coat), seamC = coatC.map((v) => v * 0.86);
    parts.push({ name: 'coat', h: 0.0075 / q, ne: 0.003, blend: 0.03,
      ops: [{ add: loft(rows.map((r) => R(...r)), 0.02) }, { sub: ell(S([0, 1.05, 0.016]), [0.058 * rb, 0.05 * rb, 0.062 * rb]), k: 0.012 }],
      weights(p) { const w = smooth(hipY - 0.05, chestY, p[1]); return [['Chest', w * 0.7 + 1e-4], ['Spine', 0.3 * w + 1e-4], ['Hips', 1 - w + 1e-4]]; },
      color: (p) => (Math.abs(p[0] - 0.002) < 0.003 && p[2] > 0.05 ? seamC : coatC),
      mat: { name: 'coat', rough: 0.9, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(look.coat) } });
    // three buttons down the front, found on the coat's surface
    const coatPart = parts[parts.length - 1], bOps = [];
    for (const y of (look.buttonYs || [0.86, 0.74, 0.62])) { const hit = project(coatPart, S([btnX + 0.016, y, 0.5]), [0, 0, -1]); if (hit) bOps.push({ add: ell(hit.p, [0.0105, 0.0105, 0.005]), bone: y > 0.8 ? 'Chest' : y > 0.68 ? 'Spine' : 'Hips' }); }
    if (bOps.length) parts.push({ name: 'buttons', h: 0.002, ops: bOps, colorHex: look.buttonColor || '#7fc4b4', mat: { name: 'buttons', rough: 0.35, coat: 0.6, coatRough: 0.3 } });
  }
  if (look.kerchief) {
    const n = S([0, 1.022, 0.004]);
    parts.push({ name: 'kerchief', h: 0.004 / q, ne: 0.002, colorHex: look.kerchief, bone: 'Chest',
      ops: [{ add: torus(n, 0.052 * rb, 0.016, [8, 0, 0]) }, { add: cone([n[0], n[1] - 0.004, n[2] + 0.058 * rb], [n[0] + 0.006, n[1] - 0.062, n[2] + 0.085 * rb], 0.022, 0.004), k: 0.012 }],
      mat: { name: 'kerchief', rough: 0.85, sheen: 0.3, sheenRough: 0.6, sheenColor: tint(look.kerchief) } });
  }

  // ---- round 16: Dad's work boots, grey wool socks above them ----
  if (look.r16) {
    const bootOps = [], soleOps = [], colOps = [], sockOps = [], bandOps = [];
    const topY = 0.158, sockTop = S([0, (look.hem ?? 0.085) + 0.012, 0])[1];
    for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
      const x = S([s * 0.058, 0, 0])[0], b = 'Foot_' + L;
      // a round-toed work boot: a chunky foot, a slightly bulbous toe cap, a straight shaft to above the ankle
      bootOps.push({ add: ell([x, 0.05, 0.03], [0.05, 0.044, 0.104]), bone: b });
      bootOps.push({ add: ell([x, 0.044, 0.092], [0.049, 0.04, 0.05]), bone: b, k: 0.02 });
      bootOps.push({ add: cone([x, 0.05, -0.012], [x, topY, -0.014], 0.051, 0.048), bone: b, k: 0.035 });
      // the tongue, a soft ridge down the front of the shaft
      bootOps.push({ add: ell([x, 0.11, 0.03], [0.026, 0.05, 0.016], [-14, 0, 0]), bone: b, k: 0.02 });
      soleOps.push({ add: ell([x, 0.05, 0.03], [0.054, 0.056, 0.109]), bone: b });
      soleOps.push({ add: ell([x, 0.044, 0.092], [0.053, 0.05, 0.054]), bone: b, k: 0.02 });
      colOps.push({ add: torus([x, topY, -0.014], 0.047, 0.0095), bone: b });
      // the sock: a whole foot (only seen on the beach, barefoot) and a tube from the boot to under the jeans
      sockOps.push({ add: ell([x, 0.036, 0.03], [0.042, 0.034, 0.092]), bone: b });
      sockOps.push({ add: cone([x, 0.05, -0.008], [x, sockTop, -0.003], 0.04, 0.043), bone: 'LowerLeg_' + L, k: 0.03 });
      bandOps.push({ add: torus([x, topY + 0.02, -0.011], 0.0432, 0.0055), bone: 'LowerLeg_' + L });
    }
    bootOps.push({ and: half([0, -1, 0], -0.022), k: 0.004 });   // the sole is its own piece
    soleOps.push({ and: half([0, 1, 0], 0.026), k: 0.003 }, { and: half([0, -1, 0], 0), k: 0.003 });
    bootOps.push({ and: half([0, 1, 0], topY), k: 0.004 });
    sockOps.push({ and: half([0, 1, 0], sockTop), k: 0.004 });
    const bootC = hex(look.boots), bootD = bootC.map((v) => v * 0.8), stitch = hex('#f1dfb6');
    const toeEdge = (p) => p[2] - 0.062 - (p[1] - 0.03) * 0.25;
    parts.push({ name: 'shoes', h: 0.0034 / q, ne: 0.0018, ops: bootOps, mat: { name: 'shoes', rough: 0.72, sheen: 0.4, sheenRough: 0.5, sheenColor: '#f3d6a8' },
      color: (p) => {
        const t = toeEdge(p);
        if (Math.abs(t) < 0.0016) return stitch;              // a stitched seam round the toe cap
        if (t > 0.0016) return mix(bootC, bootD, 0.12);       // the toe cap a shade darker
        if (p[1] < 0.03) return bootD;                        // the welt along the sole
        return bootC; } });
    parts.push({ name: 'soles', h: 0.003 / q, ne: 0.0018, ops: soleOps, colorHex: look.bootSole, mat: { name: 'soles', rough: 0.6, coat: 0.2, coatRough: 0.5 },
      color: (p) => (p[1] > 0.02 ? mix(hex(look.bootSole), hex(look.boots), 0.35) : hex(look.bootSole)) });
    parts.push({ name: 'bootcollar', h: 0.0024 / q, ne: 0.0016, ops: colOps, colorHex: look.bootCollar, mat: { name: 'bootcollar', rough: 0.55, sheen: 0.3, sheenRough: 0.5, sheenColor: '#c8906a' } });
    // laces: criss-cross bars up the front, found on the boot's surface
    const boots = parts[parts.length - 3], lOps = [];
    for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
      const x = S([s * 0.058, 0, 0])[0];
      for (const y of [0.09, 0.108, 0.126, 0.144]) {
        const hl = project(boots, [x - 0.016, y, 0.3], [0, 0, -1]), hr = project(boots, [x + 0.016, y, 0.3], [0, 0, -1]);
        if (hl && hr) lOps.push({ add: tube([[hl.p[0], hl.p[1], hl.p[2] + 0.002], [x, (hl.p[1] + hr.p[1]) / 2, Math.max(hl.p[2], hr.p[2]) + 0.004], [hr.p[0], hr.p[1], hr.p[2] + 0.002]], [0.0026, 0.0028, 0.0026]), bone: 'Foot_' + L, k: 0.002 });
      }
    }
    parts.push({ name: 'laces', h: 0.0011, ne: 0.001, ops: lOps, colorHex: look.laces, mat: { name: 'laces', rough: 0.8 } });
    const sockC = hex(look.socks), sockHi = sockC.map((v) => Math.min(1, v * 1.12));
    parts.push({ name: 'socks', h: 0.0034 / q, ne: 0.0018, ops: sockOps, mat: { name: 'socks', rough: 0.95, sheen: 0.3, sheenRough: 0.6, sheenColor: '#b8bcc4' },
      // a ribbed grey knit with two red rings (a proper wool work sock)
      color: (p) => { const yy = p[1] - topY; if ((yy > 0.012 && yy < 0.018) || (yy > 0.024 && yy < 0.028)) return hex(look.sockBand);
        return mix(sockC, sockHi, 0.5 + 0.5 * Math.sin(Math.atan2(p[0] - Math.sign(p[0]) * 0.0754, p[2]) * 14)); } });
    return parts;
  }
  // ---- rocket sneakers ----
  const shoeOps = [], jetOps = [], nozzleOps = [];
  const HT = look.kicks === 'hightop' && !F.grown;
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const x = S([s * 0.058, 0, 0])[0];
    const b = 'Foot_' + L;
    if (look.socks) {
      // work socks: a soft foot and a tube up the shin
      { const fk = look.footK ?? 1; shoeOps.push({ add: ell([x, 0.034 * fk, 0.03 * fk], [0.043 * rb * fk, 0.034 * fk, 0.088 * rb * fk]), bone: b }); }
      shoeOps.push({ add: cone([x, 0.04, -0.008], [x, S([0, 0.17, 0])[1], 0.002], 0.036 * rb, 0.035 * rb), bone: b, k: 0.03 });
    } else if (look.flats) {
      shoeOps.push({ add: ell([x, 0.024, 0.034], [0.04 * rb, 0.03, 0.098 * rb]), bone: b });
      shoeOps.push({ and: half([0, -1, 0], -0.003), bone: b, k: 0.004 });
      shoeOps.push({ sub: ell([x, 0.062, 0.012], [0.03 * rb, 0.034, 0.064 * rb]), bone: b, k: 0.006 });
    } else {
    shoeOps.push({ add: box([x, 0.019, 0.024], [0.045 * rb, 0.019, 0.09 * rb], 0.017), bone: b });
    shoeOps.push({ add: ell([x, 0.056, 0.02], [0.042 * rb, 0.05, 0.083 * rb]), bone: b, k: 0.025 });
    }
    if (look.socks || look.flats) { /* no collar */ } else if (HT) {
      shoeOps.push({ add: cone([x, 0.05, -0.012], [x, 0.15, -0.012], 0.041 * rb, 0.0385 * rb), bone: b, k: 0.02 });
      shoeOps.push({ add: ell([x, 0.105, 0.03], [0.022 * rb, 0.045, 0.02]), bone: b, k: 0.02 });
      shoeOps.push({ add: torus([x, 0.146, -0.012], 0.035 * rb, 0.0085), bone: b, k: 0.01 });
      shoeOps.push({ add: ell([x, 0.03, 0.092 * rb], [0.04 * rb, 0.03, 0.03]), bone: b, k: 0.012 });
    } else shoeOps.push({ add: torus([x, S([0, 0.105, 0])[1], -0.008], 0.033 * rb, 0.0095), bone: b, k: 0.012 });
    nozzleOps.push({ add: torus([x, 0.004, 0.012], 0.026 * rb, 0.0062), bone: b });
    jetOps.push({ add: ell([x, 0.004, 0.012], [0.022 * rb, 0.004, 0.022 * rb]), bone: b });
  }
  shoeOps.push({ and: half([0, 1, 0], look.socks ? S([0, 0.165, 0])[1] : look.flats ? 0.09 : HT ? 0.157 : S([0, 0.112, 0])[1] + 0.006), k: 0.004 });
  const shoeC = C(look.shoe), soleC = C(look.shoeSole), stripeC = C(look.shoeStripe);
  const white = hex('#f3efe6'), footX = S([0.058, 0, 0])[0];
  parts.push({ name: 'shoes', h: (HT ? 0.0042 : 0.0055) / q, ne: 0.0022, ops: shoeOps,
    mat: look.socks ? { name: 'shoes', rough: 0.95, sheen: 0.3, sheenRough: 0.7, sheenColor: '#ffffff' } : { name: 'shoes', rough: 0.42, coat: 0.5, coatRough: 0.3 },   // socks are wool, not shiny
    color: (p) => {
      if (look.socks) { const toe = hex(look.sockToe); return p[2] > 0.082 * rb || (p[2] < -0.03 * rb && p[1] < 0.06) ? toe : shoeC; }
      if (look.flats) return shoeC;
      if (HT) return shoeC;
      if (p[1] < 0.033) return soleC;
      const ax = Math.abs(p[0]);
      const bolt = Math.abs((p[2] - 0.0) + (p[1] - 0.06) * 1.2);
      if (!F.grown && bolt < 0.011 && ax > 0.045 * rb) return stripeC;
      if (p[1] > S([0, 0.098, 0])[1]) return stripeC; // collar
      return shoeC;
    } });
  if (look.socks) { const bOps = []; for (const [s, L] of [[1, 'L'], [-1, 'R']]) bOps.push({ add: torus([S([s * 0.058, 0, 0])[0], S([0, 0.086, 0])[1], 0.0], 0.0345 * rb, 0.0062), bone: 'Foot_' + L });
    parts.push({ name: 'sockband', h: 0.0028, ne: 0.002, ops: bOps, colorHex: look.sockBand, mat: { name: 'sockband', rough: 0.9 } }); }
  if (HT) {
    // high-top details cut as their own layers: white rubber sole and toe cap, lace bars, ankle patch; then the padded collar and outsole
    const toeZ = 0.07 * rb;
    const shoeLayer = (name, region, colorHex, out, mat) => parts.push({ name, h: 0.0034 / q, ne: 0.0022, ops: [...shoeOps, { and: field(region, [0, 0, 0], 0), k: 0.0025 }], colorHex,
      displace: (p, d) => d - out, mat: { name, ...mat } });
    shoeLayer('soles', (p) => {
      const lx = Math.abs(p[0]) - footX;
      const sole = p[1] - 0.036;
      const toe = Math.max(toeZ + (p[1] - 0.036) * 0.55 - p[2], p[1] - 0.08);
      const u = p[1] - p[2] * 0.8, t = (((u - 0.036) / 0.021) % 1 + 1) % 1;
      const lace = Math.max(Math.abs(lx) - 0.02 * rb, (Math.abs(t - 0.5) - 0.2) * 0.021, 0.04 - u, u - 0.106, 0.012 - p[2], p[1] - 0.128);
      const patch = Math.max(Math.hypot(p[1] - 0.1, p[2] + 0.012) - 0.0165, 0.012 - lx);
      return Math.min(sole, toe, lace, patch);
    }, '#f3efe6', 0.0022, { rough: 0.5, coat: 0.4, coatRough: 0.35 });
    shoeLayer('shoetrim', (p) => Math.min(0.138 - p[1], p[1] - 0.012), look.shoeStripe, 0.003, { rough: 0.55 });
  }
  if (!F.grown) parts.push({ name: 'nozzles', h: 0.003, ops: nozzleOps, colorHex: '#c9c3b8', mat: { name: 'nozzles', rough: 0.25, metal: 1 } });
  if (!F.grown) parts.push({ name: 'jets', h: 0.003, ops: jetOps, colorHex: look.jet, mat: { name: 'jets', rough: 0.4, emissive: look.jet, ei: 2.2 } });
  // 2026-12-06 (Luke: "superimpose the 2d onto your 3d ... so we have a proper collar and matching plaid layout"): paint his
  // front picture straight onto the front of Dad's clothes. look.proj = { h: Dad's height in metres }; the picture is fitted
  // top of cap to floor and centred, the way the overlay lines them up. Faces turned away keep their own paint.
  if (look.proj && globalThis.PROJ) {
    const P = globalThis.PROJ, k = (P.y1 - P.y0) / look.proj.h, cx = (P.x0 + P.x1) / 2 + (look.proj.dx ?? 0), lift = look.proj.lift ?? 1;
    const px = (x, y, c) => { const v = P.d[(y * P.w + x) * 4 + c] / 255; return c === 3 ? v : v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };   // the picture is sRGB, vertex colours are linear
    const look1 = (p) => { const x = Math.max(0, Math.min(P.w - 2, cx + p[0] * k)), y = Math.max(0, Math.min(P.h - 2, P.y1 - p[1] * k)), x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0;
      const o = [0, 0, 0, 0]; for (let c = 0; c < 4; c++) o[c] = (px(x0, y0, c) * (1 - u) + px(x0 + 1, y0, c) * u) * (1 - v) + (px(x0, y0 + 1, c) * (1 - u) + px(x0 + 1, y0 + 1, c) * u) * v; return o; };
    // the back: a soft flannel check in the picture's own colours and size (wide soft dark bands, darker where they cross)
    const tp = look.proj.plaid, tartan = tp && ((p) => { const per = tp.per, w = (v) => { const f = ((((v / per) % 1) + 1) % 1), d = Math.abs(f - 0.5) * per; return 1 - smooth(tp.band * per - 0.004, tp.band * per + 0.004, d); };
      const a = w(p[1] + (tp.oy ?? 0)), b2 = w(p[0] + (tp.ox ?? 0)); let c = mix(hex(tp.base), hex(tp.dark), Math.max(a, b2) * 0.8); return mix(c, hex(tp.cross), a * b2); });
    const names = look.proj.parts ?? ['shirt', 'shorts', 'placket', 'pockets', 'flaps', 'collar', 'buttons', 'rolls', 'cuffs', 'shoes', 'sockband'];
    for (const pt of parts) if (names.includes(pt.name)) {
      let f = pt.color ?? ((c) => () => c)(hex(pt.colorHex));
      if (tartan && ['shirt', 'placket', 'pockets', 'flaps', 'collar', 'rolls'].includes(pt.name)) f = tartan;
      const n0 = look.proj.n0 ?? 0.05, n1 = look.proj.n1 ?? 0.4;
      pt.color = (p, n) => { const base = f(p, n), q2 = look1(p), w = smooth(n0, n1, n ? n[2] : 1) * q2[3]; return mix(base, [q2[0], q2[1], q2[2]].map((v) => Math.min(1, v * lift)), w); };
    }
  }
  return parts;
}

// Hair is one lofted mass: a cap over the skull that falls into a sheet,
// with the face opened up and soft strand grooves pressed in.
function hairGroove(p, d, u, clumpW, fineW, clampAmp, fineAmp) {
  const f = Math.exp(-Math.abs(d) / 0.012);
  const sn = Math.sin((u / clumpW) * Math.PI);
  const clump = (Math.sqrt(sn * sn + 0.05) - 0.66) * clampAmp; // rounded valleys: no knife-edge creases
  const fine = Math.sin((u / fineW) * Math.PI * 2) * fineAmp;
  return d + (clump + fine) * f;
}

function keiraHair(look, F, q) {
  const { Hd, S, rh } = F;
  const L = look.hairLen ?? 1, cover = look.hairCover ?? 1;
  const ops = [];
  const R = (y, cz, ax, az) => ({ c: [0, Hd([0, y, 0])[1], cz * rh], ax: ax * rh, az: az * rh });
  const endY = lerp(1.0, 0.8, L);
  const rings = [R(1.2, -0.012, 0.121, 0.124), R(1.11, -0.026, 0.127, 0.11), R(1.04, -0.055, 0.131, 0.075), R(0.97, -0.092, 0.132, 0.04)];
  if (endY < 0.95) rings.push(R(endY, -0.104, 0.118, 0.03));
  ops.push({ add: ell(Hd([0, 1.198, -0.012]), [0.121 * rh, 0.116 * rh, 0.124 * rh]) });
  ops.push({ add: loft(rings, 0.018), k: 0.03 });
  // face-framing locks that fall in front of the shoulders
  if ((look.frontLocks ?? 1) > 0.5) for (const s of [1, -1]) {
    ops.push({ add: loft([
      { c: Hd([s * 0.092, 1.2, 0.03]), ax: 0.03, az: 0.03 },
      { c: Hd([s * 0.1, 1.08, 0.045]), ax: 0.032, az: 0.026 },
      { c: S([s * 0.108, 0.97, 0.072]), ax: 0.034, az: 0.017 },
      { c: S([s * 0.104, lerp(0.95, 0.875, L), 0.088]), ax: 0.026, az: 0.012 },
    ], 0.01), k: 0.03 });
  }
  // open the face (no bangs) and clear the throat
  const wx = lerp(0.084, 0.066, cover);
  ops.push({ sub: ell(Hd([0, 1.128, 0.118]), [wx * rh, 0.104 * rh, 0.1 * rh]), k: 0.02 });
  ops.push({ sub: box(Hd([0, 0.96, 0.13]), [wx * 0.95 * rh, 0.14, 0.11], 0.02), k: 0.03 });
  ops.push({ sub: ell(S([0, 1.0, 0.025]), [0.07, 0.07, 0.05]), k: 0.02 });
  // middle part
  ops.push({ sub: cone(Hd([0, 1.322, 0.1]), Hd([0, 1.316, -0.04]), 0.005 * rh), k: 0.01 });
  const hcY = Hd([0, 1.17, 0])[1];
  const hairC = hex(look.hair), hiC = hex(look.hairHi);
  const across = (p) => {
    // on the crown strands run sideways from the part; lower down they hang straight
    const wTop = smooth(hcY + 0.03, hcY + 0.1, p[1]);
    const az = Math.atan2(p[0], p[2] + 0.03) * 0.12;
    return lerp(az, p[2] * 1.0, wTop);
  };
  return {
    name: 'hair', h: 0.0066 / q, ne: 0.002, ops, pad: 0.02,
    displace(p, d) {
      if (d > 0.04) return d;
      const w = smooth(hcY + 0.03, hcY + 0.1, p[1]);
      const az = Math.atan2(p[0], p[2] + 0.03) * 0.12;
      const g1 = hairGroove(p, d, az, 0.032, 0.011, 0.0034, 0) - d;
      const g2 = hairGroove(p, d, p[2], 0.03, 0.01, 0.0024, 0) - d;
      return d + g1 * (1 - w) + g2 * w;
    },
    weights(p) { const w = smooth(Hd([0, 1.03, 0])[1], Hd([0, 1.13, 0])[1], p[1]); return [['Head', w + 1e-4], ['Chest', 1 - w + 1e-4]]; },
    color(p) {
      const u = across(p);
      const s = 0.5 + 0.5 * Math.cos((u / 0.03) * Math.PI * 2);
      const crown = smooth(hcY + 0.06, hcY + 0.14, p[1]) * 0.2;
      return mix(hairC, hiC, s * 0.07 + crown);
    },
    mat: { name: 'hair', rough: 0.6, sheen: 0.5, sheenRough: 0.45, sheenColor: '#b98a6a' },
  };
}

// Mom: long brunette hair with a side part, full at the crown, falling in soft waves past the shoulders.
function momHair(look, F, q) {
  const { Hd, S, rh } = F;
  const ops = [];
  const R = (y, cz, ax, az) => ({ c: [0, Hd([0, y, 0])[1], cz * rh], ax: ax * rh, az: az * rh });
  ops.push({ add: ell(Hd([0, 1.202, -0.014]), [0.126 * rh, 0.12 * rh, 0.13 * rh]) });
  ops.push({ add: loft([R(1.2, -0.014, 0.126, 0.13), R(1.11, -0.03, 0.137, 0.118), R(1.03, -0.058, 0.146, 0.088), R(0.94, -0.09, 0.152, 0.058), R(0.84, -0.104, 0.146, 0.046), R(0.76, -0.108, 0.126, 0.036)], 0.022), k: 0.03 });
  // locks that fall in front of each shoulder
  for (const s of [1, -1]) {
    ops.push({ add: loft([
      { c: Hd([s * 0.094, 1.2, 0.026]), ax: 0.03, az: 0.03 },
      { c: Hd([s * 0.106, 1.08, 0.034]), ax: 0.03, az: 0.027 },
      { c: S([s * 0.126, 0.99, 0.045]), ax: 0.03, az: 0.022 },
      { c: S([s * 0.122, 0.91, 0.066]), ax: 0.027, az: 0.016 },
      { c: S([s * 0.108, 0.86, 0.074]), ax: 0.018, az: 0.01 },
    ], 0.012), k: 0.03 });
  }
  // a soft sweep across the forehead from the side part
  ops.push({ add: ell(Hd([-0.03, 1.258, 0.068]), [0.08 * rh, 0.024 * rh, 0.04 * rh], [20, 0, 16]), k: 0.035 });
  // open the face and clear the throat
  ops.push({ sub: ell(Hd([0.004, 1.126, 0.12]), [0.074 * rh, 0.106 * rh, 0.1 * rh], [0, 0, -5]), k: 0.02 });
  ops.push({ sub: box(Hd([0, 0.96, 0.13]), [0.07 * rh, 0.14, 0.11], 0.02), k: 0.03 });
  ops.push({ sub: ell(S([0, 1.0, 0.03]), [0.074, 0.09, 0.055]), k: 0.02 });
  // side part
  ops.push({ sub: cone(Hd([0.036, 1.326, 0.1]), Hd([0.03, 1.318, -0.04]), 0.005 * rh), k: 0.01 });
  const hcY = Hd([0, 1.17, 0])[1];
  const hairC = hex(look.hair), hiC = hex(look.hairHi);
  const wTopOf = (p) => smooth(hcY + 0.03, hcY + 0.1, p[1]);
  const uSide = (p) => Math.atan2(p[0], p[2] + 0.03) * 0.12, uTop = (p) => (p[0] - 0.034) * 0.9 + p[2] * 0.3;
  return {
    name: 'hair', h: 0.0066 / q, ne: 0.002, ops, pad: 0.03,
    displace(p, d) {
      if (d > 0.05) return d;
      const w = wTopOf(p), low = smooth(hcY - 0.02, hcY - 0.16, p[1]);
      const u = uSide(p) + Math.sin(p[1] * 30 + Math.sin(uSide(p) * 11) * 1.0) * 0.006 * low;
      const wave = Math.sin(p[1] * 30 + Math.sin(u * 19) * 1.2) * 0.0022 * low * Math.exp(-Math.abs(d) / 0.015);
      const g1 = hairGroove(p, d, u, 0.034, 0.011, 0.0034, 0) - d;
      const g2 = hairGroove(p, d, uTop(p), 0.03, 0.01, 0.0022, 0) - d;
      return d + g1 * (1 - w) + g2 * w + wave;
    },
    weights(p) { const w = smooth(Hd([0, 1.03, 0])[1], Hd([0, 1.13, 0])[1], p[1]); return [['Head', w + 1e-4], ['Chest', 1 - w + 1e-4]]; },
    color(p) {
      const w = wTopOf(p);
      const s = 0.5 + 0.5 * Math.cos(((uSide(p) * (1 - w) + uTop(p) * w) / 0.034) * Math.PI * 2);
      const ends = smooth(hcY, hcY - 0.22, p[1]);
      const crown = smooth(hcY + 0.06, hcY + 0.14, p[1]) * 0.18;
      return mix(hairC, hiC, s * 0.1 + crown + ends * 0.22);
    },
    mat: { name: 'hair', rough: 0.45, coat: 0.15, coatRough: 0.4, sheen: 0.65, sheenRough: 0.4, sheenColor: '#c99a78' },
  };
}

function milaHair(look, F, q) {
  const { Hd, rh } = F;
  const L = look.hairLen ?? 1, cover = look.hairCover ?? 1;
  const ops = [];
  const R = (y, cz, ax, az) => ({ c: [0, Hd([0, y, 0])[1], cz * rh], ax: ax * rh, az: az * rh });
  const endY = lerp(1.06, 0.955, L);
  ops.push({ add: ell(Hd([0, 1.2, -0.016]), [0.128 * rh, 0.122 * rh, 0.13 * rh]) });
  // hairBulk: 1 = a big wide mop that crowds the cheeks, 0 = lies close to the head and falls behind the jaw
  const bk = look.hairBulk ?? 1, B = (lo, hi) => lerp(lo, hi, bk);
  ops.push({ add: loft([R(1.2, -0.016, 0.128, 0.13), R(1.12, B(-0.03, -0.026), B(0.133, 0.148), B(0.112, 0.122)), R(1.05, B(-0.056, -0.04), B(0.14, 0.162), B(0.082, 0.105)), R(endY, B(-0.08, -0.055), B(0.138, 0.158), B(0.058, 0.085))], 0.03), k: 0.04 });
  const wx = lerp(0.082, 0.064, cover);
  ops.push({ sub: ell(Hd([0, 1.125, 0.125]), [wx * rh, 0.102 * rh, 0.1 * rh]), k: 0.022 });
  ops.push({ sub: box(Hd([0, 0.95, 0.14]), [wx * 0.95 * rh, 0.14, 0.12], 0.03), k: 0.03 });
  ops.push({ sub: cone(Hd([0, 1.325, 0.1]), Hd([0, 1.32, -0.03]), 0.0055 * rh), k: 0.012 });
  // wavy, uneven ends
  const yEnd = Hd([0, endY, 0])[1];
  ops.push({ and: field((p) => yEnd + 0.012 + Math.sin(Math.atan2(p[0], p[2]) * 9) * 0.012 - p[1], [0, 0, 0], 0), k: 0.02 });
  const hcY = Hd([0, 1.17, 0])[1];
  const hairC = hex(look.hair), hiC = hex(look.hairHi), rootC = hex(look.hair).map((v) => v * 0.72);
  const across = (p) => {
    const wTop = smooth(hcY + 0.04, hcY + 0.11, p[1]);
    const az = Math.atan2(p[0], p[2] + 0.03) * 0.14;
    return lerp(az, p[2], wTop);
  };
  return {
    name: 'hair', h: 0.0066 / q, ne: 0.0024, ops, pad: 0.03,
    displace(p, d) {
      if (d > 0.05) return d;
      const wTop = smooth(hcY + 0.04, hcY + 0.11, p[1]);
      const u0 = Math.atan2(p[0], p[2] + 0.03) * 0.14;
      const u = u0 + Math.sin(p[1] * 46 + Math.sin(u0 * 17) * 1.4) * 0.012 * (1 - wTop);
      const phase = Math.sin(u * 31) * 1.6 + Math.sin(u * 13 + 1.3) * 1.2; // drifts smoothly from lock to lock
      const f = Math.exp(-Math.abs(d) / 0.015);
      const wave = Math.sin(p[1] * 46 + phase) * 0.003 * (1 - wTop);
      const g1 = hairGroove(p, d, u, 0.046, 0.012, 0.0085, 0) - d;
      const g2 = hairGroove(p, d, p[2], 0.032, 0.011, 0.0025, 0) - d;
      return d + g1 * (1 - wTop) + g2 * wTop + wave * f;
    },
    weights(p) { const w = smooth(Hd([0, 1.0, 0])[1], Hd([0, 1.12, 0])[1], p[1]); return [['Head', w + 1e-4], ['Chest', 1 - w + 1e-4]]; },
    color(p) {
      const u = across(p);
      const s = 0.5 + 0.5 * Math.cos((u / 0.04) * Math.PI * 2);
      const ends = smooth(hcY + 0.0, hcY - 0.15, p[1]);
      const roots = smooth(hcY + 0.09, hcY + 0.16, p[1]) * (p[2] > -0.05 ? 1 : 0.4);
      return mix(mix(hairC, hiC, s * 0.1 + ends * 0.4), rootC, roots * 0.45);
    },
    mat: { name: 'hair', rough: 0.38, coat: 0.2, coatRough: 0.4, sheen: 0.7, sheenRough: 0.35, sheenColor: '#fff0c8' },
  };
}


// A short cut for a made-up kid (ship round 6b): a cap of hair that stops at the nape, covers the ears at the sides,
// and sweeps across the forehead in a short fringe from a side part. It only follows the head, so the game can hang
// it on the Head bone of either body.
function cropHair(look, F, q, who) {
  const { Hd, rh } = F;
  const ops = [];
  const loose = who === 'mila' ? 1 : 0;   // the younger kid's is a little bigger and messier
  ops.push({ add: ell(Hd([0, 1.2, -0.014]), [(0.1195 + 0.004 * loose) * rh, (0.1135 + 0.003 * loose) * rh, (0.1235 + 0.004 * loose) * rh]) });
  // a little weight low at the back and over the ears, so the cut has a shape from above
  ops.push({ add: ell(Hd([0, 1.15, -0.04]), [0.116 * rh, 0.062 * rh, 0.094 * rh]), k: 0.03 });
  // the fringe: a soft roll over the forehead, swept to one side
  ops.push({ add: ell(Hd([0.012, 1.262, 0.072]), [0.084 * rh, 0.028 * rh, 0.04 * rh], [22, 0, -7]), k: 0.035 });
  // where the hair stops, going round the head: high over the face, down over the ears, lower again at the nape
  const y0 = Hd([0, 0, 0])[1], sy = rh, cz = Hd([0, 0, -0.01])[2];
  const edge = (p) => {
    const az = Math.atan2(p[0], p[2] - cz), a = Math.abs(az);            // 0 = straight ahead, PI = the back
    const front = 1.247 + 0.012 * Math.sin(az * 1.0 + 0.5) + 0.004 * Math.sin(az * 9);   // the fringe line dips to one side
    const side = 1.128, back = 1.098;
    const wF = 1 - smooth(0.55, 0.95, a), wB = smooth(2.0, 2.7, a);
    let y = side + (front - side) * wF + (back - side) * wB;
    y += (0.004 + 0.004 * loose) * Math.sin(az * 13 + 1.0) * (1 - wF);     // uneven ends
    return y0 + y * sy;
  };
  ops.push({ and: field((p) => edge(p) - p[1], [0, 0, 0], 0), k: 0.014 });
  // keep the face clear under the fringe
  ops.push({ sub: ell(Hd([0, 1.13, 0.12]), [0.078 * rh, 0.102 * rh, 0.1 * rh]), k: 0.016 });
  const hcY = Hd([0, 1.17, 0])[1];
  const hairC = hex(look.hair), hiC = hex(look.hairHi);
  // strands hang straight down round the sides and back, and comb across the crown from a side part
  const wTopOf = (p) => smooth(hcY + 0.035, hcY + 0.095, p[1]);
  const uSide = (p) => Math.atan2(p[0], p[2] + 0.03) * 0.12, uTop = (p) => (p[0] + 0.03) * 0.75 + p[2] * 0.55;
  const cw = 0.026 + 0.006 * loose, amp = 0.003 + 0.0016 * loose;
  return {
    name: 'hair', h: 0.0062 / q, ne: 0.002, ops, pad: 0.02, bone: 'Head',
    displace(p, d) {
      if (d > 0.04) return d;
      const w = wTopOf(p);
      const g1 = hairGroove(p, d, uSide(p), cw, 0.01, amp, 0) - d;
      const g2 = hairGroove(p, d, uTop(p), cw * 1.1, 0.01, amp * 0.8, 0) - d;
      return d + g1 * (1 - w) + g2 * w;
    },
    color(p) {
      const w = wTopOf(p);
      const s1 = 0.5 + 0.5 * Math.cos((uSide(p) / cw) * Math.PI * 2), s2 = 0.5 + 0.5 * Math.cos((uTop(p) / (cw * 1.1)) * Math.PI * 2);
      const crown = smooth(hcY + 0.06, hcY + 0.14, p[1]) * 0.2;
      return mix(hairC, hiC, (s1 * (1 - w) + s2 * w) * 0.08 + crown);
    },
    mat: { name: 'hair', rough: 0.6, sheen: 0.5, sheenRough: 0.45, sheenColor: '#b98a6a' },
  };
}

// ---------------- George the pug ----------------
function pugBones() {
  const B = [
    ['Root', null, [0, 0, 0]],
    ['Body', 'Root', [0, 0.2, 0]],
    ['Chest', 'Body', [0, 0.215, 0.08]],
    ['Neck', 'Chest', [0, 0.26, 0.12]],
    ['Head', 'Neck', [0, 0.32, 0.15]],
    ['Eye_L', 'Head', [0.046, 0.345, 0.21]],
    ['Eye_R', 'Head', [-0.046, 0.345, 0.21]],
    ['Tongue', 'Head', [0.004, 0.276, 0.232]],
    ['Hips', 'Body', [0, 0.2, -0.12]],
    ['Tail', 'Hips', [0, 0.27, -0.17]],
  ];
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    B.push(['Leg_F' + L, 'Chest', [s * 0.058, 0.17, 0.1]]);
    B.push(['Paw_F' + L, 'Leg_F' + L, [s * 0.058, 0.045, 0.11]]);
    B.push(['Flame_F' + L, 'Paw_F' + L, [s * 0.058, 0.0, 0.118]]);
    B.push(['Leg_B' + L, 'Hips', [s * 0.066, 0.18, -0.125]]);
    B.push(['Paw_B' + L, 'Leg_B' + L, [s * 0.06, 0.045, -0.115]]);
    B.push(['Flame_B' + L, 'Paw_B' + L, [s * 0.06, 0.0, -0.108]]);
  }
  return B;
}

function pugParts(look) {
  const q = look.quality || 1;
  const parts = [];
  const ops = [];
  const add = (prim, bone, k = 0.03) => ops.push({ add: prim, bone, k });
  add(ell([0, 0.205, -0.02], [0.1, 0.092, 0.16]), 'Body', 0);
  add(ell([0, 0.215, 0.075], [0.104, 0.098, 0.085]), 'Chest', 0.06);
  add(ell([0, 0.205, -0.12], [0.096, 0.088, 0.08]), 'Hips', 0.06);
  add(ell([0, 0.27, 0.12], [0.075, 0.07, 0.06]), 'Neck', 0.06);
  // head: big round skull, flat face
  add(ell([0, 0.335, 0.155], [0.094, 0.084, 0.082]), 'Head', 0.05);
  add(ell([0, 0.303, 0.212], [0.062, 0.046, 0.038]), 'Head', 0.03);
  for (const s of [1, -1]) {
    add(ell([s * 0.036, 0.292, 0.214], [0.04, 0.034, 0.03]), 'Head', 0.02);                     // jowls
    add(ell([s * 0.083, 0.383, 0.168], [0.034, 0.028, 0.013], [-35, s * 25, s * -40]), 'Head', 0.01);   // folded ears
    // sleepy lids: upper half-domes over the eyes
    add(inter(sphere([s * 0.046, 0.346, 0.214], 0.0265), half([0, -1, 0], -0.3515), 0.005), 'Head', 0.006);
    // legs
    const L = s > 0 ? 'L' : 'R';
    add(cone([s * 0.058, 0.18, 0.1], [s * 0.058, 0.05, 0.11], 0.032, 0.025), 'Leg_F' + L, 0.03);
    add(ell([s * 0.066, 0.18, -0.13], [0.045, 0.06, 0.055]), 'Leg_B' + L, 0.04);
    add(cone([s * 0.064, 0.15, -0.135], [s * 0.06, 0.05, -0.115], 0.028, 0.023), 'Leg_B' + L, 0.03);
  }
  // nose roll above the nose
  add(tube([[-0.03, 0.327, 0.233], [0, 0.333, 0.243], [0.03, 0.327, 0.233]], [0.008, 0.01, 0.008]), 'Head', 0.008);
  // curly tail
  const tailPts = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 1.6; tailPts.push([Math.sin(a) * 0.03, 0.275 + Math.sin(a) * 0.01 + (1 - Math.cos(a)) * 0.012, -0.17 - Math.cos(a) * 0.02 + 0.02]); }
  add(tube(tailPts, tailPts.map((_, i) => 0.017 - i * 0.0008)), 'Tail', 0.02);
  // forehead wrinkles
  ops.push({ sub: ell([0, 0.272, 0.25], [0.022, 0.01, 0.02]), k: 0.01 }); // mouth
  const fur = hex(look.fur), belly = hex(look.belly), mask = hex(look.mask);
  const muz = [0, 0.302, 0.228];
  parts.push({
    name: 'fur', h: 0.0052 / q, ne: 0.003, ops, blend: 0.02,
    mat: { name: 'fur', rough: 0.75, sheen: 1, sheenRough: 0.45, sheenColor: '#fff2dc' },
    color(p) {
      let c = mix(fur, belly, smooth(0.2, 0.13, p[1]) * smooth(-0.15, 0.0, p[2]) * 0.9);
      const dm = Math.hypot((p[0] - muz[0]) * 0.85, p[1] - muz[1], (p[2] - muz[2]) * 0.8);
      let m = 1 - smooth(0.04, 0.062, dm);
      for (const s of [1, -1]) m = Math.max(m, 1 - smooth(0.03, 0.042, Math.hypot(p[0] - s * 0.046, p[1] - 0.343, p[2] - 0.212)));
      for (const s of [1, -1]) m = Math.max(m, 1 - smooth(0.03, 0.045, Math.hypot(p[0] - s * 0.083, p[1] - 0.383, p[2] - 0.168)));
      c = mix(c, mask, m);
      // darker wrinkle creases on the forehead
      const crease = Math.min(Math.abs(p[1] - 0.388 + Math.abs(p[0]) * 0.12), Math.abs(p[1] - 0.374 + Math.abs(p[0]) * 0.15));
      if (p[2] > 0.18 && Math.abs(p[0]) < 0.05) c = mix(c, mask, (1 - smooth(0.0, 0.009, crease)) * 0.4);
      return c;
    },
  });
  // nose
  parts.push({ name: 'nose', h: 0.002, colorHex: '#17110e', mat: { name: 'nose', rough: 0.25, coat: 0.8 },
    ops: [{ add: ell([0, 0.318, 0.247], [0.022, 0.0135, 0.011]), bone: 'Head' },
      { sub: sphere([0.009, 0.316, 0.258], 0.0045), k: 0.003 }, { sub: sphere([-0.009, 0.316, 0.258], 0.0045), k: 0.003 }] });
  // eyes: big glossy, half under the lids
  const eyeOps = [], shineOps = [];
  for (const s of [1, -1]) {
    eyeOps.push({ add: sphere([s * 0.046, 0.344, 0.213], 0.024), bone: s > 0 ? 'Eye_L' : 'Eye_R' });
    shineOps.push({ add: sphere([s * 0.046 + s * 0.006, 0.343, 0.236], 0.0042), bone: s > 0 ? 'Eye_L' : 'Eye_R' });
  }
  parts.push({ name: 'eyes', h: 0.0022, ops: eyeOps, colorHex: look.eye, mat: { name: 'eyes', rough: 0.08, coat: 1, coatRough: 0.03 } });
  parts.push({ name: 'eyeshine', h: 0.0013, ops: shineOps, colorHex: '#ffffff', mat: { name: 'eyeshine', emissive: '#ffffff', ei: 0.6 } });
  // the tongue, always out
  parts.push({ name: 'tongue', h: 0.0022, ne: 0.002, colorHex: look.tongue, bone: 'Tongue', mat: { name: 'tongue', rough: 0.3, coat: 0.6 },
    ops: [{ add: tube([[0.002, 0.276, 0.236], [0.006, 0.262, 0.252], [0.009, 0.24, 0.255], [0.01, 0.226, 0.25]], [0.012, 0.015, 0.016, 0.014]) },
      { and: ell([0.006, 0.25, 0.25], [0.025, 0.04, 0.0075], [-20, 0, 0]), k: 0.004 },
      { sub: cone([0.008, 0.268, 0.262], [0.01, 0.228, 0.258], 0.0015), k: 0.003 }],
    color: (p) => mix(hex(look.tongue), hex('#c8506a'), smooth(0.25, 0.27, p[1])) });
  // little rocket boots on all four paws
  const bootOps = [], jetOps = [], nozOps = [];
  const paws = [[1, 'F', 0.115, 0.058], [-1, 'F', 0.115, 0.058], [1, 'B', -0.11, 0.06], [-1, 'B', -0.11, 0.06]];
  for (const [s, fb, z, x0] of paws) {
    const x = s * x0, b = 'Paw_' + fb + (s > 0 ? 'L' : 'R');
    bootOps.push({ add: ell([x, 0.03, z + 0.008], [0.031, 0.03, 0.04]), bone: b, k: 0.01 });
    bootOps.push({ add: torus([x, 0.058, z], 0.026, 0.0065), bone: b, k: 0.008 });
    nozOps.push({ add: torus([x, 0.004, z + 0.006], 0.019, 0.005), bone: b });
    jetOps.push({ add: ell([x, 0.004, z + 0.006], [0.016, 0.0035, 0.016]), bone: b });
  }
  bootOps.push({ and: half([0, 1, 0], 0.064), k: 0.003 });
  parts.push({ name: 'boots', h: 0.004 / q, ops: bootOps, mat: { name: 'boots', rough: 0.4, coat: 0.5 },
    color: (p) => (p[1] < 0.012 ? hex('#1c1a20') : p[1] > 0.05 ? hex(look.jet) : hex(look.boot)) });
  parts.push({ name: 'nozzles', h: 0.0025, ops: nozOps, colorHex: '#c9c3b8', mat: { name: 'nozzles', rough: 0.25, metal: 1 } });
  parts.push({ name: 'jets', h: 0.0025, ops: jetOps, colorHex: look.jet, mat: { name: 'jets', emissive: look.jet, ei: 2.2 } });
  return parts;
}

// ---------------- flames (same idea as Bob's) ----------------
function flameGeometry(at, radius, length, boneIdx) {
  const g = new THREE.ConeGeometry(radius, length, 14, 6, true);
  g.rotateX(Math.PI); // tip down
  g.translate(at[0], at[1] - length / 2, at[2]);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 4), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const hot = [1, 0.95, 0.75], mid = [1, 0.55, 0.12], tip = [0.95, 0.18, 0.05];
  for (let i = 0; i < n; i++) {
    const t = clamp01((at[1] - g.attributes.position.getY(i)) / length);
    const c = t < 0.35 ? mix(hot, mid, t / 0.35) : mix(mid, tip, (t - 0.35) / 0.65);
    col.set([...c, 1 - t * t * 0.95], i * 4);
    si[i * 4] = boneIdx; sw[i * 4] = 1;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

// ---------------- animation ----------------
const S = Math.sin, PI2 = Math.PI * 2;
function girlClips(bones, who, F) {
  const hipH = F.S([0, 0.68, 0])[1];
  const arms = (l, r) => ({ UpperArm_L: l, UpperArm_R: r });
  const mk = (name, dur, fn, loop = true) => clipFrom(name, dur, fn, bones, 30, loop);
  const clips = [
    mk('idle', 2.0, (t) => {
      const b = S(t * PI2);
      return { Chest: [b * 1.2, 0, 0], Head: [-b * 1.5, S(t * PI2) * 3, b * 1.2], Spine: [0, 0, b * 0.6],
        UpperArm_L: [2, 0, 4 + b * 1.5], UpperArm_R: [2, 0, -4 - b * 1.5], LowerArm_L: [-8, 0, 0], LowerArm_R: [-8, 0, 0], Hips: { p: [0, b * 0.003, 0] } };
    }),
    mk('crouch', 0.16, (t) => {
      const k = ease.out(t);
      return { Hips: { p: [0, -0.085 * k * (hipH / 0.68), 0], r: [0, 0, 0] }, Spine: [14 * k, 0, 0], Head: [-10 * k, 0, 0],
        UpperLeg_L: [-42 * k, 0, 0], UpperLeg_R: [-42 * k, 0, 0], LowerLeg_L: [78 * k, 0, 0], LowerLeg_R: [78 * k, 0, 0], Foot_L: [-36 * k, 0, 0], Foot_R: [-36 * k, 0, 0],
        UpperArm_L: [30 * k, 0, 8], UpperArm_R: [30 * k, 0, -8], LowerArm_L: [-20 * k, 0, 0], LowerArm_R: [-20 * k, 0, 0] };
    }, false),
    mk('jump', 0.45, (t) => {
      const up = ease.out(Math.min(1, t * 2.2)), tuck = smooth(0.55, 1, t);
      return { Spine: [-6 * up, 0, 0], Head: [-8 * up, 0, 0],
        UpperArm_L: [-20 * up, 0, 150 * up - 40 * tuck], UpperArm_R: [-20 * up, 0, -150 * up + 40 * tuck], LowerArm_L: [-15, 0, 0], LowerArm_R: [-15, 0, 0],
        UpperLeg_L: [-25 * tuck, 0, 3], UpperLeg_R: [-8 * tuck, 0, -3], LowerLeg_L: [50 * tuck, 0, 0], LowerLeg_R: [30 * tuck + 8, 0, 0], Foot_L: [25, 0, 0], Foot_R: [25, 0, 0] };
    }, false),
    mk('boost', 0.5, (t) => {
      const w = S(t * PI2);
      return { Spine: [-4, 0, 0], Head: [-12, 0, 0], UpperArm_L: [22, 0, 18 + w * 3], UpperArm_R: [22, 0, -18 - w * 3], LowerArm_L: [-6, 0, 0], LowerArm_R: [-6, 0, 0],
        UpperLeg_L: [4 + w * 2, 0, 2], UpperLeg_R: [4 - w * 2, 0, -2], LowerLeg_L: [6, 0, 0], LowerLeg_R: [6, 0, 0], Foot_L: [32, 0, 0], Foot_R: [32, 0, 0] };
    }),
    mk('fall', 0.6, (t) => {
      const w = S(t * PI2);
      return { Spine: [6, 0, 0], Head: [8, 0, 0], UpperArm_L: [0, 0, 68 + w * 10], UpperArm_R: [0, 0, -68 - w * 10], LowerArm_L: [-20, 0, 10], LowerArm_R: [-20, 0, -10],
        UpperLeg_L: [-22 + w * 6, 0, 4], UpperLeg_R: [-10 - w * 6, 0, -4], LowerLeg_L: [35, 0, 0], LowerLeg_R: [25, 0, 0], Foot_L: [10, 0, 0], Foot_R: [10, 0, 0] };
    }),
    mk('land', 0.4, (t) => {
      const k = t < 0.3 ? ease.out(t / 0.3) : 1 - ease.inOut((t - 0.3) / 0.7);
      return { Hips: { p: [0, -0.07 * k * (hipH / 0.68), 0] }, Spine: [12 * k, 0, 0], UpperLeg_L: [-36 * k, 0, 0], UpperLeg_R: [-36 * k, 0, 0], LowerLeg_L: [66 * k, 0, 0], LowerLeg_R: [66 * k, 0, 0],
        Foot_L: [-30 * k, 0, 0], Foot_R: [-30 * k, 0, 0], UpperArm_L: [0, 0, 30 * k], UpperArm_R: [0, 0, -30 * k] };
    }, false),
    mk('wave', 1.2, (t) => {
      const w = S(t * PI2 * 2);
      return { UpperArm_R: [-10, 0, -150], LowerArm_R: [0, 0, -15 + w * 25], Hand_R: [0, 0, w * 10], Head: [0, -6, -4], Spine: [0, 0, 3], UpperArm_L: [4, 0, 5] };
    }),
    mk('flip', 0.7, (t) => {
      const k = ease.inOut(t), tuck = S(Math.PI * t);
      return { Hips: { r: [-360 * k, 0, 0], p: [0, 0, 0] }, Spine: [20 * tuck, 0, 0], Head: [15 * tuck, 0, 0],
        UpperLeg_L: [-95 * tuck, 0, 0], UpperLeg_R: [-95 * tuck, 0, 0], LowerLeg_L: [120 * tuck, 0, 0], LowerLeg_R: [120 * tuck, 0, 0],
        UpperArm_L: [-60 * tuck, 0, 20], UpperArm_R: [-60 * tuck, 0, -20], LowerArm_L: [-70 * tuck, 0, 0], LowerArm_R: [-70 * tuck, 0, 0] };
    }, false),
    mk('cheer', 0.8, (t) => {
      const b = Math.abs(S(t * PI2));
      return { Hips: { p: [0, b * 0.025, 0] }, UpperArm_L: [-10, 0, 140 + b * 25], UpperArm_R: [-10, 0, -140 - b * 25], LowerArm_L: [0, 0, 15], LowerArm_R: [0, 0, -15],
        Head: [-10 * b, 0, 0], Spine: [-4 * b, 0, 0] };
    }),
  ];
  if (who === 'mila') {
    const drop = hipH - 0.07;
    clips.push(mk('splits', 1.6, (t) => {
      const w = S(t * PI2);
      return { Hips: { p: [0, -drop, 0] }, UpperLeg_L: [-90, 0, 0], UpperLeg_R: [88, 0, 0], LowerLeg_L: [0, 0, 0], LowerLeg_R: [0, 0, 0], Foot_L: [40, 0, 0], Foot_R: [-20, 0, 0],
        Spine: [-4, 0, w * 3], UpperArm_L: [-5, 0, 135 + w * 8], UpperArm_R: [-5, 0, -135 + w * 8], Head: [-8, 0, -w * 5] };
    }));
    clips.push(mk('cartwheel', 0.9, (t) => {
      const k = t;
      const spread = S(Math.PI * Math.min(1, t * 1.2));
      return { Hips: { r: [0, 0, -360 * k], p: [0, 0, 0] }, UpperLeg_L: [0, 0, 45 * spread], UpperLeg_R: [0, 0, -45 * spread],
        UpperArm_L: [0, 0, 165 * spread + 5], UpperArm_R: [0, 0, -165 * spread - 5], Head: [0, 0, 0] };
    }, false));
  }
  return clips;
}

function pugClips(bones) {
  const mk = (name, dur, fn, loop = true) => clipFrom(name, dur, fn, bones, 30, loop);
  const legs = (f, b) => ({ Leg_FL: [f, 0, 0], Leg_FR: [f, 0, 0], Leg_BL: [b, 0, 0], Leg_BR: [b, 0, 0] });
  return [
    mk('idle', 2.4, (t) => {
      const b = S(t * PI2), pant = S(t * PI2 * 6);
      return { Body: { s: [1 + b * 0.015, 1 + b * 0.02, 1] }, Head: [b * 2, S(t * PI2) * 5, 0], Tongue: [pant * 6, 0, pant * 3], Tail: [0, 0, S(t * PI2 * 2) * 10] };
    }),
    mk('crouch', 0.16, (t) => { const k = ease.out(t); return { Body: { p: [0, -0.04 * k, 0] }, ...legs(-30 * k, 30 * k), Paw_FL: [30 * k, 0, 0], Paw_FR: [30 * k, 0, 0], Paw_BL: [-30 * k, 0, 0], Paw_BR: [-30 * k, 0, 0], Head: [-8 * k, 0, 0] }; }, false),
    mk('jump', 0.45, (t) => { const k = ease.out(Math.min(1, t * 2)); return { ...legs(-40 * k, 45 * k), Head: [-10 * k, 0, 0], Tongue: [-25 * k, 0, 0], Tail: [20 * k, 0, 0] }; }, false),
    mk('boost', 0.5, (t) => { const w = S(t * PI2 * 2); return { ...legs(18, -18), Head: [-6, 0, 0], Tongue: [-30 + w * 8, 0, w * 6], Tail: [0, 0, w * 15], Body: [-6, 0, 0] }; }),
    mk('fall', 0.6, (t) => { const w = S(t * PI2); return { Leg_FL: [-60 + w * 15, 0, 15], Leg_FR: [-60 - w * 15, 0, -15], Leg_BL: [40 + w * 10, 0, 10], Leg_BR: [40 - w * 10, 0, -10], Head: [8, 0, 0], Tongue: [20, 0, w * 10] }; }),
    mk('land', 0.4, (t) => { const k = t < 0.3 ? ease.out(t / 0.3) : 1 - ease.inOut((t - 0.3) / 0.7); return { Body: { p: [0, -0.035 * k, 0], s: [1 + 0.06 * k, 1 - 0.08 * k, 1] }, Head: [10 * k, 0, 0] }; }, false),
    mk('wave', 1.2, (t) => { const w = S(t * PI2 * 2); return { Leg_FR: [-110, 0, -10], Paw_FR: [30 + w * 30, 0, 0], Body: [-8, 0, 6], Head: [-6, 0, 8], Tail: [0, 0, S(t * PI2 * 4) * 25] }; }),
    mk('flip', 0.7, (t) => { const k = ease.inOut(t), tu = S(Math.PI * t); return { Body: { r: [-360 * k, 0, 0] }, ...legs(-60 * tu, 60 * tu), Head: [20 * tu, 0, 0] }; }, false),
    mk('cheer', 0.8, (t) => { const b = Math.abs(S(t * PI2)); return { Root: { p: [0, b * 0.04, 0] }, Tail: [0, 0, S(t * PI2 * 4) * 30], Head: [-10 * b, 0, 0], ...legs(-20 * b, 10 * b), Tongue: [-15 * b, 0, 0] }; }),
    mk('nap', 3.0, (t) => {
      const b = S(t * PI2);
      return { Body: { p: [0, -0.1, 0.0], s: [1 + b * 0.025, 1 + b * 0.03, 1] }, Chest: [0, 0, 0], Neck: [14, 0, 0], Head: [12 + b * 1.5, 12, 8],
        Leg_FL: [-80, 0, 8], Leg_FR: [-80, 0, -8], Paw_FL: [10, 0, 0], Paw_FR: [10, 0, 0], Leg_BL: [70, 0, 30], Leg_BR: [70, 0, -30],
        Eye_L: { s: [1, 0.08, 1] }, Eye_R: { s: [1, 0.08, 1] }, Tongue: [10, 0, 0], Tail: [0, 0, -10] };
    }),
  ];
}

// ---------------- assembly ----------------
export function build(who, lookOverrides = {}, opts = {}) {
  const look = { ...LOOKS[who], ...lookOverrides };
  const isPug = who === 'george';
  const F = isPug ? null : girlFrame(who, look);
  const sk = makeSkeleton(isPug ? pugBones() : girlBones(F));
  const parts = isPug ? pugParts(look) : girlParts(who, look, F);
  const root = new THREE.Group();
  root.name = who === 'dadClassic' ? 'Dad' : who[0].toUpperCase() + who.slice(1);   // the classic Dad keeps Dad's part names
  root.add(sk.root);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(sk.list);
  const materials = {};
  let tris = 0;
  const raws = parts.map((p) => meshPart(p));
  const total = raws.reduce((s, r) => s + r.idx.length / 3, 0);
  const budget = opts.budget || 0; // whole-character triangle budget (0 = full detail)
  // priority: hair and faces keep more detail, limbs and clothes give it up
  const PRI = { hair: 9, head: 9, arms: 9, skin: 2, fur: 2, shades: 4, lenses: 4, shirt: 0.7, shorts: 0.55, shoes: 0.6, soles: 0.8, shoetrim: 0.6, emblem: 1, sleeves: 0.8, trim: 0.8, boots: 0.6 };
  const isBig = (r) => r.idx.length / 3 > 1500;
  const small = raws.reduce((s, r) => s + (isBig(r) ? 0 : r.idx.length / 3), 0);
  const ratioFor = (base) => parts.reduce((s, p, i) => s + (isBig(raws[i]) ? Math.min(1, base * (PRI[p.name] || 1)) * raws[i].idx.length / 3 : 0), 0);
  let lo = 0, hi = 1;
  for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (ratioFor(m) + small > budget) hi = m; else lo = m; }
  const ratio = budget && total > budget ? lo : 1;
  // people: a fixed share of the budget per part, so faces, eyes and clothes edges all keep enough to look clean up close
  const SHARE = { head: 6000, skin: 1300, arms: 2600, eyes: 800, eyeshine: 300, features: 600, hair: 10500, trim: 2600, shirt: 2600, shorts: 800, shoes: 1300, soles: 1800, shoetrim: 500, sleeves: 2600, emblem: 500, nozzles: 252, jets: 80, teeth: 300, shades: 2200, lenses: 700, apron: 2600, cap: 1500, moustache: 700, coat: 3200, kerchief: 700, buttons: 320, cappeak: 400, hood: 3000, beard: 1500, dress: 2600, belt: 300, capfront: 700, plaid: 9000, sockband: 200, placket: 700, pockets: 600, flaps: 600, collar: 900, cuffs: 500, lids: 300, rolls: 700, tee: 400, bootcollar: 300, laces: 500, socks: 500, cappatch: 300 };
  const shareSum = parts.reduce((s, p2, i) => s + Math.min(p2.share ?? SHARE[p2.name] ?? 0, raws[i].idx.length / 3), 0);
  const shareScale = budget ? Math.min(1, budget / shareSum) : 1;
  for (const [pi, part] of parts.entries()) {
    const rt = raws[pi].idx.length / 3;
    const r = Math.min(1, ratio * (PRI[part.name] || 1));
    let target = r < 1 && rt > 1500 ? Math.round(rt * r) : 0;
    if (budget && !isPug) { const want = Math.round((part.share ?? SHARE[part.name] ?? 0) * shareScale); target = want && rt > want * 1.1 ? want : 0; }
    const g = partGeometry(part, sk.index, raws[pi], opts.simplify, target);
    if (!g.index || g.index.count === 0) continue;
    tris += g.index.count / 3;
    if (opts.log) opts.log.push([part.name, Math.round(rt), g.index.count / 3]);
    const mat = makeMaterial(part.mat || { name: part.name });
    materials[part.name] = mat;
    const mesh = new THREE.SkinnedMesh(g, mat);
    mesh.name = root.name + '_' + part.name;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
    mesh.bind(skeleton, new THREE.Matrix4());
  }
  // rocket flames, one cone per Flame_* bone
  const flameMat = makeMaterial({ flame: true, name: 'flame' });
  for (const b of sk.list.filter((b) => b.name.startsWith('Flame_'))) {
    const w = sk.world[b.name];
    const fg = flameGeometry(w, isPug ? 0.02 : 0.03, isPug ? 0.16 : 0.26, sk.index[b.name]);
    tris += fg.index.count / 3;
    const m = new THREE.SkinnedMesh(fg, flameMat);
    m.name = root.name + '_flame_' + b.name.slice(6);
    m.frustumCulled = false;
    root.add(m);
    m.bind(skeleton, new THREE.Matrix4());
  }
  const box3 = new THREE.Box3();
  root.updateMatrixWorld(true);
  let top = 0;
  root.traverse((o) => { if (o.isSkinnedMesh && !o.name.includes('flame')) { o.geometry.computeBoundingBox(); top = Math.max(top, o.geometry.boundingBox.max.y); } });
  const clips = isPug ? pugClips(sk.bones) : girlClips(sk.bones, who, F);
  root.userData = { height_m: +top.toFixed(3), character: who, look };
  root.animations = clips;
  return { root, clips, height_m: top, tris, materials, bones: sk.bones, skeleton };
}
