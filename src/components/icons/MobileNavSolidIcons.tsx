import type { SVGProps } from "react";

export type MobileNavSolidIconName = "home" | "users" | "file-text" | "wallet" | "layers";

type MobileNavSolidIconProps = SVGProps<SVGSVGElement> & {
  name: MobileNavSolidIconName;
};

export function MobileNavSolidIcon({ name, ...props }: MobileNavSolidIconProps) {
  const common = {
    viewBox: "0 0 24 24",
    width: 19,
    height: 19,
    fill: "currentColor",
    "aria-hidden": true as const,
    focusable: false as const,
    ...props,
  };

  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="M2.7 10.7 11 3.8a1.55 1.55 0 0 1 2 0l8.3 6.9a1.5 1.5 0 0 1-1 2.65h-.8v6.1a1.55 1.55 0 0 1-1.55 1.55h-4.1v-6.1h-3.7v6.1H6.05A1.55 1.55 0 0 1 4.5 19.45v-6.1h-.8a1.5 1.5 0 0 1-1-2.65Z" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <path d="M8.2 11.35a4.15 4.15 0 1 0 0-8.3 4.15 4.15 0 0 0 0 8.3Zm7.55-.55a3.45 3.45 0 1 0-1.15-6.7 5.75 5.75 0 0 1 0 6.5c.37.13.76.2 1.15.2ZM1.8 19.2c0-3.2 2.85-5.65 6.4-5.65s6.4 2.45 6.4 5.65c0 .95-.75 1.7-1.7 1.7H3.5c-.95 0-1.7-.75-1.7-1.7Zm13.55-4.95c3.85-.1 6.85 2.2 6.85 5.15 0 .85-.7 1.5-1.55 1.5h-3.1c.25-.5.4-1.08.4-1.7 0-1.95-.98-3.7-2.6-4.95Z" />
        </svg>
      );
    case "file-text":
      return (
        <svg {...common}>
          <path d="M6 2.25h7.1L19.75 8.9v11.35A1.5 1.5 0 0 1 18.25 21.75H6a1.75 1.75 0 0 1-1.75-1.75V4A1.75 1.75 0 0 1 6 2.25Zm6.4 1.9V9.5h5.35L12.4 4.15ZM8 12.3a.9.9 0 0 0 0 1.8h8a.9.9 0 0 0 0-1.8H8Zm0 4a.9.9 0 0 0 0 1.8h8a.9.9 0 0 0 0-1.8H8Z" />
        </svg>
      );
    case "wallet":
      return (
        <svg {...common}>
          <path d="M4.1 4.1 17.8 2.3a1.8 1.8 0 0 1 2 1.55l.2 1.45H5.2A3.2 3.2 0 0 0 2 8.5v9.3A3.2 3.2 0 0 0 5.2 21h13.6a3.2 3.2 0 0 0 3.2-3.2V9.1a2.8 2.8 0 0 0-2.8-2.8H5.2c-.9 0-1.65.75-1.65 1.65s.75 1.65 1.65 1.65h16.8v8.2a3.2 3.2 0 0 1-3.2 3.2H5.2A3.2 3.2 0 0 1 2 17.8V7.25a3.2 3.2 0 0 1 2.1-3.15Zm12.4 8.15a1.55 1.55 0 1 0 0 3.1 1.55 1.55 0 0 0 0-3.1Z" />
        </svg>
      );
    case "layers":
      return (
        <svg {...common}>
          <path d="m11.15 2.65-8.2 4.1a1.4 1.4 0 0 0 0 2.5l8.2 4.1a1.9 1.9 0 0 0 1.7 0l8.2-4.1a1.4 1.4 0 0 0 0-2.5l-8.2-4.1a1.9 1.9 0 0 0-1.7 0ZM2.55 12.1l8.6 4.3a1.9 1.9 0 0 0 1.7 0l8.6-4.3 1.1 2.2-9.7 4.85a1.9 1.9 0 0 1-1.7 0l-9.7-4.85 1.1-2.2Zm0 5.2 8.6 4.3a1.9 1.9 0 0 0 1.7 0l8.6-4.3 1.1 2.2-9.7 4.85a1.9 1.9 0 0 1-1.7 0l-9.7-4.85 1.1-2.2Z" />
        </svg>
      );
  }
}
