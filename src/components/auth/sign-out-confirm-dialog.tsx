"use client";

import { Loader2 } from "lucide-react";
import { useAppPreferences } from "@/components/providers/app-preferences";
import { Dialog } from "@/components/ui/dialog";

interface SignOutConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void> | void;
  loading?: boolean;
}

export function SignOutConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  loading = false,
}: SignOutConfirmDialogProps) {
  const { locale } = useAppPreferences();
  const isEn = locale === "en";

  return (
    <Dialog open={open} onOpenChange={onOpenChange} hideCloseButton>
      <div className="space-y-4 text-center">
        <h2 className="text-lg font-extrabold tracking-tight text-[#120d26] dark:text-foreground">
          {isEn ? "Sign out?" : "Se déconnecter ?"}
        </h2>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-50 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50 dark:bg-red-950/45 dark:text-red-400 dark:hover:bg-red-950/65"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            <span>{isEn ? "Sign out" : "Se déconnecter"}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className="flex h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-[#f4f2f8] text-sm font-semibold text-[#120d26] transition-colors hover:bg-[#eae6f3] disabled:opacity-50 dark:bg-white/10 dark:text-foreground dark:hover:bg-white/15"
          >
            {isEn ? "Cancel" : "Annuler"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
