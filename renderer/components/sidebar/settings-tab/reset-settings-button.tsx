import { translationAtom } from "@/atoms/translations-atom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAtomValue } from "jotai";
import React, { useState } from "react";

export function ResetSettingsButton({
  hideLabel = false,
}: {
  hideLabel?: boolean;
}) {
  const t = useAtomValue(translationAtom);
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-start gap-2">
      {!hideLabel && (
        <p className="text-sm font-medium">
          {t("SETTINGS.RESET_SETTINGS.BUTTON_TITLE")}
        </p>
      )}
      <button className="btn btn-error" onClick={() => setOpen(true)}>
        {t("SETTINGS.RESET_SETTINGS.BUTTON_TITLE")}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {t("SETTINGS.RESET_SETTINGS.CONFIRM_TITLE")}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-base-content/80">
            {t("SETTINGS.RESET_SETTINGS.CONFIRM_DESCRIPTION")}
          </p>
          <div className="flex justify-end gap-2">
            <button className="btn" onClick={() => setOpen(false)}>
              {t("SETTINGS.RESET_SETTINGS.CANCEL_BUTTON")}
            </button>
            <button
              className="btn btn-error"
              onClick={async () => {
                setOpen(false);
                localStorage.clear();
                alert(t("SETTINGS.RESET_SETTINGS.ALERT"));
              }}
            >
              {t("SETTINGS.RESET_SETTINGS.BUTTON_TITLE")}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
