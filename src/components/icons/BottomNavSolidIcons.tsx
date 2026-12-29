import type { SVGProps } from "react";

type SolidIconProps = SVGProps<SVGSVGElement>;

const baseProps: SolidIconProps = {
  className: "mobile-bottom-nav-solid-icon",
  viewBox: "0 0 24 24",
  width: 20,
  height: 20,
  fill: "currentColor",
  stroke: "none",
  "aria-hidden": true,
  focusable: false,
};

export function BottomNavHomeSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path
        fillRule="evenodd"
        d="M12 2.4 1.4 11h3.1v10h5.3v-6.1h4.4V21h5.3V11h3.1L12 2.4Zm-1.1 17v-5.3h2.2v5.3h-2.2Z"
      />
    </svg>
  );
}

export function BottomNavUsersSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M8.1 11.2a4.1 4.1 0 1 0 0-8.2 4.1 4.1 0 0 0 0 8.2Zm8.1-.7a3.5 3.5 0 1 0-.1-7 3.5 3.5 0 0 0 .1 7Z" />
      <path d="M1.5 20.8c.2-4.2 2.8-7.1 6.6-7.1s6.4 2.9 6.6 7.1H1.5Zm13.1-6.6c.6-.3 1.2-.5 1.9-.5 3.4 0 5.7 2.5 6 6.3h-6.1c-.1-2.3-.7-4.2-1.8-5.8Z" />
    </svg>
  );
}

export function BottomNavFileTextSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path
        fillRule="evenodd"
        d="M6 2h7.4L19 7.6V22H6V2Zm7 1.8v4.6h4.2L13 3.8ZM9 11.2h7v1.5H9v-1.5Zm0 4h7v1.5H9v-1.5Zm0 4h5v1.5H9v-1.5Z"
      />
    </svg>
  );
}

export function BottomNavWalletSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path
        fillRule="evenodd"
        d="M4.2 4.1h14.1c1.2 0 2.2 1 2.2 2.2v1.4H5.1c-1.7 0-3.1 1.4-3.1 3.1v7.1c0 1.7 1.4 3.1 3.1 3.1h14.1c1.2 0 2.2-1 2.2-2.2V9.2H5.1a1.2 1.2 0 0 1 0-2.4h13.2V6.3c0-.3-.2-.5-.5-.5H4.2c-.3 0-.5.2-.5.5v.9H2V6.3c0-1.2 1-2.2 2.2-2.2Zm17.2 7.2v6.8c0 .4-.3.7-.7.7h-3.4a3.1 3.1 0 1 1 0-6.2h3.4c.4 0 .7.3.7.7Zm-4.1 1.4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"
      />
    </svg>
  );
}

export function BottomNavLayersSolid(props: SolidIconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="m12 2 10 5.2-10 5.2L2 7.2 12 2Zm-8.1 9.1L12 15.3l8.1-4.2L22 12.2l-10 5.2L2 12.2l1.9-1.1Zm0 5L12 20.3l8.1-4.2L22 17.2l-10 5.2L2 17.2l1.9-1.1Z" />
    </svg>
  );
}
