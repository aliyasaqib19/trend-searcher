import * as React from "react";

import { cn } from "@/lib/utils";
import { SceneBackdrop } from "@/components/trend-searcher/trend-terrain";
import styles from "./glow-header.module.css";

export type GlowObject = "orb" | "eclipse" | "dome" | "globe";

/**
 * Opens a Trend Searcher page the way the landing hero does: a glowing object
 * (sphere, eclipse, dome or the dotted 3D globe) behind a centred heading.
 */
export function GlowHeader({
  object,
  eyebrow,
  title,
  intro,
  children,
  className,
}: {
  object: GlowObject;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("ts-night bg-background text-foreground", styles.stage, "px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28 sm:pb-20", className)}>
      <div aria-hidden className={styles.floor} />
      {object === "globe" ? (
        <SceneBackdrop variant="globe" className="h-full opacity-80" />
      ) : (
        <div aria-hidden className={cn(styles.object, styles[object])} />
      )}
      <div className="relative mx-auto flex max-w-3xl flex-col items-center">
        {eyebrow && <p className="text-xs tracking-[0.3em] text-brand-secondary uppercase">{eyebrow}</p>}
        <h1 className={cn("mt-4 text-5xl leading-[1.05] sm:text-7xl", styles.title)}>{title}</h1>
        {intro && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">{intro}</div>}
        {children && <div className="mt-8 flex w-full flex-col items-center gap-3">{children}</div>}
      </div>
    </header>
  );
}
