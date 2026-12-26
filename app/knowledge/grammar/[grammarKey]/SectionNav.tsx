"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./GrammarLesson.module.css";

/** Links to the sections. They stay under the site header, and the section being read is marked. */
export default function SectionNav({ label, sections }: { label: string; sections: { id: string; name: string }[] }) {
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(sections[0].id);
  const ids = sections.map(({ id }) => id).join(" ");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const lesson = nav.current?.parentElement;
      if (!nav.current || !lesson) return;
      const header = [...document.querySelectorAll<HTMLElement>("body > header")].find(element => element.offsetHeight > 0);
      const top = header?.offsetHeight ?? 0;
      const reading = top + nav.current.offsetHeight + 24;
      lesson.style.setProperty("--header", `${top}px`);
      lesson.style.setProperty("--reading", `${reading}px`);
      const targets = ids.split(" ");
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2 && window.scrollY > 0;
      setCurrent(atEnd ? targets[targets.length - 1]
        : targets.findLast(id => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= reading + 2) ?? targets[0]);
    };
    const schedule = () => { frame ||= requestAnimationFrame(update); };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ids]);

  return <nav ref={nav} className={styles.sections} aria-label={label}>
    {sections.map(({ id, name }) => <a key={id} href={`#${id}`} aria-current={id === current ? "true" : undefined}>{name}</a>)}
  </nav>;
}
