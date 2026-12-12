import { OrbitLoader } from "@/components/cosmic/orbit-loader";

export default function DashboardLoading() {
  return (
    <main className="flex flex-1 items-center justify-center py-24">
      <OrbitLoader className="text-muted-foreground size-6" />
      <span className="sr-only">Loading</span>
    </main>
  );
}
