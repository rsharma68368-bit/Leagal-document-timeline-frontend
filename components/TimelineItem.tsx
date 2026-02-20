"use client";

/**
 * Single event in the timeline: date, title (description), expandable details
 * (involved parties, significance). Uses shadcn Card for consistency.
 */

import { useState } from "react";
import type { TimelineEvent as TimelineEventType } from "@/types";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Users, FileCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimelineItemProps {
  event: TimelineEventType;
  /** Whether this is the last item (no connector line below) */
  isLast?: boolean;
}

function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function TimelineItem({ event, isLast }: TimelineItemProps) {
  const [expanded, setExpanded] = useState(false);
  const hasDetails =
    (event.involved_parties?.length ?? 0) > 0 || !!event.significance;

  return (
    <div className="relative flex gap-4">
      {/* Vertical line */}
      {!isLast && (
        <div
          className="absolute left-[19px] top-10 h-[calc(100%+0.5rem)] w-px bg-border"
          aria-hidden
        />
      )}
      {/* Dot */}
      <div
        className="relative z-10 mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-background"
        aria-hidden
      />
      {/* Content */}
      <div className="flex-1 pb-8">
        <Card>
          <CardHeader className="pb-2">
            <p className="text-sm font-medium text-muted-foreground">
              {formatDate(event.date)}
            </p>
            <p className="font-semibold leading-tight">{event.description}</p>
          </CardHeader>
          {hasDetails && (
            <>
              <CardContent className="pt-0">
                {expanded && (
                  <div className="space-y-3 text-sm">
                    {event.involved_parties?.length ? (
                      <div>
                        <p className="mb-1 flex items-center gap-1.5 font-medium text-muted-foreground">
                          <Users className="h-4 w-4" />
                          Involved parties
                        </p>
                        <p className="pl-6">
                          {event.involved_parties.join(", ")}
                        </p>
                      </div>
                    ) : null}
                    {event.significance ? (
                      <div>
                        <p className="mb-1 flex items-center gap-1.5 font-medium text-muted-foreground">
                          <FileCheck className="h-4 w-4" />
                          Significance
                        </p>
                        <p className="pl-6">{event.significance}</p>
                      </div>
                    ) : null}
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2"
                  onClick={() => setExpanded((e) => !e)}
                >
                  {expanded ? (
                    <>
                      <ChevronUp className="mr-1 h-4 w-4" />
                      Show less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="mr-1 h-4 w-4" />
                      Show details
                    </>
                  )}
                </Button>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
