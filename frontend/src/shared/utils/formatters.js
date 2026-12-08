export const formatETB = (amount) =>
  new Intl.NumberFormat('am-ET', { style: 'currency', currency: 'ETB' }).format(amount);

export const formatCurrency = (amount, currency) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);

export const toEthiopianDate = (date) => {
  const ethYear = date.getFullYear() - 7;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${ethYear}/${month}/${day}`;
};
