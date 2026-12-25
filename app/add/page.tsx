import { Suspense } from "react";
import AddScreen from "@/components/AddScreen";

export default function AddPage() {
  return (
    <Suspense>
      <AddScreen />
    </Suspense>
  );
}
