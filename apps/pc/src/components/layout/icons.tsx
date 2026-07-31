import type { SVGProps } from 'react';

export type LucideIcon = React.ComponentType<SVGProps<SVGSVGElement>>;

function createIcon(path: string) {
  return function Icon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        <path d={path} />
      </svg>
    );
  };
}

export const SparklesIcon = createIcon('M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .962 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .962L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.962 0z');

export const HexagonIcon = createIcon('M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z');

export const BookOpenIcon = createIcon('M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zm20 0h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z');

export const BrainIcon = createIcon('M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2zm5 0A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2z');

export const DatabaseIcon = createIcon('M12 2c-5.5 0-10 1.5-10 4s4.5 4 10 4 10-1.5 10-4-4.5-4-10-4zm0 12c-5.5 0-10-1.5-10-4v6c0 2.5 4.5 4 10 4s10-1.5 10-4v-6c0 2.5-4.5 4-10 4z');

export const SettingsIcon = createIcon('M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z');

export const LockIcon = createIcon('M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z M7 11V7a5 5 0 0 1 10 0v4');

export const UnlockIcon = createIcon('M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z M7 11V7a5 5 0 0 1 9.9-1');

export const PanelLeftIcon = createIcon('M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm5 0v16');

export const ChevronLeftIcon = createIcon('M15 18l-6-6 6-6');
export const ChevronRightIcon = createIcon('M9 18l6-6-6-6');
export const ChevronDownIcon = createIcon('M6 9l6 6 6-6');
export const ChevronUpIcon = createIcon('M18 15l-6-6-6 6');

export const TrashIcon = createIcon('M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2');

export const ClockIcon = createIcon('M12 6v6l4 2m6-2A10 10 0 1 1 2 12a10 10 0 0 1 20 0z');

export const Share2Icon = createIcon('M18 16.08a2.9 2.9 0 0 0-1.96.77L8.91 12.7A2.9 2.9 0 0 0 9 12a2.9 2.9 0 0 0-.09-.7l7.05-4.11A2.9 2.9 0 0 0 18 7.92a3 3 0 1 0-3-3 2.9 2.9 0 0 0 .09.7L8.04 9.73a2.9 2.9 0 0 0-1.96-.77 3 3 0 1 0 0 6 2.9 2.9 0 0 0 1.96-.77l7.05 4.11a2.9 2.9 0 0 0-.09.7 3 3 0 1 0 3-3z');
export const MessageSquareIcon = createIcon('M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z');
export const HomeIcon = createIcon('M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z');
export const StarIcon = createIcon('M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z');

export const CompassIcon = createIcon('M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20zm0-14a4 4 0 0 0-4 4 4 4 0 0 0 4 4 4 4 0 0 0 4-4 4 4 0 0 0-4-4zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z');

export const HeartPulseIcon = createIcon('M3.5 13a2.5 2.5 0 0 0 2.5 2.5h1.5l2 3 2-3h2.5a2.5 2.5 0 0 0 0-5h-1.5l-2-3-2 3H6A2.5 2.5 0 0 0 3.5 13z');

export const MountainIcon = createIcon('M8 3l4 8 5-5 5 15H2L8 3z');

export const BagIcon = createIcon('M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5');

export const BookMarkedIcon = createIcon('M19 21V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v16l7-3 7 3z M12 3v18 M12 8l3 0 M12 12l3 0');

export const CloseIcon = createIcon('M18 6L6 18M6 6l12 12');

export const MergeIcon = createIcon('M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3');

export const DownloadIcon = createIcon('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3');

export const UploadIcon = createIcon('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M17 8l-5-5-5 5 M12 3v12');

export const HeartIcon = createIcon('M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7Z');

export const HistoryIcon = createIcon('M3 12a9 9 0 1 1 9 9M12 7v5l4 2');

export const SaveIcon = createIcon('M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10.2zM12 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6z');

export const RefreshIcon = createIcon('M23 4v6h-6M1 20v-6h6m13-4a10 10 0 0 1-19.15 2.85M6.8 17.6A10 10 0 0 1 22.7 11');
