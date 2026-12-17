"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Compass } from "lucide-react";

import { USE_CASES_BY_PATH } from "@/lib/use-cases";
import { UseCaseSvg } from "@/components/use-case-svg";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function UseCasesBlock() {
  const pathname = usePathname();
  const cases = USE_CASES_BY_PATH[pathname];

  if (!cases || cases.length === 0) return null;

  return (
    <section className="mt-8 pt-6 border-t">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-base flex items-center gap-2">
              <Compass className="size-4 text-emerald-500" />
              System Design Use Cases
            </CardTitle>
            <Badge variant="outline" className="font-mono text-[10px]">
              Visual Flows · Where · When · How
            </Badge>
          </div>
          <CardDescription>
            Real-world production architectures where this pattern is applied
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {cases.map((uc, idx) => (
            <div
              key={uc.title}
              className="rounded-xl border bg-muted/20 p-3.5 space-y-3 text-xs flex flex-col"
            >
              <div className="font-semibold text-foreground flex items-center gap-2">
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                  0{idx + 1}
                </span>
                <span className="truncate">{uc.title}</span>
              </div>

              <UseCaseSvg
                nodes={uc.diagram.nodes}
                edges={uc.diagram.edges}
                accent={uc.diagram.accent}
                idSuffix={`${pathname.replace(/\W+/g, "-")}-${idx}`}
              />

              <div className="space-y-1.5 text-muted-foreground">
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
