"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Compass } from "lucide-react";

import { USE_CASES_BY_PATH } from "@/lib/use-cases";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function UseCasesBlock() {
  const pathname = usePathname();
  const cases = USE_CASES_BY_PATH[pathname];

  if (!cases || cases.length === 0) return null;

  return (
    <section className="mt-8 pt-6 border-t">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Compass className="size-4 text-emerald-500" />
            System Design Use Cases
          </CardTitle>
          <CardDescription>
            Where, when, and how this pattern is used in production systems
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {cases.map((uc, idx) => (
            <div
              key={uc.title}
              className="rounded-xl border bg-muted/20 p-4 space-y-2.5 text-sm"
            >
              <div className="font-semibold text-foreground flex items-center gap-2.5">
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">
                  0{idx + 1}
                </span>
                <span>{uc.title}</span>
              </div>

              <div className="space-y-1.5 text-xs md:text-sm text-muted-foreground pl-1">
                <p>
                  <strong className="text-foreground">Where:</strong> {uc.where}
                </p>
                <p>
                  <strong className="text-foreground">When:</strong> {uc.when}
                </p>
                <p>
                  <strong className="text-foreground">How:</strong> {uc.how}
                </p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}
