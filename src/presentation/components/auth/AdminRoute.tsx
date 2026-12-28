import { useSyncExternalStore, type ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { useServices } from "../../services";

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { session } = useServices();
  const token = useSyncExternalStore(session.subscribe, session.getToken);

  if (!token) return <Navigate to="/admin/login" replace />;

  return children;
}
