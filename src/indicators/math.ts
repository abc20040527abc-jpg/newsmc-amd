export const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);

export const percentDistance = (from: number, to: number) => {
  if (!to) return 0;
  return Math.abs((from - to) / to) * 100;
};

export const roundPrice = (value: number) => Number(value.toFixed(value > 100 ? 1 : 4));
