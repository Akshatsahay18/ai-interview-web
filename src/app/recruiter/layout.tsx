import AuthGuard from "@/components/auth/AuthGuard";

export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  return <AuthGuard requiredRole="recruiter">{children}</AuthGuard>;
}
