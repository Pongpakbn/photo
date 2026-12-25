import { notFound } from "next/navigation";
import Reader from "@/components/Reader";

export default async function PlacePage({ params }: PageProps<"/[year]/[placeId]">) {
  const { year, placeId } = await params;
  if (!/^\d{4}$/.test(year)) notFound();
  return <Reader key={placeId} year={Number(year)} placeId={placeId} />;
}
