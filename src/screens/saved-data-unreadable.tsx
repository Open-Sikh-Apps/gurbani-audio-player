import { useTranslation } from "react-i18next";

import { useChrome } from "@/hooks/use-chrome";
import { Text, View, cn, ui } from "@/tw";

/** No retry button: MMKV keeps the failed file state until the process is killed. */
export function SavedDataUnreadableScreen() {
  const { t } = useTranslation();
  const { title, body } = useChrome();

  return (
    <View
      className={cn("flex-1 items-center justify-center gap-4 px-6", ui.page)}
    >
      <Text
        accessibilityRole="header"
        className={cn("text-center", ui.text, title)}
      >
        {t("savedData.title")}
      </Text>
      <Text className={cn("text-center", ui.muted, body)}>
        {t("savedData.body")}
      </Text>
    </View>
  );
}
