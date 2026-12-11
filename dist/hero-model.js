'use strict';

const canvas = document.getElementById('hero-model');
const toggle = document.getElementById('model-toggle');
const context = canvas?.getContext('2d');

if (context && toggle) {
  const stage = canvas.parentElement;
  const poster = stage.querySelector('img');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const vertices = [
    [-2.7, .35, -.3], [-1.55, -1.15, .38], [-.2, -.55, -.48],
    [1.25, -1.48, .5], [2.65, -.15, -.28],
    [-2.3, 1.25, .08], [-1.13, .95, 1.13], [.08, .85, .05],
    [1.37, 1.35, 1.02], [2.33, .72, .22]
  ];
  const front = [[0,1,5],[1,6,5],[1,2,6],[2,7,6],[2,3,7],[3,8,7],[3,4,8],[4,9,8]];
  const edge = [0,1,2,3,4,9,8,7,6,5];
  vertices.push(...vertices.map(([x,y,z]) => [x,y,z-.22]));
  const faces = [
    ...front,
    ...front.map(face => face.map(i => i+10).reverse()),
    ...edge.map((i, index) => {
      const next = edge[(index+1)%edge.length];
      return [i, i+10, next+10, next];
    })
  ];
  let running = !reducedMotion.matches;
  let inView = true;
  let frame = 0;
  let angle = .05;
  let previousTime = 0;

  function paint() {
    const width = canvas.width, height = canvas.height;
    if (!width || !height) return;
    const yaw = angle;
    const pitch = -.15 + Math.sin(angle * 1.5) * .16;
    const scale = Math.min(width / 7.1, height / 5.4);
    const points = vertices.map(([x,y,z]) => {
      const rx = x*Math.cos(yaw) + z*Math.sin(yaw);
      const rz = -x*Math.sin(yaw) + z*Math.cos(yaw);
      const ry = y*Math.cos(pitch) - rz*Math.sin(pitch);
      const depth = y*Math.sin(pitch) + rz*Math.cos(pitch);
      const perspective = 8 / (8-depth);
      return { x:rx, y:ry, z:depth, px:width/2 + rx*scale*perspective, py:height/2 + ry*scale*perspective };
    });
    const surfaces = faces.map(face => {
      const polygon = face.map(i => points[i]);
      const [a,b,c] = polygon;
      const u = [b.x-a.x,b.y-a.y,b.z-a.z];
      const v = [c.x-a.x,c.y-a.y,c.z-a.z];
      const normal = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      return {polygon, normal, depth:polygon.reduce((sum,p)=>sum+p.z,0)/polygon.length};
    }).sort((a,b)=>a.depth-b.depth);

    context.clearRect(0,0,width,height);
    for (const { polygon, normal } of surfaces) {
      const length = Math.hypot(...normal) || 1;
      const diffuse = Math.abs((-.36*normal[0]-.54*normal[1]+.76*normal[2])/length);
      const light = 19 + diffuse * 47;
      const gradient = context.createLinearGradient(0,height*.16,width*.8,height*.85);
      gradient.addColorStop(0, `hsl(43 95% ${Math.min(85,light+20)}%)`);
      gradient.addColorStop(.42, `hsl(39 93% ${light}%)`);
      gradient.addColorStop(.53, `hsl(48 95% ${Math.min(88,light+14)}%)`);
      gradient.addColorStop(1, `hsl(30 86% ${light*.53}%)`);
      context.beginPath();
      polygon.forEach((p,i) => i ? context.lineTo(p.px,p.py) : context.moveTo(p.px,p.py));
      context.closePath();
      context.fillStyle = gradient;
      context.fill();
      context.strokeStyle = 'rgba(255,218,128,.34)';
      context.lineWidth = Math.max(.8,width/720);
      context.stroke();
    }
  }

  function tick(time) {
    frame = 0;
    if (previousTime) angle += Math.min(time-previousTime,50) * .00042;
    previousTime = time;
    paint();
    if (running && inView && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function updateAnimation() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    toggle.textContent = running ? 'Пауза анимации' : 'Запустить анимацию';
    if (running && inView && !document.hidden) frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(() => {
    const { width, height } = stage.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
    paint();
  }).observe(stage);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateAnimation();
  }).observe(stage);
  toggle.addEventListener('click', () => {
    running = !running;
    updateAnimation();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) running = false;
    updateAnimation();
  });
  document.addEventListener('visibilitychange', updateAnimation);
  canvas.hidden = false;
  toggle.hidden = false;
  poster.classList.add('sr-only');
  updateAnimation();
}
