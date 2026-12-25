import { notFound } from "next/navigation";
import { Suspense } from "react";
import YearView from "@/components/YearView";

export default async function YearPage({ params }: PageProps<"/[year]">) {
  const { year } = await params;
  if (!/^\d{4}$/.test(year)) notFound();

  return (
    <Suspense>
      <YearView year={Number(year)} />
    </Suspense>
  );
}
