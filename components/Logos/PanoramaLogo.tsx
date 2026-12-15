"use client";

interface Props { width?: string | number; height?: string | number }

export const PanoramaLogo = ({ width = 220, height = 60 }: Props): JSX.Element => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 680 180">
      <g fill="none" fillRule="evenodd">
        <g transform="rotate(90 88 88)">
          <path
            d="M28 35 L78 35 L120 108 L104 136 L62 63 L12 63 Z"
            fill="#FFFFFF"
          />
          <path
            d="M77 107 L160 107 L175 134 L62 134 L45 104 Z"
            fill="#FFFFFF"
          />
          <path
            d="M30 63 L46 91 L17 141 L1 112 Z"
            fill="#FFFFFF"
          />
        </g>
        <g fill="#FFFFFF" fontFamily="Inter, system-ui, sans-serif" fontWeight="700">
          <text x="208" y="92" fontSize="68">Panorama</text>
          <text x="212" y="136" fontSize="34" letterSpacing="2">PROTOCOL</text>
        </g>
      </g>
    </svg>
  );
};



