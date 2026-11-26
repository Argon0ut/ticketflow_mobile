// Generated artwork in the category palettes (the website's components/art.tsx, drawn with
// react-native-svg). Apart from these and the status tones, the app is ink on paper.
import { useId } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { paletteOf } from '@/lib/palettes';
import { colors } from '@/theme';

// SVG ids must be unique per drawing and plain (useId returns ":r1:").
const useSvgId = () => useId().replace(/[^a-zA-Z0-9]/g, '');

/** A sphere in the category's colours, lit from the top left like the website's orbs. */
export function Orb({ category, size, style }: { category?: string | null; size: number; style?: StyleProp<ViewStyle> }) {
  const [a, b, c, d] = paletteOf(category);
  const id = useSvgId();
  const light = (key: string, cx: string, cy: string, r: string, color: string) => (
    <RadialGradient id={`${id}${key}`} cx={cx} cy={cy} r={r}>
      <Stop offset="0" stopColor={color} stopOpacity={1} />
      <Stop offset="1" stopColor={color} stopOpacity={0} />
    </RadialGradient>
  );
  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none" accessible={false}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          {light('a', '30%', '30%', '58%', a)}
          {light('b', '78%', '38%', '62%', b)}
          {light('c', '46%', '88%', '66%', c)}
          <RadialGradient id={`${id}hi`} cx="30%" cy="26%" r="30%">
            <Stop offset="0" stopColor="#ffffff" stopOpacity={0.4} />
            <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
          </RadialGradient>
          {/* Shade towards the lower right for volume. */}
          <RadialGradient id={`${id}sh`} cx="68%" cy="76%" r="80%">
            <Stop offset="0.42" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.3} />
          </RadialGradient>
        </Defs>
        <Circle cx="50" cy="50" r="50" fill={d} />
        {['c', 'b', 'a', 'hi', 'sh'].map((k) => (
          <Circle key={k} cx="50" cy="50" r="50" fill={`url(#${id}${k})`} />
        ))}
      </Svg>
    </View>
  );
}

/** The event's cover image, or its category orb on a soft panel. Fills the given box. */
export function Cover({
  event,
  orbSize,
  style,
}: {
  event: { category?: string | null; cover_image_url?: string | null };
  orbSize: number;
  style?: StyleProp<ViewStyle>;
}) {
  if (event.cover_image_url) {
    return (
      <View style={[styles.cover, style]}>
        <Image source={{ uri: event.cover_image_url }} style={StyleSheet.absoluteFill} accessibilityIgnoresInvertColors />
      </View>
    );
  }
  return (
    <View style={[styles.cover, styles.panel, style]}>
      <Orb category={event.category} size={orbSize} />
    </View>
  );
}

/** The category colours as a soft mesh, like the website's ticket header. Fills its parent. */
export function Mesh({ category }: { category?: string | null }) {
  const [a, b, c, d] = paletteOf(category);
  const id = useSvgId();
  const light = (key: string, cx: string, cy: string, rx: string, ry: string, color: string, end: number) => (
    <RadialGradient id={`${id}${key}`} cx={cx} cy={cy} fx={cx} fy={cy} rx={rx} ry={ry}>
      <Stop offset="0" stopColor={color} stopOpacity={1} />
      <Stop offset={end} stopColor={color} stopOpacity={0} />
    </RadialGradient>
  );
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        {light('a', '0%', '0%', '80%', '110%', a, 0.6)}
        {light('b', '100%', '15%', '70%', '90%', b, 0.62)}
        {light('c', '35%', '100%', '90%', '90%', c, 0.66)}
      </Defs>
      <Rect width="100%" height="100%" fill={d} />
      {['c', 'b', 'a'].map((k) => (
        <Rect key={k} width="100%" height="100%" fill={`url(#${id}${k})`} />
      ))}
    </Svg>
  );
}

/** A dark fade over a photo so white text stays readable (bottom to top). */
export function Scrim() {
  const id = useSvgId();
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor="#0C0A09" stopOpacity={0.92} />
          <Stop offset="0.55" stopColor="#0C0A09" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#0C0A09" stopOpacity={0.05} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * A ticket's tear line: a dashed rule with a half-circle notch cut into each edge. Place it
 * between the two parts of a card with `overflow: 'hidden'`, which clips the notches to halves.
 */
export function TearLine({ background = colors.bg }: { background?: string }) {
  return (
    <View style={styles.tear} pointerEvents="none" accessible={false}>
      <View style={[styles.notch, styles.notchLeft, { backgroundColor: background }]} />
      <Svg height={2} style={styles.dash}>
        <Line x1="0" y1="1" x2="100%" y2="1" stroke={colors.borderStrong} strokeWidth={1.5} strokeDasharray="5 4" />
      </Svg>
      <View style={[styles.notch, styles.notchRight, { backgroundColor: background }]} />
    </View>
  );
}

const NOTCH = 20;

const styles = StyleSheet.create({
  cover: { width: '100%', overflow: 'hidden', backgroundColor: colors.subtle },
  panel: { alignItems: 'center', justifyContent: 'center' },
  tear: { height: 0, justifyContent: 'center', zIndex: 1 },
  dash: { marginHorizontal: NOTCH, alignSelf: 'stretch' },
  notch: {
    position: 'absolute',
    top: -NOTCH / 2,
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  notchLeft: { left: -NOTCH / 2 },
  notchRight: { right: -NOTCH / 2 },
});
