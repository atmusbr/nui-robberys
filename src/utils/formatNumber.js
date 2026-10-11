const numberFormatter = new Intl.NumberFormat("pt-BR");
const weightFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

export const formatNumber = (value) => numberFormatter.format(value);
export const formatWeight = (value) => weightFormatter.format(value);
