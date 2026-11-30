/* Loads the Rust core (core/bruhcore.wasm, built from core-rs/) and hands it to the table as BB.rs.
   BB.rs.ex   the core's functions (bb_step_ball, bb_move_flippers, ...: see core-rs/src/lib.rs)
   BB.rs.io   the shared window onto one ball [x, y, vx, vy, r] (two for bb_pair)
   BB.rs.ev   the events from the last bb_step_ball, 8 numbers each [type, index, vn, nx, ny, x, y, extra]
   BB.rs.ready  a promise for when it has loaded. In a browser the core loads in the background, so a table checks
   BB.rs.ex before it runs physics. Headless tools set window.BB_CORE_WASM to the file's bytes first and get it at once. */
(function () {
  const BB = window.BB = window.BB || {};
  const rs = BB.rs = { ex: null, io: null, ev: null, ready: null, error: null };
  function use(inst) {
    const ex = inst.exports, mem = ex.memory.buffer;
    rs.io = new Float64Array(mem, ex.bb_io(), 10); rs.ev = new Float64Array(mem, ex.bb_events(), 64 * 8); rs.ex = ex;
    return rs;
  }
  if (window.BB_CORE_WASM) { use(new WebAssembly.Instance(new WebAssembly.Module(window.BB_CORE_WASM))); rs.ready = Promise.resolve(rs); return; }
  const me = document.currentScript && document.currentScript.src, url = new URL('bruhcore.wasm', me || location.href);
  if (me) url.search = new URL(me).search;   // the same ?v= as this script, so a new core isn't served from cache
  const slow = () => fetch(url).then(r => r.arrayBuffer()).then(b => WebAssembly.instantiate(b));
  rs.ready = (WebAssembly.instantiateStreaming ? WebAssembly.instantiateStreaming(fetch(url)).catch(slow) : slow())
    .then(r => use(r.instance)).catch(e => { rs.error = e; throw e; });
})();
