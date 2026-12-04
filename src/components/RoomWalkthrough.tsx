"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Satu layar "ditahan" (pinned) sementara foto berganti mengikuti scroll:
 * teras -> kamar -> kamar mandi. Mau tambah langkah? Cukup tambah satu
 * objek di STEPS, animasinya menyesuaikan sendiri.
 */
const STEPS = [
  {
    label: "Teras",
    title: "Teras dan token listrik",
    text: "Setiap kamar punya token listrik sendiri di depan pintu, jadi pemakaian listrik transparan dan kamu yang mengatur.",
    image: "/images/rooms/kamar-depan.jpg",
    alt: "Teras depan kamar Ibba Kos dengan token listrik",
  },
  {
    label: "Kamar",
    title: "Kasur dan lemari sudah ada",
    text: "Kamar sudah dilengkapi kasur dan lemari bercermin. Jendela kaca jungkit menjaga udara tetap mengalir.",
    image: "/images/rooms/kamar-utama.jpg",
    alt: "Interior kamar Ibba Kos",
  },
  {
    label: "Kamar mandi",
    title: "Kamar mandi di dalam kamar",
    text: "Tidak perlu antre. Kamar mandinya ada di dalam kamar, jadi bisa dipakai kapan saja.",
    image: "/images/rooms/kamar-mandi.jpg",
    alt: "Kamar mandi dalam Ibba Kos",
  },
];

const LAST = STEPS.length - 1;
const DWELL = 0.6; // jeda foto diam
const TRANS = 0.8; // durasi pergantian foto
const TOTAL = LAST * (DWELL + TRANS) + DWELL;
const startOf = (i: number) => DWELL + (i - 1) * (DWELL + TRANS);

export default function RoomWalkthrough() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      ScrollTrigger.config({ ignoreMobileResize: true });

      const frames = gsap.utils.toArray<HTMLElement>("[data-frame]", root);
      const imgs = gsap.utils.toArray<HTMLElement>("[data-frame-img]", root);
      const texts = gsap.utils.toArray<HTMLElement>("[data-text]", root);
      const marks = gsap.utils.toArray<HTMLElement>("[data-mark]", root);
      const fill = root.querySelector<HTMLElement>("[data-fill]");

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: () => `+=${Math.round(window.innerHeight * TOTAL * 0.55)}`,
          pin: true,
          scrub: 0.5,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const t = self.progress * TOTAL;
            let active = 0;
            for (let i = 1; i <= LAST; i++) {
              if (t >= startOf(i) + TRANS / 2) active = i;
            }
            marks.forEach((m) => {
              m.dataset.active = String(Number(m.dataset.mark) <= active);
            });
          },
        },
      });

      for (let i = 1; i <= LAST; i++) {
        const s = startOf(i);
        tl.fromTo(
          frames[i],
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: TRANS, ease: "power2.inOut" },
          s
        )
          .fromTo(
            imgs[i],
            { scale: 1.3, yPercent: 8 },
            { scale: 1, yPercent: 0, duration: TRANS, ease: "power2.out" },
            s
          )
          .to(imgs[i - 1], { scale: 1.15, yPercent: -6, duration: TRANS }, s)
          .to(
            texts[i - 1],
            { autoAlpha: 0, yPercent: -12, duration: TRANS * 0.4, ease: "power1.in" },
            s
          )
          .fromTo(
            texts[i],
            { autoAlpha: 0, yPercent: 12 },
            { autoAlpha: 1, yPercent: 0, duration: TRANS * 0.5, ease: "power1.out" },
            s + TRANS * 0.5
          );
        if (fill) tl.to(fill, { scaleX: i / LAST, duration: TRANS }, s);
      }

      // pastikan timeline punya jeda diam di akhir sebelum pin dilepas
      tl.set({}, {}, TOTAL);

      // Sinkronkan ulang posisi pin dengan Lenis setelah layout terpasang
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }, root);

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={rootRef}
      aria-label="Menyusuri kamar Ibba Kos"
      className="walk relative bg-[#FAFAFA]"
    >
      <div className="walk-stage mx-auto grid h-[100svh] max-w-6xl grid-cols-1 grid-rows-[minmax(0,1fr)_auto_auto] gap-x-10 gap-y-4 px-4 pb-6 pt-[84px] sm:px-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto] lg:gap-y-6 lg:pb-10 lg:pt-[104px]">
        <div className="walk-heading hidden lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:block">
          <h2 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-[#111315]">
            Dari teras sampai kamar mandi dalam.
          </h2>
          <p className="mt-3 text-sm text-[#525866]">
            Gulir pelan-pelan, kamu berjalan masuk ke kamarnya.
          </p>
        </div>

        {/* Kolom foto: satu wadah bertumpuk agar tidak pernah bergeser antar-baris grid */}
        <div className="walk-frames relative col-start-1 row-start-1 min-h-0 overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F2F3F5] lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-3">
          {STEPS.map((step, i) => (
            <div
              key={step.label}
              data-frame
              className="walk-frame absolute inset-0 h-full w-full overflow-hidden"
              style={{ zIndex: i + 1 }}
            >
              <img
                data-frame-img
                src={step.image}
                alt={step.alt}
                decoding="async"
                className="h-full w-full object-cover will-change-transform"
              />
            </div>
          ))}
        </div>

        {/* Kolom teks langkah: satu sel grid yang sama untuk semua langkah */}
        <div className="walk-texts relative col-start-1 row-start-3 min-h-[148px] self-start lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:min-h-[190px] lg:self-center">
          {STEPS.map((step, i) => (
            <div
              key={step.label}
              data-text
              className={`walk-text ${
                i === 0 ? "relative" : "absolute inset-x-0 top-0"
              }`}
            >
              <h3 className="text-2xl font-extrabold tracking-tight text-[#111315] lg:text-3xl">
                {step.title}
              </h3>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-[#525866]">
                {step.text}
              </p>
              {i === LAST && (
                <a
                  href="#katalog"
                  className="btn-tactile mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#C85A32] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B24B26]"
                >
                  Lihat daftar kamar
                </a>
              )}
            </div>
          ))}
        </div>

        <div
          aria-hidden="true"
          className="walk-rail col-start-1 row-start-2 lg:col-span-5 lg:col-start-1 lg:row-start-3"
        >
          <div className="grid grid-cols-3 text-xs font-semibold text-[#525866]">
            {STEPS.map((step, i) => (
              <span
                key={step.label}
                data-mark={i}
                data-active={i === 0}
                className={`transition-colors duration-200 data-[active=true]:text-[#111315] ${
                  i === 0 ? "text-left" : i === LAST ? "text-right" : "text-center"
                }`}
              >
                {step.label}
              </span>
            ))}
          </div>
          <div className="relative mx-[4px] mt-2.5 h-px bg-black/[0.14]">
            <div
              data-fill
              className="absolute -top-px left-0 h-[2px] w-full bg-[#C85A32]"
              style={{ transform: "scaleX(0)", transformOrigin: "left" }}
            />
            {STEPS.map((step, i) => (
              <span
                key={step.label}
                data-mark={i}
                data-active={i === 0}
                className="absolute -top-[3px] h-[7px] w-[7px] -translate-x-1/2 rounded-full bg-[#D4D6DC] transition-colors duration-200 data-[active=true]:bg-[#C85A32]"
                style={{ left: `${(i / LAST) * 100}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
