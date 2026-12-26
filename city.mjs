// Draws a year of GitHub contributions as a city at night: one building per week, taller for more
// contributions, more lit windows for more active days. Run: GITHUB_TOKEN=... node city.mjs
import { writeFileSync } from "node:fs";

const login = "Blueneon28";
const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
  body: JSON.stringify({ query: `{user(login:"${login}"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount date}}}}}}` }),
});
const { data, errors } = await res.json();
if (!data?.user) throw new Error(`GitHub gave no contributions: ${JSON.stringify(errors)}`);
const { totalContributions, weeks } = data.user.contributionsCollection.contributionCalendar;
const sums = weeks.map((w) => w.contributionDays.reduce((n, d) => n + d.contributionCount, 0));
const active = weeks.map((w) => w.contributionDays.filter((d) => d.contributionCount).length / w.contributionDays.length);
const best = Math.max(...sums, 1);

const title = totalContributions.toLocaleString("en-US");
const line = "contributions in the last year";
const note = "One building is one week.";

async function font(family, name, text) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`, { headers: { "user-agent": "Mozilla/5.0 Chrome/140" } })).text();
  const file = await fetch(css.match(/url\((.+?)\)/)[1]);
  return `@font-face{font-family:${name};src:url(data:font/woff2;base64,${Buffer.from(await file.arrayBuffer()).toString("base64")})}`;
}
const fonts = (await Promise.all([font("Archivo:wdth,wght@125,600", "A", title), font("Hanken+Grotesk:wght@500", "H", line + note)])).join("");

// The same picture every time for the same year.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function city(W, H, big, small) {
  seed = 7;
  const ground = H - 26, step = (W - 32) / weeks.length, depth = step * 0.28, front = step - depth - (W > 600 ? 1.5 : 0.8);
  const tall = ground - big * 2.6;
  let far = "", near = "", lights = "";
  for (let x = -10; x < W; ) {
    const w = 22 + random() * 40, h = 40 + random() * (tall * 0.55);
    far += `<rect x="${x.toFixed(1)}" y="${(ground - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
    x += w - random() * 6;
  }
  sums.forEach((sum, i) => {
    const h = 5 + (tall - 5) * Math.sqrt(sum / best), x = 16 + i * step, y = ground - h;
    const p = (...n) => n.map((v) => v.toFixed(1)).join(" ");
    near += `<g class="b" style="animation-delay:${i * 14}ms"><path fill="url(#f)" d="M${p(x, y)}h${p(front)}V${ground}H${p(x)}z"/><path fill="#0b1518" d="M${p(x + front, y)}l${p(depth, -depth * 0.6)}V${ground}h${p(-depth)}z"/><path fill="#5b4a3c" d="M${p(x, y)}l${p(depth, -depth * 0.6)}h${p(front)}l${p(-depth, depth * 0.6)}z"/>`;
    const cols = W > 600 ? 3 : 2, cw = front / (cols * 2 + 1), row = W > 600 ? 7 : 6.5;
    for (let wy = y + 5; wy < ground - 6; wy += row)
      for (let c = 0; c < cols; c++) {
        const lit = random() < active[i] * 0.62, r = random();
        near += `<rect${lit && r < 0.05 ? ` class="t" style="animation-delay:-${(r * 200).toFixed(1)}s"` : ""} x="${p(x + cw * (c * 2 + 1))}" y="${p(wy)}" width="${p(cw)}" height="3" fill="${lit ? (r < 0.75 ? "#f2a65a" : "#ffe0ae") : "#22313a"}"/>`;
      }
    near += "</g>";
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title} ${line}"><style>${fonts}
.b{transform-box:fill-box;transform-origin:bottom;animation:up .9s cubic-bezier(.2,.8,.2,1) backwards}.t{animation:off 9s steps(1) infinite}
@keyframes up{from{transform:scaleY(.5)}}@keyframes off{0%,70%{opacity:1}71%,100%{opacity:.12}}
@media(prefers-reduced-motion:reduce){.b,.t{animation:none}}</style>
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#0b1a24"/><stop offset=".62" stop-color="#2a2630"/><stop offset="1" stop-color="#8a4b2a"/></linearGradient><linearGradient id="f" x2="0" y2="1"><stop stop-color="#33434b"/><stop offset="1" stop-color="#1a2227"/></linearGradient><clipPath id="c"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="url(#s)"/><g fill="#3c3138" opacity=".75">${far}</g>${near}<rect y="${ground}" width="${W}" height="26" fill="#101315"/></g>
<text x="28" y="${big * 1.45}" fill="#f3efe6" style="font:${big}px A,sans-serif">${title}</text><text x="29" y="${big * 1.45 + small * 1.7}" fill="#f3efe6" style="font:${small}px H,sans-serif">${line}</text><text x="${W - 28}" y="${H - 8}" text-anchor="end" fill="#aeb0ab" style="font:${small * 0.8}px H,sans-serif">${note}</text></svg>\n`;
}
writeFileSync("img/city.svg", city(816, 320, 44, 16));
writeFileSync("img/city-phone.svg", city(408, 320, 36, 16));
console.log(title, "best week", best);
