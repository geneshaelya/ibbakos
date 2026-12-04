"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll halus (Lenis) + parallax foto di hero.
 * Tidak merender apa pun, cukup dipasang sekali di beranda.
 * Otomatis dilewati kalau perangkat meminta "reduce motion".
 *
 * Foto yang mau diberi parallax cukup diberi atribut data-parallax="7"
 * (angka = seberapa jauh foto bergeser di dalam bingkainya, dalam persen).
 */
export default function ScrollEffects() {
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ lerp: 0.1, anchors: true });
      lenis.on("scroll", ScrollTrigger.update);

      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((img) => {
        const range = Number(img.dataset.parallax) || 6;
        gsap.set(img, { scale: 1.15 });
        gsap.fromTo(
          img,
          { yPercent: -range },
          {
            yPercent: range,
            ease: "none",
            scrollTrigger: {
              trigger: img.parentElement,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);

      return () => {
        window.removeEventListener("load", refresh);
        gsap.ticker.remove(tick);
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
      };
    });

    return () => mm.revert();
  }, []);

  return null;
}
