import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPercentage } from "@/lib/formatters";
import type { Unit } from "@/types/database";

interface UnitCardProps {
  unit: Unit & { outstanding_cents: number };
  formatBalance: string;
}

export function UnitCard({ unit, formatBalance }: UnitCardProps) {
  return (
    <Link href={`/units/${unit.id}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">{unit.unit_number}</CardTitle>
            <Badge variant="outline">
              PQ: {formatPercentage(Number(unit.pq_value))}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p className="text-muted-foreground">
            {unit.owner_name || "No owner"}
          </p>
          <p className="text-muted-foreground">
            {unit.floor_area_m2} m&sup2;
          </p>
          <p
            className={`font-medium ${unit.outstanding_cents > 0 ? "text-destructive" : "text-green-600"}`}
          >
            {unit.outstanding_cents > 0
              ? `Outstanding: ${formatBalance}`
              : "Paid up"}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
