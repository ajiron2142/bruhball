/* Bruhball camera: CENTRE, the one camera every table uses (picked in the feel lab).
   It keeps the ball near the middle of the screen and never lets it get within 30% of the bottom edge, so a falling
   ball is in clear view on its way to the flippers. It catches up quicker when the ball moves down than up.
   The camera only moves up and down; the whole table width always fits. */
(function () {
  // y: the camera's top now. b: the ball to watch. o.hold: the ball is waiting (plunger, serve, drain), so show
  // o.bottom (the camera top that shows the flippers). o.play: the ball is in play, so keep it inside the margins.
  // o.top: the smallest gap between the ball and the top edge (room for the score). Returns the new camera top.
  function centreCam(y, b, viewH, dt, o) {
    const ty = o.hold ? o.bottom : b.y - viewH * .5;
    y += (ty - y) * (1 - Math.exp(-dt * (ty > y ? 6 : 4.5)));
    if (o.play) {
      const mb = viewH * .3, mt = Math.min(viewH * .3, o.top);
      if (b.y - y > viewH - mb) y = b.y - viewH + mb;
      if (b.y - y < mt) y = b.y - mt;
    }
    return y;
  }
  window.BB = Object.assign(window.BB || {}, { centreCam });
})();
