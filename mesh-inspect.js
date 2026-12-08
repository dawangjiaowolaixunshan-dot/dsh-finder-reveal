import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname } from "node:path";

const MAX_MESH_FILE_BYTES = 64 * 1024 * 1024;
const MAX_PREVIEW_TRIANGLES = 5000;

function quantizeVertex(x, y, z) {
  return `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
}

function analyzeTriangles(triangles) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const edgeCounts = new Map();
  const addEdge = (a, b) => {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    edgeCounts.set(key, (edgeCounts.get(key) || 0) + 1);
  };

  for (let i = 0; i < triangles.length; i++) {
    const t = triangles[i];
    for (let k = 0; k < 3; k++) {
      const p = t[k];
      if (p[0] < minX) minX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[2] < minZ) minZ = p[2];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] > maxY) maxY = p[1];
      if (p[2] > maxZ) maxZ = p[2];
    }
    const k0 = quantizeVertex(t[0][0], t[0][1], t[0][2]);
    const k1 = quantizeVertex(t[1][0], t[1][1], t[1][2]);
    const k2 = quantizeVertex(t[2][0], t[2][1], t[2][2]);
    addEdge(k0, k1);
    addEdge(k1, k2);
    addEdge(k2, k0);
  }

  let openBoundaryEdges = 0;
  let nonManifoldEdges = 0;
  for (const count of edgeCounts.values()) {
    if (count === 1) openBoundaryEdges++;
    else if (count > 2) nonManifoldEdges++;
  }

  const hasGeom = triangles.length > 0 && Number.isFinite(minX);
  const sizeX = hasGeom ? Number((maxX - minX).toFixed(2)) : 0;
  const sizeY = hasGeom ? Number((maxY - minY).toFixed(2)) : 0;
  const sizeZ = hasGeom ? Number((maxZ - minZ).toFixed(2)) : 0;
  const center = hasGeom
    ? [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2]
    : [0, 0, 0];

  // Downsample uniformly for fast interactive Canvas 3D preview
  const step = triangles.length > MAX_PREVIEW_TRIANGLES
    ? Math.ceil(triangles.length / MAX_PREVIEW_TRIANGLES)
    : 1;
  const preview = [];
  for (let i = 0; i < triangles.length; i += step) {
    const t = triangles[i];
    preview.push([
      Number((t[0][0] - center[0]).toFixed(3)),
      Number((t[0][1] - center[1]).toFixed(3)),
      Number((t[0][2] - center[2]).toFixed(3)),
      Number((t[1][0] - center[0]).toFixed(3)),
      Number((t[1][1] - center[1]).toFixed(3)),
      Number((t[1][2] - center[2]).toFixed(3)),
      Number((t[2][0] - center[0]).toFixed(3)),
      Number((t[2][1] - center[1]).toFixed(3)),
      Number((t[2][2] - center[2]).toFixed(3)),
    ]);
  }

  return {
    triangles: triangles.length,
    bounds: { sizeX, sizeY, sizeZ },
    fitsBambuH2C: sizeX <= 325 && sizeY <= 320 && sizeZ <= 325,
    openBoundaryEdges,
    nonManifoldEdges,
    watertight: triangles.length > 0 && openBoundaryEdges === 0 && nonManifoldEdges === 0,
    preview,
  };
}

export function parseStlBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 15) {
    throw new Error("STL 文件内容为空或损坏");
  }
  // Check binary STL exact byte length: 80-byte header + 4-byte count + count * 50
  if (buf.length >= 84) {
    const triCount = buf.readUInt32LE(80);
    const expected = 84 + triCount * 50;
    if (triCount > 0 && expected === buf.length) {
      const triangles = new Array(triCount);
      let off = 84;
      for (let i = 0; i < triCount; i++) {
        // skip 12-byte normal
        off += 12;
        const v0 = [buf.readFloatLE(off), buf.readFloatLE(off + 4), buf.readFloatLE(off + 8)];
        off += 12;
        const v1 = [buf.readFloatLE(off), buf.readFloatLE(off + 4), buf.readFloatLE(off + 8)];
        off += 12;
        const v2 = [buf.readFloatLE(off), buf.readFloatLE(off + 4), buf.readFloatLE(off + 8)];
        off += 14; // 12 bytes + 2-byte attribute count
        triangles[i] = [v0, v1, v2];
      }
      return { format: "stl-binary", ...analyzeTriangles(triangles) };
    }
  }
  // Fallback: ASCII STL
  const text = buf.toString("utf8");
  const vertexRe = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
  const verts = [];
  let m;
  while ((m = vertexRe.exec(text)) !== null) {
    verts.push([Number(m[1]), Number(m[2]), Number(m[3])]);
  }
  const triangles = [];
  for (let i = 0; i + 2 < verts.length; i += 3) {
    triangles.push([verts[i], verts[i + 1], verts[i + 2]]);
  }
  if (triangles.length === 0) throw new Error("无法解析 STL 三角网格数据");
  return { format: "stl-ascii", ...analyzeTriangles(triangles) };
}

export function parse3mfModelXml(xml) {
  const vertices = [];
  const vRe = /<vertex\b[^>]*\bx="([^"]+)"[^>]*\by="([^"]+)"[^>]*\bz="([^"]+)"[^>]*\/?>/g;
  let m;
  while ((m = vRe.exec(xml)) !== null) {
    vertices.push([Number(m[1]), Number(m[2]), Number(m[3])]);
  }
  const triangles = [];
  const tRe = /<triangle\b[^>]*\bv1="(\d+)"[^>]*\bv2="(\d+)"[^>]*\bv3="(\d+)"[^>]*\/?>/g;
  while ((m = tRe.exec(xml)) !== null) {
    const a = vertices[Number(m[1])];
    const b = vertices[Number(m[2])];
    const c = vertices[Number(m[3])];
    if (a && b && c) triangles.push([a, b, c]);
  }
  if (triangles.length === 0) throw new Error("3MF 模型中未检测到有效三角网格");
  return { format: "3mf", ...analyzeTriangles(triangles) };
}

export function detectLocal3dEngines() {
  const engines = ["builtin-canvas3d"];
  for (const [name, paths] of [
    ["blender", ["/Applications/Blender.app/Contents/MacOS/Blender", "/opt/homebrew/bin/blender"]],
    ["openscad", ["/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/opt/homebrew/bin/openscad", "/usr/local/bin/openscad"]],
  ]) {
    if (paths.some((p) => existsSync(p))) engines.push(name);
  }
  return engines;
}

export function inspectMeshFile(filePath) {
  if (!existsSync(filePath)) throw new Error(`文件不存在：${filePath}`);
  const st = statSync(filePath);
  if (!st.isFile() || st.size > MAX_MESH_FILE_BYTES) {
    throw new Error("3D 模型文件过大（上限 64MB）或不是普通文件");
  }
  const ext = extname(filePath).toLowerCase();
  if (ext === ".stl") {
    return { ...parseStlBuffer(readFileSync(filePath)), engines: detectLocal3dEngines() };
  }
  if (ext === ".3mf") {
    const xml = execFileSync("unzip", ["-p", filePath, "3D/3dmodel.model"], {
      maxBuffer: 48 * 1024 * 1024,
      encoding: "utf8",
    });
    return { ...parse3mfModelXml(xml), engines: detectLocal3dEngines() };
  }
  throw new Error(`暂不支持的 3D 网格格式：${ext}`);
}
