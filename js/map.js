import { risk, streets } from './data.js';

export function drawMap(canvas, horizonIndex, selected, showRoute) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scale = canvas.width / 456;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = '#e8f0f8';
  ctx.fillRect(0, 0, 456, 391);

  ctx.fillStyle = '#cfe1f2';
  for (const x of [39, 101, 243, 365]) {
    for (const y of [108, 159, 252]) ctx.fillRect(x, y, 30, 20);
  }
  ctx.fillStyle = '#9cc7f0';
  ctx.beginPath();
  ctx.moveTo(0, 272);
  ctx.bezierCurveTo(93, 239, 149, 332, 258, 289);
  ctx.bezierCurveTo(340, 252, 394, 252, 456, 278);
  ctx.lineTo(456, 322);
  ctx.bezierCurveTo(350, 280, 302, 341, 210, 336);
  ctx.bezierCurveTo(126, 334, 65, 288, 0, 312);
  ctx.fill();

  function line(points, color, width) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  line([31, 87, 425, 87], '#8ca7b9', 4);
  line([31, 332, 425, 332], '#8ca7b9', 4);
  line([409, 51, 409, 349], '#8ca7b9', 4);
  for (const street of streets) {
    const color = risk[street.levels[horizonIndex]].color;
    if (street.id === selected.id) line(street.points, '#fff', 13);
    line(street.points, color, street.id === selected.id ? 8 : 5);
  }
  if (showRoute) {
    ctx.setLineDash([7, 9]);
    line([304, 234, 292, 215, 164, 215, 164, 123], '#075acb', 5);
    ctx.setLineDash([]);
  }

  ctx.fillStyle = '#0c5ed4';
  ctx.beginPath();
  ctx.roundRect(144, 95, 40, 36, 9);
  ctx.fill();
  ctx.font = 'bold 25px system-ui';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'white';
  ctx.fillText('⌂', 164, 121);

  const [x, y] = selected.marker;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, 2 * Math.PI);
  ctx.fillStyle = '#0d2745';
  ctx.fill();
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 14px system-ui';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0d2745';
  ctx.fillText('Córrego do Sapé', 23, 299);
  ctx.fillText('Escola Paulo Freire', 126, 69);
}
