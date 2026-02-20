"use client";

/**
 * Vertical timeline: renders events in chronological order (backend returns
 * pre-sorted). Each event is a TimelineItem with date, title, expandable details.
 *
 * Separation of components: Timeline is presentational; it receives events
 * and delegates each to TimelineItem. The document detail page is responsible
 * for fetching timeline data and passing it here.
 */

import { TimelineItem } from "./TimelineItem";
import type { TimelineEvent } from "@/types";

interface TimelineProps {
  events: TimelineEvent[];
  className?: string;
}

export function Timeline({ events, className }: TimelineProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-dashed py-12 text-center text-muted-foreground">
        No events in this timeline.
      </div>
    );
  }

  return (
    <div className={className}>
      {events.map((event, index) => (
        <TimelineItem
          key={`${event.date}-${event.description.slice(0, 30)}-${index}`}
          event={event}
          isLast={index === events.length - 1}
        />
      ))}
    </div>
  );
}
