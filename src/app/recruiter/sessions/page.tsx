"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ArrowUpRight } from "lucide-react";
import Badge from "@/components/ui/Badge";
import { formatDistanceToNow } from "date-fns";
import { insforge } from "@/lib/insforge";

export default function RecruiterSessionsPage() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<
    { id: string; title: string; description?: string; is_active: boolean; created_at: string }[] | null
  >(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: authData } = await insforge.auth.getCurrentUser();
      if (!authData.user || cancelled) {
        setLoading(false);
        return;
      }
      const { data } = await insforge.database
        .from("interview_sessions")
        .select("*")
        .eq("recruiter_id", authData.user.id)
        .order("created_at", { ascending: false });
      if (!cancelled) {
        setSessions(data as typeof sessions);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <div className="w-5 h-5 border-2 border-[#222] border-t-[#c6ff4e] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-start justify-between mb-10 pb-8 border-b border-[#1c1c1c]">
        <div>
          <p className="text-xs font-mono text-[#333] uppercase tracking-widest mb-2">Recruiter</p>
          <h1 className="text-4xl font-extrabold text-[#f2f2f2]">Sessions</h1>
        </div>
        <Link
          href="/recruiter/sessions/new"
          className="flex items-center gap-2 bg-[#c6ff4e] text-[#0e0e0e] font-bold text-xs px-4 py-2.5 rounded hover:bg-[#d4ff6e] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> New session
        </Link>
      </div>

      {sessions && sessions.length > 0 ? (
        <div className="space-y-2">
          {sessions.map((s) => (
            <Link
              key={s.id}
              href={`/recruiter/sessions/${s.id}`}
              className="flex items-center justify-between p-5 border border-[#1c1c1c] rounded hover:border-[#2a2a2a] hover:bg-[#141414] transition-all group"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-[#f2f2f2]">{s.title}</h3>
                  <Badge variant={s.is_active ? "success" : "muted"}>{s.is_active ? "active" : "closed"}</Badge>
                </div>
                {s.description && <p className="text-xs text-[#444] mb-1">{s.description}</p>}
                <p className="text-xs text-[#333] font-mono">
                  {formatDistanceToNow(new Date(s.created_at), { addSuffix: true })}
                </p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#2a2a2a] group-hover:text-[#c6ff4e] transition-colors shrink-0 ml-4" />
            </Link>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center border border-[#1c1c1c] rounded">
          <p className="text-sm text-[#333] mb-3">No sessions yet</p>
          <Link href="/recruiter/sessions/new" className="text-xs text-[#444] hover:text-[#c6ff4e] transition-colors">
            Create your first session →
          </Link>
        </div>
      )}
    </div>
  );
}
