import { FlashList as ShopifyFlashList, type FlashListProps } from "@shopify/flash-list";
import { Link as RouterLink } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable as RNPressable,
  ScrollView as RNScrollView,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  TouchableHighlight as RNTouchableHighlight,
  View as RNView,
  type PressableStateCallbackType,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import {
  useNativeVariable as useFunctionalVariable,
} from "react-native-css";

import { fontFamilyForLocale } from "@/i18n/locales";
import { useResolvedLocale } from "@/hooks/use-resolved-locale";
import { useThemeColors } from "@/theme/use-theme-colors";
import { useTwCssElement } from "@/tw/css-element";
import { cn } from "./cn";

export { cn };
export { Image } from "./image";
export { ui } from "./theme";

export const Link = (
  props: React.ComponentProps<typeof RouterLink> & { className?: string },
) => {
  return useTwCssElement(RouterLink, props, { className: "style" });
};

// The wrap is a new function; copy compound statics so <Link.Trigger> still works.
Link.Trigger = RouterLink.Trigger;
Link.Menu = RouterLink.Menu;
Link.MenuAction = RouterLink.MenuAction;
Link.Preview = RouterLink.Preview;

// react-native-css functional variables are native-only; web reads the CSS custom property.
export const useCSSVariable =
  process.env.EXPO_OS !== "web"
    ? useFunctionalVariable
    : (variable: string) => `var(${variable})`;

export type ViewProps = React.ComponentProps<typeof RNView> & {
  className?: string;
};

export const View = (props: ViewProps) => {
  return useTwCssElement(RNView, props, { className: "style" });
};
View.displayName = "CSS(View)";

type CssTextProps = React.ComponentProps<typeof RNText> & {
  className?: string;
};

const FONT_WEIGHT_CLASS =
  /\bfont-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b/g;

function gurmukhiFace(
  className: string,
  incomingWeight?: TextStyle["fontWeight"],
): string {
  const weight = String(incomingWeight ?? "");
  if (
    /\bfont-(bold|extrabold|black)\b/.test(className) ||
    weight === "700" ||
    weight === "800" ||
    weight === "900" ||
    weight === "bold"
  ) {
    return "NotoSansGurmukhi-Bold";
  }
  if (/\bfont-semibold\b/.test(className) || weight === "600") {
    return "NotoSansGurmukhi-SemiBold";
  }
  if (
    /\bfont-medium\b/.test(className) ||
    weight === "500" ||
    weight === "medium"
  ) {
    return "NotoSansGurmukhi-Medium";
  }
  return "NotoSansGurmukhi-Regular";
}

const GURMUKHI_LINE_HEIGHT = 1.625;

/** `leading-relaxed` works on web only; react-native-css resolves it to no line height on native. */
function gurmukhiLineHeight(fontSize: unknown): TextStyle {
  // Nested text without its own size keeps the parent's line height.
  return typeof fontSize === "number"
    ? { lineHeight: Math.round(fontSize * GURMUKHI_LINE_HEIGHT) }
    : {};
}

type GurmukhiTextProps = React.ComponentProps<typeof RNText> & { face: string };

/**
 * Sits inside the css element. That element can be a context provider around the text,
 * so styles cloned onto it from outside are lost.
 */
function GurmukhiText({ face, style, children, ...rest }: GurmukhiTextProps) {
  if (Platform.OS === "web") {
    return (
      <RNText {...rest} style={[style, { fontFamily: face }]}>
        {children}
      </RNText>
    );
  }
  const needsTrailingSpace =
    Platform.OS === "android" &&
    !(typeof children === "string" && children.endsWith(" "));
  // The face carries the weight; a leftover fontWeight makes the OS pick another font.
  const { fontWeight: _weight, ...resolved } = StyleSheet.flatten(style) ?? {};
  return (
    <RNText
      {...rest}
      style={[
        resolved,
        { fontFamily: face },
        gurmukhiLineHeight(resolved.fontSize),
      ]}
    >
      {children}
      {/* Android 15+ wraps by drawn letter shapes, but React Native measures nominal widths, so the
          last word or letter fell onto a hidden line. A trailing space is measured, not wrapped.
          Padding does not help: it is taken off again before wrapping. */}
      {needsTrailingSpace ? " " : null}
    </RNText>
  );
}

export const Text = (props: CssTextProps) => {
  const locale = useResolvedLocale();
  const isGurmukhi = fontFamilyForLocale(locale) != null;
  const className = props.className ?? "";
  return useTwCssElement(
    isGurmukhi ? GurmukhiText : RNText,
    isGurmukhi
      ? {
          ...props,
          className: cn(className.replace(FONT_WEIGHT_CLASS, ""), "leading-relaxed"),
          face: gurmukhiFace(className, StyleSheet.flatten(props.style)?.fontWeight),
          textBreakStrategy: "simple",
        }
      : props,
    { className: "style" },
  );
};
Text.displayName = "CSS(Text)";

export const ScrollView = (
  props: React.ComponentProps<typeof RNScrollView> & {
    className?: string;
    contentContainerClassName?: string;
  },
) => {
  return useTwCssElement(RNScrollView, props, {
    className: "style",
    contentContainerClassName: "contentContainerStyle",
  });
};
ScrollView.displayName = "CSS(ScrollView)";

// FlashList ignores contentContainerClassName unless mapped like ScrollView.
export const FlashList = React.forwardRef(function FlashList<TItem>(
  props: FlashListProps<TItem> & {
    className?: string;
    contentContainerClassName?: string;
  },
  ref: React.Ref<unknown>,
) {
  return useTwCssElement(
    ShopifyFlashList,
    { ...props, ref },
    {
      className: "style",
      contentContainerClassName: "contentContainerStyle",
    },
  );
}) as typeof ShopifyFlashList;

export const Pressable = (
  props: React.ComponentProps<typeof RNPressable> & { className?: string },
) => {
  const { style, ...rest } = props;
  const colors = useThemeColors();
  const element = useTwCssElement(
    RNPressable,
    {
      ...rest,
      // Theme the ripple; the default gray reads as a flash on dark surfaces.
      android_ripple: { color: colors.accent, alpha: 0.2 },
    },
    { className: "style" },
  ) as React.ReactElement<React.ComponentProps<typeof RNPressable>>;
  if (Platform.OS !== "ios") {
    return element;
  }
  // Android already has a ripple. iOS Pressable has no default pressed chrome.
  return React.cloneElement(element, {
    style: (state: PressableStateCallbackType) => {
      const fromCss = element.props.style;
      const cssStyle =
        typeof fromCss === "function" ? fromCss(state) : fromCss;
      const extra = typeof style === "function" ? style(state) : style;
      return [cssStyle, extra, state.pressed ? { opacity: 0.72 } : null];
    },
  });
};
Pressable.displayName = "CSS(Pressable)";

export const TextInput = (
  props: React.ComponentProps<typeof RNTextInput> & { className?: string },
) => {
  const locale = useResolvedLocale();
  const localeFamily = fontFamilyForLocale(locale);
  if (Platform.OS !== "ios" || !localeFamily) {
    return useTwCssElement(RNTextInput, props, { className: "style" });
  }
  const className = props.className ?? "";
  const element = useTwCssElement(
    RNTextInput,
    {
      ...props,
      className: cn(className.replace(FONT_WEIGHT_CLASS, ""), "font-gurmukhi"),
    },
    { className: "style" },
  ) as React.ReactElement<React.ComponentProps<typeof RNTextInput>>;
  return withPinnedFontFamily(element, "NotoSansGurmukhi-Regular", {});
};
TextInput.displayName = "CSS(TextInput)";

// NativeWind `font-medium`/`font-semibold` set fontWeight, not a TTF. iOS then
// misses Noto and draws Apple Gurmukhi unless the weight is stripped first.
function withPinnedFontFamily<T extends { style?: unknown }>(
  element: React.ReactElement<T>,
  fontFamily: string,
  extras: TextStyle,
) {
  const flattened = (StyleSheet.flatten(element.props.style as TextStyle) ??
    {}) as TextStyle;
  const { fontFamily: _cssFamily, fontWeight: _cssWeight, ...rest } = flattened;
  return React.cloneElement(element, {
    style: [rest, { fontFamily, ...extras }],
  } as Partial<T>);
}

function XXTouchableHighlight(
  props: React.ComponentProps<typeof RNTouchableHighlight>,
) {
  // NativeWind puts underlayColor on style; RN only honors the prop.
  const flattened = (StyleSheet.flatten(props.style) ?? {}) as ViewStyle & {
    underlayColor?: string;
  };
  const { underlayColor, ...style } = flattened;
  return (
    <RNTouchableHighlight
      underlayColor={underlayColor}
      {...props}
      style={style}
    />
  );
}

export const TouchableHighlight = (
  props: React.ComponentProps<typeof RNTouchableHighlight> & {
    className?: string;
  },
) => {
  return useTwCssElement(XXTouchableHighlight, props, { className: "style" });
};
TouchableHighlight.displayName = "CSS(TouchableHighlight)";
