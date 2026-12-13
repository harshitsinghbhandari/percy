"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type MapRow = { name: string; taught: number; tested: number };

/** Exam map: share of slides (taught) vs share of exam marks (tested), per topic. */
export function ExamMapChart({ rows }: { rows: MapRow[] }) {
  const data = rows.map((r) => ({ name: r.name, taught: Math.round(r.taught * 1000) / 10, tested: Math.round(r.tested * 1000) / 10 }));
  return (
    <div className="w-full" style={{ height: Math.max(260, rows.length * 44 + 60) }} data-testid="exam-map">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 8, bottom: 8 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="0" />
          <XAxis type="number" unit="%" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis
            type="category"
            dataKey="name"
            width={150}
            tick={{ fill: "var(--foreground)", fontSize: 13 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            contentStyle={{ background: "var(--card)", border: "2px solid var(--border)", borderRadius: 14, color: "var(--foreground)" }}
            formatter={(v, n) => [`${v}%`, n === "taught" ? "Taught (share of slides)" : "Tested (share of marks)"]}
          />
          <Legend
            formatter={(v) => (
              <span className="text-sm text-foreground">{v === "taught" ? "Taught: share of slides" : "Tested: share of exam marks"}</span>
            )}
          />
          <Bar dataKey="taught" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={14} isAnimationActive={false} />
          <Bar dataKey="tested" fill="var(--tested)" radius={[0, 4, 4, 0]} maxBarSize={14} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
