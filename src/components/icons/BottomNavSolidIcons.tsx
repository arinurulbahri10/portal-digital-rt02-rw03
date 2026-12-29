import type { SVGProps } from "react";

type SolidIconProps = SVGProps<SVGSVGElement>;

const baseProps: SolidIconProps = {
  className: "mobile-bottom-nav-solid-icon",
  viewBox: "0 0 24 24",
  fill: "currentColor",
  stroke: "none",
  "aria-hidden": true,
  focusable: false,
};

export function BottomNavHomeSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path fillRule="evenodd" d="M2.2 10.7 10.8 3a1.8 1.8 0 0 1 2.4 0l8.6 7.7a1.7 1.7 0 0 1-1.1 3H20v6.1a2.2 2.2 0 0 1-2.2 2.2h-3.1v-6.2a2.7 2.7 0 0 0-5.4 0V22H6.2A2.2 2.2 0 0 1 4 19.8v-6.1h-.7a1.7 1.7 0 0 1-1.1-3Z" />
    </svg>
  );
}

export function BottomNavUsersSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M8.2 11.4a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm8.1-.7a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6Z" />
      <path d="M1.2 20.2c.3-4.3 2.8-7.1 7-7.1s6.8 2.8 7 7.1c.1 1-.6 1.8-1.6 1.8H2.8c-1 0-1.7-.8-1.6-1.8Zm14.1-6.1c.4-.1.8-.2 1.3-.2 3.7 0 6.1 2.5 6.3 6.2 0 1-.7 1.7-1.7 1.7h-4.4c.5-.7.7-1.5.6-2.4-.2-2.1-.9-3.9-2.1-5.3Z" />
    </svg>
  );
}

export function BottomNavFileTextSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path fillRule="evenodd" d="M6 1.8h7.1c.5 0 1 .2 1.4.6l5.9 5.9c.4.4.6.9.6 1.4v11.5a2.8 2.8 0 0 1-2.8 2.8H6a2.8 2.8 0 0 1-2.8-2.8V4.6A2.8 2.8 0 0 1 6 1.8Zm7.1 2.9v4.6h4.6L13.1 4.7ZM7.3 12.1a1.1 1.1 0 0 0 0 2.2h7.9a1.1 1.1 0 0 0 0-2.2H7.3Zm0 4.3a1.1 1.1 0 0 0 0 2.2h7.9a1.1 1.1 0 0 0 0-2.2H7.3Z" />
    </svg>
  );
}

export function BottomNavWalletSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path fillRule="evenodd" d="M4.1 3.1h14.2a2.7 2.7 0 0 1 2.7 2.7v1.1h.1a2 2 0 0 1 2 2v9.6a2.5 2.5 0 0 1-2.5 2.5H4.1a3.2 3.2 0 0 1-3.2-3.2V6.3a3.2 3.2 0 0 1 3.2-3.2Zm0 2.8a.4.4 0 0 0-.4.4v.6h14.5v-1a.8.8 0 0 0-.8-.8H4.1Zm13.4 5.1a3.3 3.3 0 1 0 0 6.6h3v-6.6h-3Zm.2 2a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6Z" />
    </svg>
  );
}

export function BottomNavLayersSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M10.8 2.2a2.6 2.6 0 0 1 2.4 0l8.1 4.2a1.6 1.6 0 0 1 0 2.8l-8.1 4.2a2.6 2.6 0 0 1-2.4 0L2.7 9.2a1.6 1.6 0 0 1 0-2.8l8.1-4.2Z" />
      <path d="m3.2 11.2 7.6 4a2.6 2.6 0 0 0 2.4 0l7.6-4 1.8 1a1.5 1.5 0 0 1 0 2.6l-8.2 4.3a2.6 2.6 0 0 1-2.4 0l-8.2-4.3a1.5 1.5 0 0 1 0-2.6l1.8-1Z" />
      <path d="m3.2 15.7 7.6 4a2.6 2.6 0 0 0 2.4 0l7.6-4 1.8 1a1.5 1.5 0 0 1 0 2.6l-8.2 4.3a2.6 2.6 0 0 1-2.4 0l-8.2-4.3a1.5 1.5 0 0 1 0-2.6l1.8-1Z" />
    </svg>
  );
}
