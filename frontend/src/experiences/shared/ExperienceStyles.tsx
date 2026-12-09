/** Keyframes used by the experience overlays (names are prefixed `xp-`). */
const CSS = `
@keyframes xp-fade-in{from{opacity:0}to{opacity:1}}
@keyframes xp-live{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.75)}}
@keyframes xp-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes xp-spin{to{transform:rotate(360deg)}}
@keyframes xp-rise{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
.xp-range{-webkit-appearance:none;appearance:none;height:4px;border-radius:999px;background:rgba(255,255,255,.2);outline:none;cursor:pointer;touch-action:pan-y}
.xp-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;border:2px solid var(--xp-accent,#38bdf8);box-shadow:0 1px 6px rgba(0,0,0,.5)}
.xp-range::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#fff;border:2px solid var(--xp-accent,#38bdf8)}
.xp-range:focus-visible{box-shadow:0 0 0 2px var(--xp-accent,#38bdf8)}
@media (prefers-reduced-motion:reduce){
  .xp-live-dot,.xp-spin,.xp-marquee{animation:none!important}
}
`;

export default function ExperienceStyles() {
  return <style>{CSS}</style>;
}
