import { translationAtom } from "@/atoms/translations-atom";
import { useAtomValue } from "jotai";
import React from "react";

function Footer() {
  const t = useAtomValue(translationAtom);

  return (
    <div className="p-2 text-center text-xs text-base-content/50">
      <p>
        {t("FOOTER.COPYRIGHT")} {new Date().getFullYear()} -{" "}
        <span className="font-bold">{t("TITLE")}</span>
      </p>
      <p>
        {t("FOOTER.TITLE")}
        <span className="font-bold">{t("FOOTER.LINK_TITLE")}</span>
      </p>
    </div>
  );
}

export default Footer;
