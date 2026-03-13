"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface CollectionChartProps {
  data: {
    month: string;
    raised: number;
    collected: number;
  }[];
}

function formatAmount(value: number) {
  return `R${value.toLocaleString("en-ZA")}`;
}

export function CollectionChart({ data }: CollectionChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Levies Raised vs Collected</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" className="text-xs" />
              <YAxis
                tickFormatter={formatAmount}
                className="text-xs"
                width={80}
              />
              <Tooltip
                formatter={(value) => formatAmount(Number(value))}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "var(--radius)",
                }}
              />
              <Legend />
              <Bar
                dataKey="raised"
                name="Raised"
                fill="hsl(var(--chart-1))"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="collected"
                name="Collected"
                fill="hsl(var(--chart-2))"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
