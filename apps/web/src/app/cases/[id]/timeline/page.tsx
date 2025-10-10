/**
 * Timeline Page
 * Case timeline visualization view
 */

import { Metadata } from "next";
import { TimelinePageContent } from "./timeline-content";

interface TimelinePageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata({
  params,
}: TimelinePageProps): Promise<Metadata> {
  return {
    title: "Timeline",
    description: "Case timeline visualization",
  };
}

export default function TimelinePage({ params }: TimelinePageProps) {
  return <TimelinePageContent caseId={params.id} />;
}
