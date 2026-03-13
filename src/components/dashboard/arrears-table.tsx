import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatZAR } from "@/lib/formatters";

interface ArrearsTableProps {
  units: {
    unit_number: string;
    owner_name: string;
    outstanding_cents: number;
  }[];
}

export function ArrearsTable({ units }: ArrearsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Units in Arrears</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Unit</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead className="text-right">Outstanding</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {units.map((unit) => (
              <TableRow key={unit.unit_number}>
                <TableCell className="font-medium">
                  {unit.unit_number}
                </TableCell>
                <TableCell>{unit.owner_name}</TableCell>
                <TableCell className="text-right text-destructive font-medium">
                  {formatZAR(unit.outstanding_cents)}
                </TableCell>
              </TableRow>
            ))}
            {units.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="text-center text-muted-foreground"
                >
                  All units are paid up
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
