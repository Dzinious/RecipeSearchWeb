import type {
  AdminLog,
  AdminUser,
  Difficulty,
  Ingredient,
  PreferenceType,
  Recipe,
  RecipeIngredient,
  RecipeTag,
  Review,
  SmartScaleDetails,
  SmartScaleSummary,
  StockItem,
  Tag,
  UserPreference,
} from "./types";

function toDifficulty(value: Difficulty | number | string): Difficulty {
  if (value === "Easy" || value === "Medium" || value === "Hard") {
    return value;
  }

  switch (Number(value)) {
    case 0:
      return "Easy";
    case 1:
      return "Medium";
    case 2:
      return "Hard";
    default:
      return "Easy";
  }
}

function toPreferenceType(value: PreferenceType | number | string): PreferenceType {
  if (value === "Like" || value === "Dislike") {
    return value;
  }

  return Number(value) === 1 ? "Dislike" : "Like";
}

function toUserRole(value: string | number): string {
  if (value === "Admin" || value === "User") {
    return value;
  }

  return Number(value) === 1 ? "Admin" : "User";
}

function ensureNumber(value: number | null | undefined, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function normalizeRecipeIngredient(ingredient: RecipeIngredient): RecipeIngredient {
  return {
    ...ingredient,
    recipeIngredientId: ingredient.recipeIngredientId ?? null,
    amount: ensureNumber(ingredient.amount),
  };
}

export function normalizeRecipe(recipe: Recipe): Recipe {
  return {
    ...recipe,
    recipeId: recipe.recipeId ?? null,
    imageUrl: recipe.imageUrl ?? "",
    ingredients: (recipe.ingredients ?? []).map(normalizeRecipeIngredient),
    difficulty: toDifficulty(recipe.difficulty),
    calories: ensureNumber(recipe.calories),
    proteins: ensureNumber(recipe.proteins),
    carbs: ensureNumber(recipe.carbs),
    fats: ensureNumber(recipe.fats),
    cookingMinutes: ensureNumber(recipe.cookingMinutes),
    reviewCount: recipe.reviewCount ?? 0,
    averageRating: recipe.averageRating ?? 0,
  };
}

export function normalizeRecipeTag(tag: RecipeTag): RecipeTag {
  return {
    ...tag,
    recipeTagId: ensureNumber(tag.recipeTagId),
    recipeId: ensureNumber(tag.recipeId),
    tagId: ensureNumber(tag.tagId),
    tagName: tag.tagName ?? "",
  };
}

export function normalizeTag(tag: Tag): Tag {
  return {
    ...tag,
    tagId: tag.tagId ?? null,
    name: tag.name ?? "",
  };
}

export function normalizeReview(review: Review): Review {
  return {
    ...review,
    reviewId: ensureNumber(review.reviewId),
    recipeId: ensureNumber(review.recipeId),
    userId: ensureNumber(review.userId),
    userName: review.userName ?? null,
    recipeName: review.recipeName ?? null,
    rating: ensureNumber(review.rating),
    comment: review.comment ?? "",
    createdAt: review.createdAt ?? "",
  };
}

export function normalizeUserPreference(preference: UserPreference): UserPreference {
  return {
    ...preference,
    userPreferencesId: ensureNumber(preference.userPreferencesId),
    userId: ensureNumber(preference.userId),
    tagId: ensureNumber(preference.tagId),
    tagName: preference.tagName ?? null,
    preferenceType: toPreferenceType(preference.preferenceType),
    markerColor: preference.markerColor ?? "#65743A",
  };
}

export function normalizeIngredient(ingredient: Ingredient): Ingredient {
  return {
    ...ingredient,
    ingredientId: ingredient.ingredientId ?? null,
    name: ingredient.name ?? "",
    description: ingredient.description ?? "",
  };
}

export function normalizeStockItem(item: StockItem): StockItem {
  return {
    ...item,
    stockItemId: ensureNumber(item.stockItemId),
    ingredientId: ensureNumber(item.ingredientId),
    ingredientName: item.ingredientName ?? "",
    currentWeight: ensureNumber(item.currentWeight),
    unit: item.unit ?? "g",
    lastMeasured: item.lastMeasured ?? "",
  };
}

export function normalizeSmartScaleSummary(scale: SmartScaleSummary): SmartScaleSummary {
  return {
    ...scale,
    smartScaleId: ensureNumber(scale.smartScaleId),
    name: scale.name ?? "",
    status: scale.status ?? "Offline",
    lastSync: scale.lastSync ?? "",
    trackedIngredientsCount: ensureNumber(scale.trackedIngredientsCount),
  };
}

export function normalizeSmartScaleDetails(scale: SmartScaleDetails): SmartScaleDetails {
  return {
    ...scale,
    smartScaleId: ensureNumber(scale.smartScaleId),
    name: scale.name ?? "",
    status: scale.status ?? "Offline",
    lastSync: scale.lastSync ?? "",
    stockItems: (scale.stockItems ?? []).map(normalizeStockItem),
  };
}

export function normalizeAdminUser(user: AdminUser): AdminUser {
  return {
    ...user,
    username: user.username ?? "",
    email: user.email ?? "",
    role: toUserRole(user.role),
  };
}

export function normalizeAdminLog(log: AdminLog): AdminLog {
  return {
    ...log,
    adminActivityLogId: ensureNumber(log.adminActivityLogId),
    userId: ensureNumber(log.userId),
    actionType: log.actionType ?? "",
    details: log.details ?? "",
    timestamp: log.timestamp ?? "",
  };
}
