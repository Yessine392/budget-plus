"use client";
/**
 * Motion est chargé en deux temps : le cœur tout de suite, les fonctions d'animation avancées
 * (mises en page partagées, glisser) juste après. L'appli s'affiche ainsi plus vite.
 */
import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const fonctions = () => import("motion/react").then((x) => x.domMax);

export function Animations({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={fonctions} strict>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}
