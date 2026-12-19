// apps/mobile/src/components/Icon.js
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/theme';

// Small hand-drawn icon set (keeps the app free of icon-font packages)
const PATHS = {
  search: [<Circle key="c" cx="11" cy="11" r="6.5" />, <Path key="p" d="m16 16 4.5 4.5" />],
  tag: [<Path key="p" d="M3 12 10.5 4H21v16H10.5z" />, <Circle key="c" cx="10.5" cy="12" r="1.6" />],
  box: [<Path key="p" d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" />, <Path key="q" d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />],
  user: [<Circle key="c" cx="12" cy="8.5" r="3.8" />, <Path key="p" d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5" />],
  plus: [<Path key="p" d="M12 5v14M5 12h14" />],
  back: [<Path key="p" d="M15 5 8 12l7 7" />],
  shield: [<Path key="p" d="M12 3 5 5.5v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V5.5z" />, <Path key="q" d="m9 12 2.2 2.2L15.5 10" />],
  chevron: [<Path key="p" d="m9 5 7 7-7 7" />],
  close: [<Path key="p" d="M6 6l12 12M18 6 6 18" />],
};

export default function Icon({ name, size = 24, color = colors.ink, strokeWidth = 1.8 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </Svg>
  );
}
