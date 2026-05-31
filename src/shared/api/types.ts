export type Difficulty = "Easy" | "Medium" | "Hard";
export type PreferenceType = "Like" | "Dislike";

export type RecipeIngredient = {
  recipeIngredientId: number | null;
  recipeId: number;
  ingredientId: number;
  ingredientName: string;
  amount: number;
  unit: string;
};

export type Recipe = {
  recipeId: number | null;
  title: string;
  imageUrl: string;
  description: string;
  instructions: string;
  ingredients: RecipeIngredient[];
  difficulty: Difficulty | number;
  calories: number;
  proteins: number;
  carbs: number;
  fats: number;
  cookingMinutes: number;
  createdAt?: string;
  updatedAt?: string;
  reviewCount?: number;
  averageRating?: number;
};

export type RecipeTag = {
  recipeTagId: number;
  recipeId: number;
  tagId: number;
  tagName: string;
};

export type Tag = {
  tagId: number | null;
  name: string;
};

export type Review = {
  reviewId: number;
  recipeId: number;
  recipeName?: string | null;
  userId: number;
  userName?: string | null;
  rating: number;
  comment: string;
  createdAt: string;
};

export type UserPreference = {
  userPreferencesId: number;
  userId: number;
  tagId: number;
  tagName?: string | null;
  preferenceType: PreferenceType | number;
  markerColor: string;
};

export type Ingredient = {
  ingredientId: number | null;
  name: string;
  description: string;
};

export type SmartScaleSummary = {
  smartScaleId: number;
  name: string;
  status: string;
  lastSync: string;
  trackedIngredientsCount: number;
};

export type StockItem = {
  stockItemId: number;
  ingredientId: number;
  ingredientName: string;
  currentWeight: number;
  unit: string;
  lastMeasured: string;
};

export type SmartScaleDetails = {
  smartScaleId: number;
  name: string;
  status: string;
  lastSync: string;
  stockItems: StockItem[];
};

export type AdminUser = {
  username: string;
  email: string;
  role: string | number;
};

export type AdminLog = {
  adminActivityLogId: number;
  userId: number;
  actionType: string;
  details: string;
  timestamp: string;
};

export type AuthResponse = {
  token: string;
  errors?: string[];
};
