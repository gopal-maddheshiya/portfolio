import { AlertTriangle, X } from "lucide-react";
import { ModalDialog } from "@/components/common/ModalDialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "destructive" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}

/** Accessible in-app confirmation modal that replaces jarring native window.confirm() popups. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "destructive",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const isDestructive = tone === "destructive";

  return (
    <ModalDialog
      open={open}
      onClose={onCancel}
      labelledBy="admin-confirm-dialog-title"
      className="max-w-sm"
    >
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-lg border ${
                isDestructive
                  ? "bg-destructive/10 border-destructive/20 text-destructive"
                  : "bg-primary/10 border-primary/20 text-primary"
              }`}
            >
              <AlertTriangle className="size-4" aria-hidden="true" />
            </span>
            <h3
              id="admin-confirm-dialog-title"
              className="font-display font-bold text-base text-foreground leading-snug"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{description}</p>

        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:justify-end pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-10 sm:min-h-9 inline-flex items-center justify-center rounded-lg border border-border-strong bg-card hover:bg-secondary px-4 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onCancel();
            }}
            className={`min-h-10 sm:min-h-9 inline-flex items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap ${
              isDestructive
                ? "bg-destructive text-destructive-foreground"
                : "bg-primary text-primary-foreground"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
