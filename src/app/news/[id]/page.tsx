import { Suspense } from "react";
import { notFound } from "next/navigation";

import { NewsInteractive } from "@/components/news-interactive";
import { QuestionSkeleton } from "@/components/skeletons";
import { loadNewsDigest } from "@/lib/news/load";

export default function NewsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<QuestionSkeleton />}>
      <NewsScreen params={params} />
    </Suspense>
  );
}

async function NewsScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const digest = await loadNewsDigest();
  const item = digest.items.find((entry) => entry.id === id);
  if (!item) {
    notFound();
  }
  return (
    <div className="mx-auto max-w-3xl">
      <NewsInteractive item={item} sampleMode={digest.source === "sample"} />
    </div>
  );
}
