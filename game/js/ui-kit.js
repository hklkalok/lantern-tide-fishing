// Shared drawing helpers: panels, big readable type, clickable buttons.

export const INK = '#f4ead2';
export const INK_DARK = '#26303c';
export const GOLD = '#f2b234';
export const PAPER = 'rgba(24,34,48,0.92)';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = PAPER) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(242,178,52,0.75)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function shadowText(ctx, str, x, y, size, color = INK, align = 'center', weight = 800) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  text(ctx, str, x, y, size, color, align, weight);
  ctx.restore();
}

// Registers a clickable button in `buttons` and paints it.
export function button(ctx, buttons, id, label, x, y, w, h, opts = {}) {
  const hover = opts.mouse && opts.mouse.x >= x && opts.mouse.x <= x + w && opts.mouse.y >= y && opts.mouse.y <= y + h;
  buttons.push({ id, x, y, w, h, disabled: !!opts.disabled });
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = opts.disabled ? 'rgba(90,100,112,0.85)' : hover ? '#f7c65c' : (opts.fill || GOLD);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,38,8,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 26, opts.disabled ? '#c9cfd6' : '#33240a', 'center', 800);
  ctx.restore();
  return hover;
}

export function coinBadge(ctx, x, y, amount, size = 30) {
  ctx.save();
  ctx.fillStyle = GOLD; ctx.strokeStyle = '#a86f10'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, size * 0.52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, '¢', x, y + 1, size * 0.85, '#7a4d08', 'center', 800);
  shadowText(ctx, String(amount), x + size * 0.78, y + 1, size, INK, 'left', 800);
  ctx.restore();
}

export function stars(ctx, x, y, count, size = 26, align = 'left') {
  ctx.save();
  ctx.font = `${size}px Georgia, serif`; ctx.textBaseline = 'middle';
  const w = ctx.measureText('★★★★★').width;
  let sx = align === 'center' ? x - w / 2 : x;
  ctx.textAlign = 'left';
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < count ? GOLD : 'rgba(255,255,255,0.28)';
    const glyph = '★';
    ctx.fillText(glyph, sx, y);
    sx += ctx.measureText(glyph).width;
  }
  ctx.restore();
}
