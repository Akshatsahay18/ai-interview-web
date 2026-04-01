import AuthGuard from "@/components/auth/AuthGuard";

export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard requiredRole="candidate">{children}</AuthGuard>;
}
