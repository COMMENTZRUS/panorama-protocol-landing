"use client";
import { SxProps, Theme } from "@mui/system";
import { keyframes } from "@emotion/react";
// import { styled, Theme } from '@mui/material/styles';

// import { Theme } from '../styles';
import colors from "../assets/theme/base/colors";
import linearGradient from "../assets/theme/functions/linearGradient";
import MDAvatar from "@/components/Elements/MDAvatar";

const { gradients } = colors;

interface Props {
  alt: string;
  shadow?: "none" | "xs" | "sm" | "lg" | "xl" | "xxl" | "md" | "inset";
  bgColor?:
    | "info"
    | "transparent"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "error"
    | "light"
    | "dark";
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "xxl";
  variant?: "rounded" | "circular" | "square";
  height?: string;
  width?: string;
  gradient?: string;
  color?: string;
  sx?: SxProps<Theme>;
  fadeAnimation?: string;
  fadeOpacity?: string;
  isAnimating?: boolean;
  padding?: string | number;
  opacity?: string | number;
}

const PANORAMAKeyframes = () => keyframes`
0% {
  transform: translateX(0);
}
100% {
  transform: translateX(100%);
}
`;

export const PANORAMAAvatarIcon = ({
  alt,
  shadow,
  bgColor = "info",
  size = "xs",
  variant,
  width = "100%",
  height = "100%",
  gradient,
  color,
  sx,
  isAnimating,
  padding = "10px",
  opacity = "1",
}: Props): JSX.Element => {
  const mid = 50;
  const amp = 22;
  return (
    <MDAvatar
      alt={alt || "PANORAMA Icon"}
      size={size}
      bgColor={bgColor}
      shadow={shadow}
      // variant={variant}
      // @ts-ignore
      sx={({ palette: { gradients } }: Theme) => ({
        position: "relative",
        padding: padding,
        opacity: opacity,
        "&::before, &::after": {
          content: '""',
          display: "inline - block",
          position: "absolute",
          top: 0,
          //opacity:'0.7',
        },
        // '&:hover::before': {
        //   transform: 'translateX(100%)',
        // },
        "&::before": {
          top: "0",
          left: "0",
          width: "100%",
          height: "100%",
          background: linearGradient(
            gradients[bgColor]?.main,
            gradients[bgColor]?.state
          ),
          transition: "all 1s",
          animation: isAnimating
            ? `1.5s infinite ${PANORAMAKeyframes()}`
            : `1s ease-out ${PANORAMAKeyframes()}`,
          animationFillMode: "forwards",
        },
        ...sx,
      })}
    >
      <svg
        width={width}
        height={height}
        viewBox="26 0 126 178"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="panoramaAvatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#E4DCFF" />
            <stop offset="100%" stopColor="#A78BFA" />
          </linearGradient>
        </defs>
        <g fill={color || "url(#panoramaAvatarGrad)"} fillRule="evenodd" transform="rotate(90 88 88)">
          <path d="M28 35 L78 35 L120 108 L104 136 L62 63 L12 63 Z" />
          <path d="M77 107 L160 107 L175 134 L62 134 L45 104 Z" />
          <path d="M30 63 L46 91 L17 141 L1 112 Z" />
        </g>
      </svg>
    </MDAvatar>
  );
};

export const PANORAMAAvatar = ({
  alt,
  shadow,
  bgColor = "info",
  size = "xs",
  sx,
  isAnimating,
  fadeAnimation,
  fadeOpacity,
  padding,
  opacity = 1,
}: Props): JSX.Element => {
  return (
    <MDAvatar
      id="loader"
      sx={{
        position: "fixed",
        right: 5,
        bottom: 3,
        margin: "24px",
        zIndex: "1500",
        animation: fadeAnimation,
        opacity: fadeOpacity,
        ...sx,
      }}
    >
      <PANORAMAAvatarIcon
        alt={alt}
        size={size}
        shadow={shadow}
        bgColor={bgColor}
        isAnimating={isAnimating}
        padding={padding}
        opacity={opacity}
      />
    </MDAvatar>
  );
};
