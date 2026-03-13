import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPercentage } from "@/lib/formatters";
import type { Unit } from "@/types/database";

interface PQSummaryProps {
  units: (Unit & { outstanding_cents: number })[];
}

export function PQSummary({ units }: PQSummaryProps) {
  if (units.length === 0) return null;

  const totalPQ = units.reduce((sum, u) => sum + Number(u.pq_value), 0);
  const isValid = Math.abs(totalPQ - 1) < 0.01;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">
            Participation Quota Distribution
          </CardTitle>
          <span
            className={`text-sm font-medium ${isValid ? "text-green-600" : "text-destructive"}`}
          >
            Total: {formatPercentage(totalPQ)}
            {!isValid && " (should be 100%)"}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex h-4 overflow-hidden rounded-full bg-muted">
          {units.map((unit, i) => {
            const colors = [
              "bg-chart-1",
              "bg-chart-2",
              "bg-chart-3",
              "bg-chart-4",
              "bg-chart-5",
            ];
            return (
              <div
                key={unit.id}
                className={`${colors[i % colors.length]} transition-all`}
                style={{ width: `${Number(unit.pq_value) * 100}%` }}
                title={`${unit.unit_number}: ${formatPercentage(Number(unit.pq_value))}`}
              />
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
          {units.map((unit, i) => {
            const colors = [
              "bg-chart-1",
              "bg-chart-2",
              "bg-chart-3",
              "bg-chart-4",
              "bg-chart-5",
            ];
            return (
              <div key={unit.id} className="flex items-center gap-1">
                <div
                  className={`h-2 w-2 rounded-full ${colors[i % colors.length]}`}
                />
                {unit.unit_number} ({formatPercentage(Number(unit.pq_value))})
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
