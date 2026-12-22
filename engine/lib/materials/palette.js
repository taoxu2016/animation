/**
 * Design tokens. The only place where the series' colours are written down.
 *
 * Signal colours carry meaning and never change between episodes:
 *   data     cyan    values moving between parts
 *   control  blue    addresses, commands and clocks: who, where, when
 *   power    copper  energy being delivered
 */
export const SIGNAL = {
  data: '#58d4ff',
  control: '#3d7bff',
  power: '#ffa25c',
};

/** Reserved for the one value a film follows (the 2, the 3 and the 5). Nothing else uses it. */
export const TRACKED = '#ffe27d';

export const SURFACE = {
  void: '#050709',
  haze: '#13171a',
  floor: '#07090c',
};

export const TEXT = {
  primary: '#eef3f6',
  secondary: '#9fb0ba',
  quiet: '#6d7d87',
};

/** Light temperature of the studio: neutral key, cool rim, faint warm bounce. */
export const LIGHT = {
  key: '#fff7ef',
  rim: '#b3d6f7',
  bounce: '#4a3d33',
};

/** The three accuracy labels every episode uses. Each component declares one in `info.accuracy`. */
export const ACCURACY = {
  documented: { label: 'Documented', text: 'Outer shape and main dimensions follow a published standard or data sheet.' },
  simplified: { label: 'Simplified', text: 'The structure is right. Counts, spacing or proportions are changed so it can be seen.' },
  illustrative: { label: 'Illustrative', text: 'A picture of something that has no visible form, or an invented layout.' },
};
