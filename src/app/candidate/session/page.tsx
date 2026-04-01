"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { insforge } from "@/lib/insforge";

export default function SessionsListPage() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<
    { id: string; title: string; description?: string; created_at: string }[] | null
  >(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await insforge.database
        .from("interview_sessions")
        .select("*")
        .eq("is_active", true)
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
      <div className="mb-10 pb-8 border-b border-[#1c1c1c]">
        <p className="text-xs font-mono text-[#333] uppercase tracking-widest mb-2">Candidate</p>
        <h1 className="text-4xl font-extrabold text-[#f2f2f2]">Interviews</h1>
        <p className="text-sm text-[#444] mt-2">Pick a session — AI feedback after every submission.</p>
      </div>

      {sessions && sessions.length > 0 ? (
        <div className="space-y-2">
          {sessions.map((s) => (
            <Link
              key={s.id}
              href={`/candidate/session/${s.id}`}
              className="flex items-center justify-between p-5 border border-[#1c1c1c] rounded hover:border-[#2a2a2a] hover:bg-[#141414] transition-all group"
            >
              <div>
                <h3 className="font-semibold text-[#f2f2f2] mb-1">{s.title}</h3>
                {s.description && <p className="text-xs text-[#444] mb-2">{s.description}</p>}
                <p className="text-xs text-[#333] font-mono">
                  {formatDistanceToNow(new Date(s.created_at), { addSuffix: true })}
                </p>
              </div>
              <ArrowUpRight className="w-5 h-5 text-[#2a2a2a] group-hover:text-[#c6ff4e] transition-colors shrink-0 ml-4" />
            </Link>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center border border-[#1c1c1c] rounded">
          <p className="text-sm text-[#333] mb-1">No sessions available</p>
          <p className="text-xs text-[#222]">Check back soon.</p>
        </div>
      )}
    </div>
  );
}
