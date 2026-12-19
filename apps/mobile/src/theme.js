// apps/mobile/src/theme.js
// Same identity as the website: fjord navy, snow, pine, and yellow price tags
export const colors = {
  ink: '#13233A',
  inkSoft: '#2A3B52',
  snow: '#F5F6F4',
  mist: '#EBEEEC',
  frost: '#DCE1DE',
  slate: '#5B6675',
  pine: '#1F5C4A',
  tag: '#F2C230',
  tagDeep: '#B98A06',
  alert: '#B4232C',
  white: '#FFFFFF',
};

export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  displayBold: 'BricolageGrotesque_700Bold',
  body: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semibold: 'InstrumentSans_600SemiBold',
};

export const space = (n) => n * 4;

export const type = {
  hero: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, color: colors.ink, letterSpacing: -0.6 },
  h1: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, color: colors.ink, letterSpacing: -0.4 },
  h2: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 26, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.slate },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.ink },
};
