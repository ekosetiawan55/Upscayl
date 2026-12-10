import { translationAtom } from "@/atoms/translations-atom";
import { restoreModeAtom } from "@/atoms/user-settings-atom";
import { useAtom, useAtomValue } from "jotai";

const RestoreModeToggle = () => {
  const [restoreMode, setRestoreMode] = useAtom(restoreModeAtom);
  const t = useAtomValue(translationAtom);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{t("SETTINGS.RESTORE_MODE.TITLE")}</p>
      <p className="text-xs text-base-content/80">
        {t("SETTINGS.RESTORE_MODE.DESCRIPTION")}
      </p>
      <input
        type="checkbox"
        className="toggle"
        checked={restoreMode}
        onClick={() => {
          setRestoreMode(!restoreMode);
        }}
      />
    </div>
  );
};

export default RestoreModeToggle;
