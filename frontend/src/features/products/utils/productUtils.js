export const getProductRating = (product) => {
  const rating = Number(product.rating);

  return Number.isFinite(rating) ? rating : 0;
};

export const getProductAvailability = (product) => {
  if (typeof product.available === "boolean") {
    return product.available;
  }

  if (typeof product.isAvailable === "boolean") {
    return product.isAvailable;
  }

  return true;
};

export const getProductPopularity = (product) => {
  const popularity = Number(product.popularity ?? product.sales ?? 0);

  return Number.isFinite(popularity) ? popularity : 0;
};
