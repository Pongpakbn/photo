import Reader from "@/components/Reader";

export default async function PlacePage({ params }: PageProps<"/[year]/[placeId]">) {
  const { year, placeId } = await params;
  return <Reader key={placeId} year={Number(year)} placeId={placeId} />;
}
