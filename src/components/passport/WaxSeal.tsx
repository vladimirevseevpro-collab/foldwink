import { useId } from "react";
import { CRESTS, WAX_BLOB, WAX_COLORS } from "../../progression/crests";

interface Props {
  sealId: string;
  size: number;
  className?: string;
}

/**
 * Wax with real relief: the blob, its pressed rim and the crest form a height
 * map, and two light filters turn it into a highlight and a shadow.
 */
export function WaxSeal({ sealId, size, className = "" }: Props) {
  const id = useId().replace(/:/g, "");
  const [light, base, dark] = WAX_COLORS[sealId] ?? WAX_COLORS.seal_raven;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}w`} cx="36%" cy="28%" r="80%">
          <stop offset="0" stopColor={light} />
          <stop offset=".5" stopColor={base} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <filter id={`${id}r`} x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="h" />
          <feSpecularLighting
            in="h"
            surfaceScale="7"
            specularConstant="1"
            specularExponent="17"
            lightingColor="#fff4e2"
            result="shine"
          >
            <feDistantLight azimuth="232" elevation="42" />
          </feSpecularLighting>
          <feSpecularLighting
            in="h"
            surfaceScale="7"
            specularConstant="1.1"
            specularExponent="9"
            lightingColor="#fff"
            result="back"
          >
            <feDistantLight azimuth="52" elevation="24" />
          </feSpecularLighting>
          <feColorMatrix
            in="back"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .75 0"
            result="shade"
          />
          <feMerge>
            <feMergeNode in="shade" />
            <feMergeNode in="shine" />
          </feMerge>
        </filter>
        <clipPath id={`${id}c`}>
          <path d={WAX_BLOB} />
        </clipPath>
      </defs>
      <path d={WAX_BLOB} fill={`url(#${id}w)`} />
      <g clipPath={`url(#${id}c)`}>
        <g filter={`url(#${id}r)`}>
          <path d="M-10-10h120v120H-10z" fill="none" />
          <path d={WAX_BLOB} opacity=".55" />
          <circle cx="50" cy="50" r="35" fill="none" stroke="#000" strokeWidth="5" />
          <path fillRule="evenodd" d={CRESTS[sealId] ?? CRESTS.seal_raven} />
        </g>
      </g>
    </svg>
  );
}
