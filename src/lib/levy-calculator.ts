export interface LevyConfig {
  levy_type: "fixed" | "pq_based";
  total_budget: number | null; // in cents
  fixed_amount: number | null; // in cents
}

export interface Unit {
  id: string;
  unit_number: string;
  pq_value: number;
}

export function calculateUnitLevy(config: LevyConfig, unit: Unit): number {
  if (config.levy_type === "fixed") {
    return config.fixed_amount!;
  }
  // PQ-based: total_budget * unit.pq_value, rounded to nearest cent
  return Math.round(config.total_budget! * unit.pq_value);
}

export function calculateAllUnitLevies(
  config: LevyConfig,
  units: Unit[]
): Map<string, number> {
  const levies = new Map<string, number>();
  for (const unit of units) {
    levies.set(unit.id, calculateUnitLevy(config, unit));
  }
  return levies;
}
