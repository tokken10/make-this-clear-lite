import { createContext, useContext } from 'react';

interface SidebarContextValue {
  isSidebarOpen: boolean;
  isSidebarCollapsed: boolean;
  dismissSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextValue | undefined>(
  undefined,
);

interface SidebarProviderProps {
  value: SidebarContextValue;
  children: React.ReactNode;
}

export const SidebarProvider = ({ value, children }: SidebarProviderProps) => (
  <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    return {
      isSidebarOpen: false,
      isSidebarCollapsed: true,
      dismissSidebar: () => {},
    } satisfies SidebarContextValue;
  }

  return context;
};
