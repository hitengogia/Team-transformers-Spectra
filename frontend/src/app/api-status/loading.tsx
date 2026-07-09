import { Loading } from "@/components/feedback/Loading";

export default function ApiStatusLoading() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-24">
      <Loading label="Checking backend status…" />
    </main>
  );
}
