import { translationAtom } from "@/atoms/translations-atom";
import { denoiseModeAtom } from "@/atoms/user-settings-atom";
import { useAtom, useAtomValue } from "jotai";

const DenoiseModeToggle = () => {
  const [denoiseMode, setDenoiseMode] = useAtom(denoiseModeAtom);
  const t = useAtomValue(translationAtom);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{t("SETTINGS.DENOISE_MODE.TITLE")}</p>
      <p className="text-xs text-base-content/80">
        {t("SETTINGS.DENOISE_MODE.DESCRIPTION")}
      </p>
      <input
        type="checkbox"
        className="toggle"
        checked={denoiseMode}
        onClick={() => {
          setDenoiseMode(!denoiseMode);
        }}
      />
    </div>
  );
};

export default DenoiseModeToggle;
