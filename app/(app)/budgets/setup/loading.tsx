import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-96" />
    </div>
  );
}
