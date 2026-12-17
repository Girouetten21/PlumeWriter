import React from 'react';
import { useTheme } from '../stores/useTheme';
import {
  BRAND_THEME_PALETTES,
  PLUME_LOGO_PATH,
  type BrandThemeId,
} from '../assets/brand/themePalettes';

interface PlumeLogoProps {
  className?: string;
  themeOverride?: BrandThemeId;
}

export const PlumeLogo: React.FC<PlumeLogoProps> = ({
  className = 'w-8 h-8',
  themeOverride,
}) => {
  const { theme } = useTheme();
  const activeId: BrandThemeId = themeOverride ?? (theme as BrandThemeId);
  const palette = BRAND_THEME_PALETTES[activeId] ?? BRAND_THEME_PALETTES.coffee;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="115 115 282 282"
      className={className}
      fill="none"
      role="img"
      aria-label="Plume Writer Logo"
    >
      <path d={PLUME_LOGO_PATH} fill={palette.ink} fillRule="evenodd" />
    </svg>
  );
};
