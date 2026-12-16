"use client";

import { useRouter } from "next/navigation";

export function ToggleHandled({ id, handled }: { id: string; handled: boolean }) {
  const router = useRouter();
  return (
    <button
      className={`btn-sm btn ${handled ? "border border-char/15" : "bg-ink text-white"}`}
      onClick={async () => {
        await fetch(`/api/admin/messages/${id}`, { method: "PATCH" });
        router.refresh();
      }}
    >
      {handled ? "Mark unread" : "Mark handled"}
    </button>
  );
}
