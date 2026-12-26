import { notFound } from "next/navigation";
import { Suspense } from "react";
import Reader from "@/components/Reader";

export default async function PlacePage({ params }: PageProps<"/[year]/[placeId]">) {
  const { year, placeId } = await params;
  if (!/^\d{4}$/.test(year)) notFound();
  return (
    // fallback ต้องมีกล่อง ถ้าว่างเปล่า Next จะค้างคำสั่งเลื่อนหน้าไว้ แล้วไปเลื่อนขึ้นบนตอนปิดรูป
    <Suspense fallback={<main className="min-h-dvh" />}>
      <Reader key={placeId} year={Number(year)} placeId={placeId} />
    </Suspense>
  );
}
