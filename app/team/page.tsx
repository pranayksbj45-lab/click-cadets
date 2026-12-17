"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function TeamPage() {
  const [team, setTeam] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getTeam() {
      const { data, error } = await supabase
        .from("team_members")
        .select("id, name, role")
        .eq("active", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error.message);
      } else {
        setTeam(data || []);
      }

      setLoading(false);
    }

    getTeam();
  }, []);

  return (
    <main className="min-h-screen bg-white text-slate-900 px-6 py-12">
      <div className="max-w-6xl mx-auto">
        <a href="/" className="text-blue-600 font-semibold">
          ← Back to Home
        </a>

        <h1 className="text-4xl font-bold text-center mt-10 mb-3">
          Our Team
        </h1>

        <p className="text-center text-slate-600 mb-10">
          Meet the creative minds behind Click Cadets.
        </p>

        {loading ? (
          <p className="text-center">Loading team members...</p>
        ) : team.length === 0 ? (
          <p className="text-center text-slate-500">
            Team members will be updated soon.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {team.map((member) => (
              <div
                key={member.id}
                className="bg-slate-50 rounded-2xl p-6 shadow text-center"
              >
                <h2 className="text-xl font-bold">{member.name}</h2>
                <p className="text-blue-600 mt-2">{member.role}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}