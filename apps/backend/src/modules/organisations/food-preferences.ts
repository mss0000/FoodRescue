const FOOD_TYPES = ['VEG', 'NON_VEG'];
const FOOD_CATEGORIES = [
  'COOKED_MEALS',
  'BAKERY',
  'PRODUCE',
  'PACKAGED_GOODS',
  'DAIRY',
  'BEVERAGES',
];

type FoodPreferences = {
  acceptedFoodTypes?: string | null;
  acceptedFoodCategories?: string | null;
};

function parsePreference(value: string | null | undefined, defaults: string[]) {
  if (value == null) return defaults;
  return value.split(',').map((entry) => entry.trim().toUpperCase()).filter(Boolean);
}

export function organisationAcceptsFood(
  organisation: FoodPreferences,
  foodType: string,
  category: string,
) {
  const acceptedTypes = parsePreference(organisation.acceptedFoodTypes, FOOD_TYPES);
  const acceptedCategories = parsePreference(organisation.acceptedFoodCategories, FOOD_CATEGORIES);
  return acceptedTypes.includes(foodType.toUpperCase())
    && acceptedCategories.includes(category.toUpperCase());
}

export function requestMatchesFood(
  request: { inventoryItemId?: string | null; foodType?: string | null; category?: string | null },
  inventoryItemId: string,
  foodType: string,
  category: string,
) {
  return (!request.inventoryItemId || request.inventoryItemId === inventoryItemId)
    && (!request.foodType || request.foodType === foodType)
    && (!request.category || request.category === category);
}
