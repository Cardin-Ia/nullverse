// Packs the free models listed in models.list.mjs into record/art/models.bin.
// Run by hand when the list changes, never by the app or the build:
//   node tools/bake-models.mjs <folder with the unpacked model packs>
// It needs @gltf-transform/core, @gltf-transform/extensions, meshoptimizer,
// sharp and three, which are not dependencies of the app.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { actors, models } from "./models.list.mjs";

const [packs, libs = process.cwd()] = process.argv.slice(2);
const near = createRequire(path.resolve(libs, "x.js")),
  load = (n) => import(pathToFileURL(near.resolve(n)).href);
const { NodeIO } = await load("@gltf-transform/core"),
  { ALL_EXTENSIONS } = await load("@gltf-transform/extensions"),
  { MeshoptDecoder, MeshoptSimplifier } = await load("meshoptimizer"),
  sharp = (await load("sharp")).default,
  THREE = await load("three");
await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });

const roots = [
  "nice2dev-assets-3d-games-1.1.0/package/files/",
  "nice2dev-assets-3d-1.0.0/package/files/",
];
const lowpoly = "netforge-asset-library-files-0.2.0/package/library/lowpoly/";
function find(name) {
  const tries = name.startsWith("netforge/")
    ? [path.join(packs, lowpoly, name.slice(9) + ".glb")]
    : roots.map((r) => path.join(packs, r, name + ".glb"));
  return tries.find((f) => fs.existsSync(f));
}
const pictures = new Map();
async function pixels(texture) {
  if (!texture) return null;
  if (!pictures.has(texture))
    pictures.set(
      texture,
      await sharp(Buffer.from(texture.getImage()))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true }),
    );
  return pictures.get(texture);
}
const srgb = (v) =>
  v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
// Every triangle with its color, in the model's own space.
async function soup(doc) {
  const out = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const world = new THREE.Matrix4().fromArray(node.getWorldMatrix());
    for (const p of mesh.listPrimitives()) {
      const pos = p.getAttribute("POSITION"),
        uv = p.getAttribute("TEXCOORD_0"),
        tone = p.getAttribute("COLOR_0"),
        mat = p.getMaterial(),
        image = await pixels(mat?.getBaseColorTexture()),
        factor = mat?.getBaseColorFactor() ?? [1, 1, 1, 1];
      if (factor[3] < 0.2) continue;
      const index = p.getIndices(),
        n = index ? index.getCount() : pos.getCount();
      const at = (i) => (index ? index.getScalar(i) : i);
      out.push({
        node,
        prim: p,
        world,
        skin: node.getSkin(),
        faces: Array.from({ length: n / 3 }, (_, f) => {
          const ids = [0, 1, 2].map((j) => at(f * 3 + j));
          let c = factor.slice(0, 3).map(srgb);
          if (image && uv) {
            const u = [0, 0];
            for (const i of ids) {
              const e = uv.getElement(i, []);
              u[0] += e[0] / 3;
              u[1] += e[1] / 3;
            }
            const { data, info } = image,
              x = Math.min(
                info.width - 1,
                Math.floor((u[0] - Math.floor(u[0])) * info.width),
              ),
              y = Math.min(
                info.height - 1,
                Math.floor((u[1] - Math.floor(u[1])) * info.height),
              ),
              q = (y * info.width + x) * 4;
            c = [0, 1, 2].map((j) => (data[q + j] / 255) * c[j]);
          } else if (tone && !image) {
            const e = tone.getElement(ids[0], []);
            c = c.map((v, j) => v * srgb(e[j]));
          }
          return { ids, c };
        }),
        pos,
      });
    }
  }
  return out;
}
// Fifteen or so colors are plenty for one small thing.
function palette(colors, most = 40) {
  let bins = colors.map((c) => ({ c, n: 1 }));
  const list = [];
  for (const { c } of bins) {
    let near = list.find(
      (l) => Math.hypot(...l.c.map((v, j) => v - c[j])) < 0.045,
    );
    if (!near) list.push((near = { c: [...c], n: 0 }));
    near.n++;
  }
  list.sort((a, b) => b.n - a.n);
  const top = list.slice(0, most).map((l) => l.c);
  return {
    top,
    pick: (c) => {
      let best = 0,
        d = 9;
      top.forEach((t, i) => {
        const e = Math.hypot(...t.map((v, j) => v - c[j]));
        if (e < d) ((d = e), (best = i));
      });
      return best;
    },
  };
}
const hex = (c) =>
  "#" +
  c
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

function lower(points, faces, paint, target) {
  if (faces.length / 3 <= target) return { faces, paint };
  // Colors are cut apart first so borders between them stay put.
  const key = new Map(),
    back = [],
    cut = new Uint32Array(faces.length);
  for (let i = 0; i < faces.length; i++) {
    const k = faces[i] + "|" + paint[Math.floor(i / 3)];
    if (!key.has(k)) {
      key.set(k, back.length);
      back.push([faces[i], paint[Math.floor(i / 3)]]);
    }
    cut[i] = key.get(k);
  }
  const pts = new Float32Array(back.length * 3);
  back.forEach(([v], i) => pts.set(points.subarray(v * 3, v * 3 + 3), i * 3));
  let [small] = MeshoptSimplifier.simplify(cut, pts, 3, target * 3, 0.03);
  if (small.length / 3 > target * 1.25 && MeshoptSimplifier.simplifySloppy) {
    const [more] = MeshoptSimplifier.simplify(small, pts, 3, target * 3, 0.09);
    small = more;
  }
  return {
    faces: Array.from(small, (i) => back[i][0]),
    paint: Array.from(
      { length: small.length / 3 },
      (_, f) => back[small[f * 3]][1],
    ),
  };
}
async function bake(name, [file, target, clips]) {
  const where = find(file);
  if (!where) return console.log("missing", name, file);
  const doc = await io.read(where),
    parts = await soup(doc),
    looks = [["still", null, 0]];
  const nodes = doc.getRoot().listNodes(),
    moves = doc.getRoot().listAnimations();
  if (clips) {
    looks.length = 0;
    for (const [as, [want, n]] of Object.entries(clips)) {
      const a =
        moves.find((m) =>
          want.test ? want.test(m.getName()) : m.getName() === want,
        ) ??
        moves.find((m) =>
          want.test ? want.test(m.getName().replace(/_\w+$/, "")) : false,
        );
      if (!a) continue;
      const end = Math.max(
        ...a.listSamplers().map((s) => s.getInput().getMax([])[0]),
      );
      for (let i = 0; i < n; i++)
        looks.push([
          as,
          a,
          n > 1 ? (end * i) / (/jump/.test(as) ? n - 1 : n) : end * 0.5,
        ]);
    }
    if (!looks.length) looks.push(["idle", null, 0]);
  }
  const rest = nodes.map((n) => [
    n.getTranslation(),
    n.getRotation(),
    n.getScale(),
  ]);
  const poses = [];
  for (const [, move, time] of looks) {
    nodes.forEach((n, i) => {
      n.setTranslation(rest[i][0]);
      n.setRotation(rest[i][1]);
      n.setScale(rest[i][2]);
    });
    for (const ch of move?.listChannels() ?? []) {
      const node = ch.getTargetNode(),
        what = ch.getTargetPath(),
        s = ch.getSampler(),
        times = s.getInput(),
        values = s.getOutput(),
        n = times.getCount(),
        cubic = s.getInterpolation() === "CUBICSPLINE";
      if (!node || what === "weights") continue;
      let i = 0;
      while (i < n - 1 && times.getScalar(i + 1) <= time) i++;
      const j = Math.min(n - 1, i + 1),
        t0 = times.getScalar(i),
        t1 = times.getScalar(j),
        f = t1 > t0 ? Math.min(1, Math.max(0, (time - t0) / (t1 - t0))) : 0,
        get = (k) => values.getElement(cubic ? k * 3 + 1 : k, []);
      const a = get(i),
        b = get(j);
      if (what === "rotation") {
        const q = new THREE.Quaternion(...a).slerp(
          new THREE.Quaternion(...b),
          f,
        );
        node.setRotation([q.x, q.y, q.z, q.w]);
      } else {
        const v = a.map((x, k) => x + (b[k] - x) * f);
        what === "translation" ? node.setTranslation(v) : node.setScale(v);
      }
    }
    const pts = [];
    for (const part of parts) {
      const n = part.pos.getCount(),
        v = new THREE.Vector3(),
        sum = new THREE.Vector3(),
        world = new THREE.Matrix4().fromArray(part.node.getWorldMatrix());
      let bones;
      if (part.skin) {
        const inverse = part.skin.getInverseBindMatrices();
        bones = part.skin
          .listJoints()
          .map((j, i) =>
            new THREE.Matrix4()
              .fromArray(j.getWorldMatrix())
              .multiply(
                new THREE.Matrix4().fromArray(inverse.getElement(i, [])),
              ),
          );
      }
      const J = part.prim.getAttribute("JOINTS_0"),
        G = part.prim.getAttribute("WEIGHTS_0");
      for (let i = 0; i < n; i++) {
        v.fromArray(part.pos.getElement(i, []));
        if (bones && J) {
          const js = J.getElement(i, []),
            ws = G.getElement(i, []);
          sum.set(0, 0, 0);
          let all = 0;
          ws.forEach((w, k) => {
            if (!w) return;
            all += w;
            sum.addScaledVector(v.clone().applyMatrix4(bones[js[k]]), w);
          });
          v.copy(sum.multiplyScalar(1 / (all || 1)));
        } else v.applyMatrix4(world);
        pts.push(v.x, v.y, v.z);
      }
    }
    poses.push(Float32Array.from(pts));
  }
  // One list of triangles over all parts.
  let faces = [],
    tint = [],
    base = 0;
  for (const p of parts) {
    for (const f of p.faces) {
      faces.push(...f.ids.map((i) => i + base));
      tint.push(f.c);
    }
    base += p.pos.getCount();
  }
  const pal = palette(tint);
  let paint = tint.map(pal.pick);
  // Points in the same place in the first look are one point.
  const known = new Map(),
    first = poses[0],
    merge = [];
  let size = 0;
  for (let i = 0; i < first.length; i++)
    size = Math.max(size, Math.abs(first[i]));
  for (let i = 0; i < first.length / 3; i++) {
    const k = poses
      .slice(0, 3)
      .map((p) =>
        [0, 1, 2].map((j) => Math.round((p[i * 3 + j] / size) * 2000)).join(),
      )
      .join("|");
    if (!known.has(k)) known.set(k, i);
    merge.push(known.get(k));
  }
  faces = faces.map((i) => merge[i]);
  const keep = [];
  for (let f = 0; f < paint.length; f++) {
    const [a, b, c] = faces.slice(f * 3, f * 3 + 3);
    if (a !== b && b !== c && a !== c) keep.push(f);
  }
  paint = keep.map((f) => paint[f]);
  faces = keep.flatMap((f) => faces.slice(f * 3, f * 3 + 3));
  ({ faces, paint } = lower(first, faces, paint, target));
  const used = [...new Set(faces)],
    slot = new Map(used.map((v, i) => [v, i])),
    colorsUsed = [...new Set(paint)];
  let lo = [9e9, 9e9, 9e9],
    hi = [-9e9, -9e9, -9e9];
  // The first look says where the middle and the floor are.
  for (const v of used)
    for (let j = 0; j < 3; j++) {
      lo[j] = Math.min(lo[j], first[v * 3 + j]);
      hi[j] = Math.max(hi[j], first[v * 3 + j]);
    }
  const scale = 1 / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]),
    mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  const done = poses.map((p) =>
    Float32Array.from(
      used.flatMap((v) =>
        [0, 1, 2].map((j) => (p[v * 3 + j] - mid[j]) * scale),
      ),
    ),
  );
  lo = [9, 9, 9];
  hi = [-9, -9, -9];
  for (const p of done)
    for (let i = 0; i < p.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3], p[i]);
      hi[i % 3] = Math.max(hi[i % 3], p[i]);
    }
  const acts = {};
  looks.forEach(([as], i) => ((acts[as] ??= [i, 0]), acts[as][1]++));
  return {
    head: {
      name,
      v: used.length,
      f: paint.length,
      poses: done.length,
      ...(clips && { acts }),
      lo: lo.map((x) => +x.toFixed(4)),
      hi: hi.map((x) => +x.toFixed(4)),
      colors: colorsUsed.map((c) => hex(pal.top[c])),
    },
    done,
    faces: faces.map((v) => slot.get(v)),
    paint: paint.map((c) => colorsUsed.indexOf(c)),
  };
}
const shorts = (list) => {
  const out = new Uint8Array(list.length * 2);
  let last = 0;
  list.forEach((v, i) => {
    let d = (v - last) & 65535;
    if (d > 32767) d -= 65536;
    const z = ((d << 1) ^ (d >> 31)) & 65535;
    out[i] = z & 255;
    out[list.length + i] = z >> 8;
    last = v;
  });
  return out;
};
const heads = [],
  body = [];
for (const [name, spec] of [
  ...Object.entries(models),
  ...Object.entries(actors),
]) {
  const m = await bake(name, spec).catch((e) =>
    console.log("failed", name, e.message),
  );
  if (!m) continue;
  heads.push(m.head);
  const { lo, hi } = m.head;
  for (const p of m.done)
    for (let j = 0; j < 3; j++)
      body.push(
        shorts(
          Array.from({ length: m.head.v }, (_, i) =>
            Math.max(
              0,
              Math.round(
                ((p[i * 3 + j] - lo[j]) / (hi[j] - lo[j] || 1)) * 4095,
              ),
            ),
          ),
        ),
      );
  body.push(shorts(m.faces), Uint8Array.from(m.paint));
}
// Which colors are window panes, and which may change from copy to copy.
const hsl = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255),
    hi = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    d = hi - lo,
    l = (hi + lo) / 2;
  const hue = !d
    ? 0
    : hi === r
      ? ((g - b) / d + 6) % 6
      : hi === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return [hue * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
};
const panes = (name, [h, s, l]) =>
  /^(sky|block|home|works|tram|subway|bullet|engine|carriage)/.test(name)
    ? h > 200 && h < 222 && s > 0.5 && l > 0.6 && l < 0.89
    : /^(sedan|taxi|van|suv|sport|hatch|truck|delivery|police|ambulance|firetruck|tractor)/.test(
          name,
        )
      ? false
      : /^shop/.test(name)
        ? (h > 180 && h < 215 && l > 0.66 && l < 0.88 && s < 0.3) ||
          (h > 195 && h < 212 && s > 0.45 && l > 0.55)
        : /^(church|tavern|cottage|castle|windmill|market|watchtower|docks|lumbermill)/.test(
              name,
            )
          ? h > 25 && h < 48 && s > 0.45 && l > 0.6
          : /^(lamp)/.test(name)
            ? h > 25 && h < 60 && s > 0.45 && l > 0.5
            : false;
const dyed = (name, [h, s]) =>
  /^(home|truck|delivery|hatch)/.test(name)
    ? h > 140 && h < 170 && s > 0.3
    : /^(sedan|sport)$/.test(name)
      ? h < 20 && s > 0.6
      : name === "van" || name === "suv"
        ? (h > 212 && h < 235 && s > 0.45) ||
          (name === "suv" && h > 30 && h < 45 && s > 0.6)
        : /^(church|tavern|cottage|castle|windmill|watchtower|docks|market|ship|lumbermill|shrine|flag|bed|parasol|tent|small-tent)/.test(
              name,
            )
          ? (h > 195 && h < 232 && s > 0.5) ||
            (/tent/.test(name) && s > 0.5 && (h < 12 || h > 345)) ||
            (name === "parasol" && h > 140 && h < 170)
          : /tree|oak|bush|grass|fern/.test(name)
            ? h > 70 && h < 190 && s > 0.2
            : false;
// Leaves from one pack are nearly blue. Bring them back to a garden.
const leafy =
  /tree|oak|pine|palm|cactus|bush|grass|fern|flower|lily|rock|hedge/;
const natural = (hexed) => {
  const [h, s, l] = hsl(hexed);
  if (h < 140 || h > 195 || s < 0.25) return hexed;
  const H = 118 + (h - 165) * 0.3,
    S2 = s * 0.52,
    L = l * 0.86,
    a = S2 * Math.min(L, 1 - L),
    f = (n) => {
      const k = (n + H / 30) % 12;
      return L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
  return hex([f(0), f(8), f(4)]);
};
for (const h of heads) {
  const tones = h.colors.map(hsl),
    at = (test) =>
      tones.map((t, i) => (test(h.name, t) ? i : -1)).filter((i) => i >= 0);
  const glass = at(panes),
    dye = at(dyed);
  if (glass.length) h.glass = glass;
  if (dye.length) h.dye = dye;
  if (leafy.test(h.name)) h.colors = h.colors.map(natural);
}
const head = Buffer.from(JSON.stringify(heads)),
  size = Buffer.alloc(4);
size.writeUInt32LE(head.length);
fs.writeFileSync("record/art/models.bin", Buffer.concat([size, head, ...body]));
console.log(
  heads.length,
  "models,",
  fs.statSync("record/art/models.bin").size,
  "bytes,",
  heads.reduce((n, h) => n + h.f, 0),
  "faces",
);
