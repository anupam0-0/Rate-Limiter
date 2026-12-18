"use client";

import * as React from "react";
import { motion } from "motion/react";

import { RenderingVisualizer } from "@/components/rendering-visualizer";

export default function RenderingMethodsPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="space-y-1.5">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
          Frontend Rendering Methods
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Compare how CSR, SSR, SSG, ISR, Streaming, RSC, PPR, Islands, and
          Resumability build HTML, ship JavaScript, and become interactive.
        </p>
      </div>

      <RenderingVisualizer />
    </motion.div>
  );
}
