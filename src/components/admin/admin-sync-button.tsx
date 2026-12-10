"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminSyncButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<string | null>(null);

  async function handleSync() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/cron/sync-orders", { method: "POST" });
      const data = (await res.json()) as {
        synced?: number;
        refunded?: number;
        error?: string;
      };
      if (!res.ok) {
        setResult(data.error || "Erreur de synchronisation.");
      } else {
        setResult(
          `${data.synced ?? 0} commande(s) synchronisée(s), ${data.refunded ?? 0} remboursement(s).`
        );
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {result && (
        <span className="text-xs font-medium text-muted-foreground">{result}</span>
      )}
      <Button onClick={handleSync} disabled={loading} className="gap-2">
        {loading ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <RefreshCw className="size-4" />
        )}
        Synchroniser les statuts SMM
      </Button>
    </div>
  );
}
