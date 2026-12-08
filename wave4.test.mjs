import assert from "node:assert/strict";
import test from "node:test";
import { handleMeshInspectRequest, handleViewRequest } from "./index.js";
import { parse3mfModelXml, parseStlBuffer } from "./mesh-inspect.js";

function makeMockRes() {
  let status = 0;
  let headers = {};
  let body = "";
  return {
    writeHead(s, h) { status = s; headers = h || {}; },
    end(c) { body = String(c || ""); },
    get status() { return status; },
    get headers() { return headers; },
    get body() { return body; },
  };
}

test("wave4 HTML canvas: ?live=1 injects window.onerror bridge and ?download=1 sets attachment header", () => {
  const html = "<!doctype html><html><head><title>Demo</title></head><body><h1>Hi</h1></body></html>";
  const rLive = makeMockRes();
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/tmp/app.html&live=1", headers: {} },
    rLive,
    { exists: () => true, stat: () => ({ isFile: () => true, size: html.length }), readFile: () => Buffer.from(html) },
  );
  assert.equal(rLive.status, 200);
  assert.match(rLive.body, /data-dfr-error-bridge/);
  assert.match(rLive.body, /dfr-html-error/);

  const rDl = makeMockRes();
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/tmp/app.html&download=1", headers: {} },
    rDl,
    { exists: () => true, stat: () => ({ isFile: () => true, size: html.length }), readFile: () => Buffer.from(html) },
  );
  assert.equal(rDl.status, 200);
  assert.match(String(rDl.headers["Content-Disposition"]), /attachment; filename="app\.html"/);
});

test("wave4 3D mesh-inspect: detects watertight closed tetrahedron STL and open-hole non-watertight mesh", () => {
  // Closed tetrahedron (4 triangles, 6 shared edges -> watertight = true)
  const closedAscii = `solid tetra
facet normal 0 0 -1
 outer loop
  vertex 0 0 0
  vertex 10 0 0
  vertex 0 10 0
 endloop
endfacet
facet normal 0 -1 0
 outer loop
  vertex 0 0 0
  vertex 0 0 10
  vertex 10 0 0
 endloop
endfacet
facet normal -1 0 0
 outer loop
  vertex 0 0 0
  vertex 0 10 0
  vertex 0 0 10
 endloop
endfacet
facet normal 1 1 1
 outer loop
  vertex 10 0 0
  vertex 0 0 10
  vertex 0 10 0
 endloop
endfacet
endsolid tetra`;
  const closed = parseStlBuffer(Buffer.from(closedAscii, "utf8"));
  assert.equal(closed.triangles, 4);
  assert.equal(closed.watertight, true);
  assert.equal(closed.openBoundaryEdges, 0);
  assert.equal(closed.fitsBambuH2C, true);
  assert.deepEqual(closed.bounds, { sizeX: 10, sizeY: 10, sizeZ: 10 });

  // Open single triangle -> 3 open boundary edges -> watertight = false
  const openXml = `<model><resources><object id="1"><mesh><vertices>
    <vertex x="0" y="0" z="0"/><vertex x="20" y="0" z="0"/><vertex x="0" y="30" z="0"/>
  </vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object></resources></model>`;
  const open = parse3mfModelXml(openXml);
  assert.equal(open.triangles, 1);
  assert.equal(open.watertight, false);
  assert.equal(open.openBoundaryEdges, 3);

  const res = makeMockRes();
  handleMeshInspectRequest(
    { method: "GET", url: "/plugins/finder-reveal/mesh-inspect?path=/tmp/part.stl", headers: {} },
    res,
    { inspect: () => ({ ...closed, engines: ["builtin-canvas3d"] }) },
  );
  assert.equal(res.status, 200);
  assert.equal(JSON.parse(res.body).watertight, true);
});
