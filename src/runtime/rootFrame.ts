import { createContext } from 'react';

/** Frame absolut video, dibagikan oleh WorkbenchRoot ke semua komponen di dalamnya. */
export const RootFrameContext = createContext<number | null>(null);
