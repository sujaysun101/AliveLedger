"use client";

import { createContext, useContext } from "react";
import type { SessionUser } from "@/lib/auth";

const WorkspaceUserContext = createContext<SessionUser | null>(null);

export function WorkspaceUserProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <WorkspaceUserContext.Provider value={user}>
      {children}
    </WorkspaceUserContext.Provider>
  );
}

export function useWorkspaceUser(): SessionUser {
  const user = useContext(WorkspaceUserContext);
  if (!user) {
    throw new Error("useWorkspaceUser must be used within WorkspaceUserProvider");
  }
  return user;
}
