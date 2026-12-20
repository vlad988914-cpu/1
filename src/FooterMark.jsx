import React, { useId } from "react";
import "./footer-mark.css";

// Custom Cyrillic lettering on a 1200 × 96 grid. The same contours mask the moving light.
const contours = [
  "M7 22H93 M50 22V76",                                       // Т
  "M187 22H111V76H187 M111 49H181",                          // Е
  "M207 22L285 76 M207 76L285 22",                          // Х
  "M305 76V22H311L351 60L391 22H397V76",                    // М
  "M419 76V34Q419 22 431 22H485Q497 22 497 34V76 M419 50H497", // А
  "M519 22V76H524L593 22H598V76 M542 6Q558 14 575 6",       // Й
  "M619 89V76H709V89 M626 76Q636 67 636 46V22H699V76",       // Д
  "M730 76V34Q730 22 742 22H796Q808 22 808 34V76 M730 50H808", // А
  "M830 22V76 M830 49H908 M908 22V76",                       // Н
  "M930 22V37Q930 49 942 49H1006 M1006 22V76",              // Ч
  "M1028 22V76H1033L1100 22H1105V76",                        // И
  "M1127 22V76 M1127 49H1149L1191 22 M1149 49L1191 76",      // К
].join(" ");

function returnToTop() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelector(".tm-wordmark")?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, left: 0, behavior: reduced ? "instant" : "smooth" });
}

export default function FooterMark({ lang }) {
  const id = useId().replace(/:/g, "");
  const label = lang === "ru" ? "Наверх" : lang === "en" ? "Back to top" : "Нагору";
  return (
    <button type="button" className="tm-return" onClick={returnToTop}
      aria-label={`ТехМайданчик — ${label}`} title={label}>
      <svg viewBox="0 0 1200 96" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <path id={id + "-letters"} d={contours} fill="none" strokeWidth="10" strokeLinecap="square" />
          <mask id={id + "-mask"} maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="96">
            <use href={"#" + id + "-letters"} stroke="white" />
          </mask>
          <linearGradient id={id + "-gold"}>
            <stop stopColor="#ffbe00" stopOpacity="0" />
            <stop offset=".62" stopColor="#ffce00" />
            <stop offset=".95" stopColor="#ffeb47" />
            <stop offset="1" stopColor="#ffd000" />
          </linearGradient>
        </defs>
        <use href={"#" + id + "-letters"} className="tm-lettering" />
        <g mask={`url(#${id}-mask)`} fill={`url(#${id}-gold)`}>
          <g className="tm-streaks">
            <rect x="-275" y="0" width="275" height="32" />
            <rect x="-410" y="32" width="330" height="26" />
            <rect x="-330" y="58" width="294" height="38" />
          </g>
        </g>
      </svg>
    </button>
  );
}
