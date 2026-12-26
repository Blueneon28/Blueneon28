// Draws the cards that change every week: the contribution game, the year curve and the languages.
// Run: GITHUB_TOKEN=... node draw.mjs
import { writeFileSync } from "node:fs";

const login = "Blueneon28";
const TOOLS = [
  ["Web", "TypeScript, React,", "Next.js, Tailwind CSS,", "TanStack Query"],
  ["Backend", "Go, Node.js, Fastify,", "Prisma, PostgreSQL"],
  ["Mobile and web3", "React Native, Flutter,", "Wagmi"],
  ["Motion and tests", "GSAP, Motion, three.js,", "Playwright"],
];
const INK = "#f3efe6", DIM = "#aeb0ab", AMBER = "#f2a65a", CARD = "#101315", LINE = "#2b3032";
const LEVELS = { NONE: "#1b2022", FIRST_QUARTILE: "#7d5022", SECOND_QUARTILE: "#b07235", THIRD_QUARTILE: "#d58a47", FOURTH_QUARTILE: "#ffcf9a" };

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
  body: JSON.stringify({ query: `{user(login:"${login}"){
    contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount contributionLevel date weekday}}}}}}` }),
});
const { data, errors } = await res.json();
if (!data?.user) throw new Error(`GitHub gave no contributions: ${JSON.stringify(errors)}`);
const { totalContributions, weeks } = data.user.contributionsCollection.contributionCalendar;
const days = weeks.flatMap((w) => w.contributionDays);
const n = (v) => v.toLocaleString("en-US");
const day = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
async function font(family, name) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(ASCII)}`, { headers: { "user-agent": "Mozilla/5.0 Chrome/140" } })).text();
  const file = await fetch(css.match(/url\((.+?)\)/)[1]);
  return `@font-face{font-family:${name};src:url(data:font/woff2;base64,${Buffer.from(await file.arrayBuffer()).toString("base64")})}`;
}
const FONTS = (await Promise.all([font("Archivo:wdth,wght@125,500", "A"), font("Hanken+Grotesk:wght@500", "H")])).join("");

const text = (x, y, size, s, { fill = INK, face = "H", end } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}"${end ? ' text-anchor="end"' : ""} style="font:${size}px ${face},sans-serif${face === "A" ? ";letter-spacing:-.03em" : ""}">${s}</text>`;
// A card sits 6px inside its picture, so stacked pictures keep an even gap.
const card = (w, h, label, css, body, fonts = FONTS) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><style>${fonts}${css}</style><rect x="6.5" y="6.5" width="${w - 13}" height="${h - 13}" rx="16" fill="${CARD}" stroke="${LINE}"/>${body}</svg>\n`;

// The same game every time for the same year.
let seed;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const RUN = [
  ["o............o.o..", "oo...........ooo..", ".o..........ooooo.", ".o..dododoo.ookoo.", ".ooododododooooowp", "..oododododooooww.", "..ooooooooooowww..", "..oooooooooooww..."],
  ["..oo.oo...oo.oo...", ".oo...oo.oo...oo.."],
  ["...ooo.....ooo....", "...oo......oo....."],
];
const PIXEL = { o: "#f08a3c", d: "#b4561c", w: "#fbe6cf", k: "#101315", p: "#f7a9a0" };
const sprite = (rows, y0) => rows.flatMap((r, y) => [...r].map((c, x) => (c === "." ? "" : `<path fill="${PIXEL[c]}" d="M${x - 14} ${y + y0}h1.04v1.04h-1.04z"/>`))).join("");

function game(W, shown) {
  seed = 11;
  const cols = weeks.slice(-shown), step = (W - 68) / cols.length, size = step * 0.8, top = 36;
  const floor = top + 7 * step + 92, head = floor - 24, H = floor + 28;
  const X = (c) => 34 + c * step, Y = (r) => top + r * step;
  const left = cols.map((w) => w.contributionDays.filter((d) => d.contributionCount).map((d) => d.weekday).sort((a, b) => a - b));
  const hits = [], balls = [], path = [];
  let c = Math.floor(cols.length / 2), t = 1, way = 1;
  while (left.some((l) => l.length)) {
    const near = left.map((l, i) => i).filter((i) => left[i].length).sort((a, b) => Math.abs(a - c) - Math.abs(b - c)).slice(0, 7);
    const ahead = near.filter((i) => (i - c) * way > 0);
    if (!ahead.length || random() < 0.12) way = -way;
    const pick = ahead.length ? ahead : near, next = pick[Math.floor(random() * pick.length)];
    t += Math.max(0.24, Math.abs(next - c) * 0.05);
    c = next;
    path.push([t, X(c) + size / 2]);
    let y = 0;
    for (const r of left[c].splice(-3).reverse()) {
      y = Y(r) + size;
      hits.push([c, r, t + (head - y) / 300]);
    }
    balls.push([X(c) + size / 2, y - size / 2, t, t + (head - y) / 300]);
  }
  const back = t + 1.2, D = back + shown * 0.035 + 3;
  path.push([back, path.at(-1)[1]], [D - 1, path[0][1]]);
  const p = (s) => `${((s / D) * 100).toFixed(2)}%`;
  const byCell = new Map(hits.map(([c, r, at]) => [`${c},${r}`, at]));
  let css = `.c,.b,.k,.x,.f{animation-duration:${D.toFixed(2)}s;animation-iteration-count:infinite;animation-timing-function:linear}.b,.x{opacity:0}.x{animation-name:x;transform-box:fill-box;transform-origin:center}.l{animation:l .3s steps(1) infinite}.m{animation-delay:-.15s}@keyframes l{50%{opacity:0}}@keyframes x{0%{opacity:1;transform:scale(.45)}${p(0.6)}{opacity:0;transform:scale(1.9) rotate(25deg)}100%{opacity:0}}`;
  let cells = "", bursts = "", shots = "";
  cols.forEach((w, c) => w.contributionDays.forEach((d) => {
    const at = byCell.get(`${c},${d.weekday}`), x = X(c).toFixed(1), y = Y(d.weekday).toFixed(1), s = size.toFixed(1);
    const box = (fill, more = "") => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="2.4" fill="${fill}"${more}/>`;
    cells += box(LEVELS.NONE);
    if (at === undefined) return;
    const id = `c${c}-${d.weekday}`, again = back + c * 0.035;
    css += `@keyframes ${id}{0%,${p(at)}{opacity:1}${p(at + 0.04)},${p(again)}{opacity:0}${p(again + 0.35)}{opacity:1}}`;
    const fill = LEVELS[d.contributionLevel];
    cells += box(fill, ` class="c" style="animation-name:${id}"`);
    const q = size * 0.3, a = X(c) - size * 0.35, b = Y(d.weekday) - size * 0.35, g = size * 1.4;
    bursts += `<path class="x" style="animation-delay:${at.toFixed(2)}s" fill="${LEVELS.FOURTH_QUARTILE}" d="${[[0, 0.1], [0.75, 0], [0.4, 0.38], [0.08, 0.78], [0.8, 0.7]].map(([u, v]) => `M${(a + u * g).toFixed(1)} ${(b + v * g).toFixed(1)}h${q.toFixed(1)}v${q.toFixed(1)}h-${q.toFixed(1)}z`).join("")}"/>`;
  }));
  balls.forEach(([x, y, from, to], i) => {
    css += `@keyframes b${i}{0%,${p(from)}{opacity:0;transform:none}${p(from + 0.02)}{opacity:1}${p(to)}{opacity:1;transform:translateY(${(y - head).toFixed(1)}px)}${p(to + 0.02)},100%{opacity:0;transform:translateY(${(y - head).toFixed(1)}px)}}`;
    shots += `<circle class="b" style="animation-name:b${i}" cx="${x.toFixed(1)}" cy="${head.toFixed(1)}" r="3.6" fill="${INK}"/>`;
  });
  const all = [[0, path[0][1]], ...path, [D, path[0][1]]];
  css += `@keyframes k{${all.map(([t, x]) => `${p(t)}{transform:translateX(${x.toFixed(1)}px)}`).join("")}}`;
  let face = 1;
  const turns = ["0%{transform:none}"];
  all.slice(1).forEach(([, x], i) => { const f = Math.sign(x - all[i][1]) || face; if (f !== face) turns.push(`${p(all[i][0])}{transform:scaleX(${f})}`); face = f; });
  css += `@keyframes f{${turns.join("")}}.k{animation-name:k;transform:translateX(${all[0][1].toFixed(1)}px)}.f{animation-name:f;animation-timing-function:steps(1)}@media(prefers-reduced-motion:reduce){*{animation:none!important}.m{opacity:0}}`;
  const cat = `<g class="k"><g class="f"><g transform="translate(0 ${floor - 24}) scale(2.4)">${sprite(RUN[0], 0)}<g class="l">${sprite(RUN[1], 8)}</g><g class="l m">${sprite(RUN[2], 8)}</g></g></g></g>`;
  console.log("game", W, "seconds", D.toFixed(1), "balls", balls.length, "blocks", hits.length);
  return card(W, Math.round(H), "My GitHub contributions. A pixel cat runs below them and knocks the blocks out with yarn balls.", css, `${cells}${bursts}${shots}<path d="M34 ${floor + 0.5}H${W - 34}" stroke="${LINE}"/>${cat}`, "");
}

function year(W) {
  const wide = W > 600, pad = wide ? 40 : 28, sums = weeks.map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0));
  const best = Math.max(...sums, 1), at = sums.indexOf(best), top = days.reduce((a, d) => (d.contributionCount > a.contributionCount ? d : a));
  let streak = 0, run = 0;
  for (const d of days) streak = Math.max(streak, (run = d.contributionCount ? run + 1 : 0));
  const facts = [[`${days.filter((d) => d.contributionCount).length}`, "active days"], [`${streak}`, "longest streak"], [n(top.contributionCount), `on ${day(top.date)}`]];
  const y0 = wide ? 142 : 206, base = y0 + 118, H = base + 48;
  const x = (i) => pad + (i / (sums.length - 1)) * (W - 2 * pad), y = (v) => base - (v / best) * (base - y0);
  // Horizontal handles keep the curve through every real week without overshooting it.
  const half = (x(1) - x(0)) / 2;
  const curve = sums.map((v, i) => (i ? `S${(x(i) - half).toFixed(1)} ${y(v).toFixed(1)} ${x(i).toFixed(1)} ${y(v).toFixed(1)}` : `M${x(0).toFixed(1)} ${y(v).toFixed(1)}`)).join("");
  const unit = [10, 20, 50, 100, 200, 500, 1000, 2000].find((u) => best / u <= 4) ?? 5000;
  let body = text(pad, wide ? 78 : 72, wide ? 46 : 42, n(totalContributions), { face: "A" });
  body += wide ? text(pad, 102, 16, "contributions in the last year", { fill: DIM }) : text(pad, 96, 16, "contributions in the last year", { fill: DIM });
  facts.forEach(([v, l], i) => {
    const fx = wide ? W - pad - (2 - i) * 116 : pad + i * ((W - 2 * pad) / 3), o = wide ? { end: true } : {};
    body += text(fx, wide ? 78 : 146, 26, v, { ...o, face: "A" }) + text(fx, wide ? 102 : 168, 15, l, { ...o, fill: DIM });
  });
  for (let v = unit; v < best; v += unit) body += `<path d="M${pad} ${y(v).toFixed(1)}H${W - pad}" stroke="${LINE}" stroke-dasharray="2 5"/>${text(pad, (y(v) - 6).toFixed(1), 13, `${n(v)} a week`, { fill: DIM })}`;
  body += `<path d="${curve}V${base}H${pad}z" fill="url(#a)"/><path d="M${pad} ${base + 0.5}H${W - pad}" stroke="${LINE}"/><path class="line" d="${curve}" fill="none" stroke="${AMBER}" stroke-width="2.2" stroke-linejoin="round"/><path class="glint" pathLength="100" d="${curve}" fill="none" stroke="#fff3e0" stroke-width="3" stroke-linecap="round"/>`;
  sums.forEach((v, i) => { body += `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${i === at ? 5 : wide ? 2 : 1.4}" fill="${i === at ? INK : AMBER}"/>`; });
  const right = x(at) > W / 2;
  body += text((x(at) + (right ? -12 : 12)).toFixed(1), y0 + 5, 14, `${n(best)} in the week of ${day(weeks[at].contributionDays[0].date)}`, { end: right });
  let month = "", last = -99;
  weeks.forEach((w, i) => {
    const m = new Date(w.contributionDays[0].date).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
    if (m !== month && x(i) - last > (wide ? 40 : 52) && x(i) < W - pad - 20) { body += text(x(i).toFixed(1), base + 22, 13, m, { fill: DIM }); last = x(i); }
    month = m;
  });
  const css = `.glint{stroke-dasharray:5 105;stroke-dashoffset:5;animation:g 7s ease-in-out infinite}@keyframes g{0%{stroke-dashoffset:5}70%,100%{stroke-dashoffset:-101}}@media(prefers-reduced-motion:reduce){.glint{display:none}}`;
  return card(W, H, `${n(totalContributions)} contributions in the last year, week by week. ${facts.map((f) => f.join(" ")).join(", ")}.`, css, `<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${AMBER}" stop-opacity=".32"/><stop offset="1" stop-color="${AMBER}" stop-opacity="0"/></linearGradient></defs>${body}`);
}

// Lines added in my own commits of 2026, counted on my laptop on 2026-12-26. Most of that work is private,
// so the weekly run cannot count it. Merges, lock files and generated code are left out.
const lines = { TypeScript: 521675, Go: 32813, CSS: 15895, JavaScript: 3471, SQL: 2935, Python: 1502, HTML: 797, MDX: 460, Shell: 301, Swift: 129, Prisma: 35, Kotlin: 20 };
const total = Object.values(lines).reduce((a, b) => a + b, 0);
const langs = Object.entries(lines).sort((a, b) => b[1] - a[1]).map(([name, b]) => [name, (b / total) * 100]);

function code(W) {
  const wide = W > 600, pad = wide ? 40 : 28, room = W - 2 * pad, tint = [AMBER, "#ffcf9a", INK, "#c9855a", "#8d6a4f", "#5f5a55"];
  const pct = (v) => `${v < 10 ? v.toFixed(1) : Math.round(v)}%`;
  let body = text(pad, 54, 16, "Languages in my 2026 commits, by lines added", { fill: DIM }), x = pad;
  const rest = [];
  langs.forEach(([name, v], i) => {
    const w = (v / 100) * room;
    body += `<rect x="${x.toFixed(1)}" y="72" width="${Math.max(w - 3, 1).toFixed(1)}" height="22" rx="${Math.min(4, w / 3).toFixed(1)}" fill="${tint[Math.min(i, tint.length - 1)]}"/>`;
    if (w > name.length * 9.5) body += text(x.toFixed(1), 120, 17, name) + text(x.toFixed(1), 140, 15, pct(v), { fill: DIM });
    else if (v >= 0.5) rest.push(`${name} ${pct(v)}`);
    x += w;
  });
  const more = `and ${rest.join(", ")}`;
  if (rest.length) body += wide ? text(W - pad, 54, 15, more, { fill: DIM, end: true }) : text(pad, 168, 14, more, { fill: DIM });
  const y = wide ? 166 : 190;
  body += `<path d="M${pad} ${y}.5H${W - pad}" stroke="${LINE}"/>`;
  TOOLS.forEach(([name, ...lines], i) => {
    const cols = wide ? 4 : 2, tx = pad + (i % cols) * (room / cols), ty = y + 36 + Math.floor(i / cols) * 112;
    body += text(tx, ty, 17, name) + lines.map((l, j) => text(tx, ty + 24 + j * 21, 15, l, { fill: DIM })).join("");
  });
  return card(W, y + (wide ? 142 : 230), `${langs.map(([l, v]) => `${l} ${pct(v)}`).join(", ")}. ${TOOLS.map((t) => t.join(" ")).join(". ")}.`, "", body);
}

// Browsers do not tell a picture that the reader wants less motion, so the README picks a still copy instead.
const save = (name, svg) => {
  writeFileSync(`img/${name}.svg`, svg);
  writeFileSync(`img/${name}-still.svg`, svg.replace("@media(prefers-reduced-motion:reduce)", "@media all"));
};
for (const [name, W, shown] of [["", 816, 53], ["-phone", 408, 26]]) {
  save(`game${name}`, game(W, Math.min(shown, weeks.length)));
  save(`year${name}`, year(W));
  writeFileSync(`img/code${name}.svg`, code(W));
}
console.log(n(totalContributions), langs.map(([l, v]) => `${l} ${v.toFixed(1)}`).join(", "));
