#!/usr/bin/env node
/* Trame « Modèle d'application » — génération des icônes PNG de l'application.
   Rasterise le dessin d'icon.svg (fond en dégradé radial, carte à bande
   dégradée et deux lignes) en icon-192.png et icon-512.png, sans aucune
   dépendance : Node seul (module zlib). Exécuté par GitHub Actions
   (.github/workflows/icones.yml) pour que le dépôt contienne les icônes
   requises par le manifeste (installation en application). Pour une nouvelle
   application : remplacer icon.svg puis adapter la fonction couleurPixel au
   nouveau dessin. */

"use strict";
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

/* ---------- Encodeur PNG ---------- */

const TABLE_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABLE_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function morceau(type, donnees) {
  const t = Buffer.from(type, "ascii");
  const l = Buffer.alloc(4);
  l.writeUInt32BE(donnees.length);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc32(Buffer.concat([t, donnees])));
  return Buffer.concat([l, t, donnees, c]);
}

function png(largeur, hauteur, rgba) {
  const entete = Buffer.alloc(13);
  entete.writeUInt32BE(largeur, 0);
  entete.writeUInt32BE(hauteur, 4);
  entete[8] = 8;  /* profondeur : 8 bits */
  entete[9] = 6;  /* couleur : RGBA */
  entete[10] = 0; entete[11] = 0; entete[12] = 0;
  const brut = Buffer.alloc(hauteur * (1 + largeur * 4));
  for (let y = 0; y < hauteur; y++) {
    brut[y * (1 + largeur * 4)] = 0; /* filtre : aucun */
    rgba.copy(brut, y * (1 + largeur * 4) + 1, y * largeur * 4, (y + 1) * largeur * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    morceau("IHDR", entete),
    morceau("IDAT", zlib.deflateSync(brut, { level: 9 })),
    morceau("IEND", Buffer.alloc(0)),
  ]);
}

/* ---------- Géométrie (espace de dessin 64 x 64, cf. icon.svg) ---------- */

function sdRectR(x, y, cx, cy, hx, hy, r) {
  /* Distance signée d'un rectangle arrondi : négative = intérieur. */
  const qx = Math.max(Math.abs(x - cx) - (hx - r), 0);
  const qy = Math.max(Math.abs(y - cy) - (hy - r), 0);
  return Math.sqrt(qx * qx + qy * qy) - r;
}

function distSegment(x, y, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l2));
  return Math.hypot(x - (x0 + t * dx), y - (y0 + t * dy));
}

function melange(c1, c2, t) {
  const u = Math.min(1, Math.max(0, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * u),
    Math.round(c1[1] + (c2[1] - c1[1]) * u),
    Math.round(c1[2] + (c2[2] - c1[2]) * u),
  ];
}

const FOND1 = [35, 41, 65];    /* #232941 */
const FOND2 = [11, 13, 20];    /* #0b0d14 */
const CARTE = [20, 22, 31];    /* #14161f */
const BORD = [58, 63, 85];     /* #3a3f55 */
const BANDE1 = [167, 139, 250]; /* #a78bfa */
const BANDE2 = [109, 90, 224];  /* #6d5ae0 */
const LIGNE = [139, 147, 167];  /* #8b93a7 */
/* Ligne courte à opacité .6 sur le fond de carte : fusion précalculée. */
const LIGNE2 = melange(LIGNE, CARTE, 0.6);

function couleurPixel(x, y) {
  /* Bande dégradée de la carte (par-dessus le bord supérieur). */
  const sdBande = sdRectR(x, y, 32, 22.5, 21, 5.5, 5);
  if (sdBande < 0) return melange(BANDE1, BANDE2, (x - 11) / 42);
  /* Lignes de contenu, extrémités arrondies. */
  if (distSegment(x, y, 22, 38, 42, 38) <= 1.5) return LIGNE;
  if (distSegment(x, y, 22, 31, 31, 31) <= 1.5) return LIGNE2;
  /* Carte : bord (trait de 2.5 centré sur le contour), puis fond. */
  const sdCarte = sdRectR(x, y, 32, 32, 21, 15, 5);
  if (Math.abs(sdCarte) <= 1.25) return BORD;
  if (sdCarte < 0) return CARTE;
  /* Fond : carré arrondi plein cadre en dégradé radial. */
  if (sdRectR(x, y, 32, 32, 32, 32, 14) <= 0) {
    const d = Math.hypot(x - 22.4, y - 17.92); /* centre 35 %, 28 %, rayon 110 % */
    return melange(FOND1, FOND2, d / 70.4);
  }
  return [0, 0, 0, 0];
}

/* ---------- Rendu (suréchantillonnage 4 x 4) ---------- */

function rendre(taille) {
  const SS = 4;
  const rgba = Buffer.alloc(taille * taille * 4);
  const f = (taille * SS) / 64;
  for (let py = 0; py < taille; py++) {
    for (let px = 0; px < taille; px++) {
      let rs = 0, gs = 0, bs = 0, as = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = couleurPixel((px * SS + sx + 0.5) / f, (py * SS + sy + 0.5) / f);
          rs += c[0]; gs += c[1]; bs += c[2]; as += c.length > 3 ? c[3] : 255;
        }
      }
      const k = (py * taille + px) * 4;
      rgba[k] = Math.round(rs / 16);
      rgba[k + 1] = Math.round(gs / 16);
      rgba[k + 2] = Math.round(bs / 16);
      rgba[k + 3] = Math.round(as / 16);
    }
  }
  return png(taille, taille, rgba);
}

/* ---------- Programme ---------- */

const racine = path.join(__dirname, "..");
fs.writeFileSync(path.join(racine, "icon-192.png"), rendre(192));
fs.writeFileSync(path.join(racine, "icon-512.png"), rendre(512));
console.log("icon-192.png et icon-512.png générés.");
