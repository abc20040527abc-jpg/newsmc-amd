export const calculateEma = (values: number[], length: number) => {
  if (values.length === 0) return 0;
  const multiplier = 2 / (length + 1);
  return values.reduce((previous, value, index) => (index === 0 ? value : value * multiplier + previous * (1 - multiplier)), values[0]);
};

export const emaSlope = (values: number[], length: number) => {
  if (values.length < length + 5) return "flat" as const;
  const current = calculateEma(values, length);
  const previous = calculateEma(values.slice(0, -5), length);
  const change = ((current - previous) / previous) * 100;
  if (change > 0.05) return "rising" as const;
  if (change < -0.05) return "falling" as const;
  return "flat" as const;
};
