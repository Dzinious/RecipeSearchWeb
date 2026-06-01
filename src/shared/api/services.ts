import { apiClient, withAuth } from "./client";
import {
  normalizeAdminLog,
  normalizeAdminUser,
  normalizeIngredient,
  normalizeRecipe,
  normalizeRecipeTag,
  normalizeReview,
  normalizeSmartScaleDetails,
  normalizeSmartScaleSummary,
  normalizeTag,
  normalizeUserPreference,
} from "./normalize";
import type {
  AdminLog,
  AdminUser,
  AuthResponse,
  Ingredient,
  Recipe,
  RecipeTag,
  Review,
  SmartScaleDetails,
  SmartScaleSummary,
  Tag,
  UserPreference,
} from "./types";

export const authApi = {
  async login(email: string, password: string) {
    const { data } = await apiClient.post<AuthResponse>("api/Auth/login", { email, password });
    return data;
  },
  async register(username: string, email: string, password: string) {
    const { data } = await apiClient.post<AuthResponse>("api/Auth/register", { username, email, password });
    return data;
  },
};

export const recipesApi = {
  async getAll() {
    const { data } = await apiClient.get<Recipe[]>("api/Recipe");
    return data.map(normalizeRecipe);
  },
  async create(
    token: string,
    payload: {
      title: string;
      imageUrl: string;
      description: string;
      instructions: string;
      difficulty: number;
      calories: number;
      proteins: number;
      carbs: number;
      fats: number;
      cookingMinutes: number;
    },
  ) {
    const { data } = await apiClient.post<Recipe>("api/Recipe", payload, {
      headers: withAuth(token),
    });
    return normalizeRecipe(data);
  },
  async getRandom() {
    const { data } = await apiClient.get<Recipe>("api/Recipe/random");
    return normalizeRecipe(data);
  },
  async search(keyword: string) {
    const { data } = await apiClient.get<Recipe[]>("api/Recipe/search", { params: { keyword } });
    return data.map(normalizeRecipe);
  },
  async getByTag(tagId: number) {
    const { data } = await apiClient.get<Recipe[]>(`api/Recipe/by-tag/${tagId}`);
    return data.map(normalizeRecipe);
  },
  async getByDifficulty(difficulty: number) {
    const { data } = await apiClient.get<Recipe[]>(`api/Recipe/difficulty/${difficulty}`);
    return data.map(normalizeRecipe);
  },
  async getOne(recipeId: number) {
    const { data } = await apiClient.get<Recipe>(`api/Recipe/${recipeId}`);
    return normalizeRecipe(data);
  },
  async getTags(recipeId: number) {
    const { data } = await apiClient.get<RecipeTag[]>(`api/Recipe/${recipeId}/tags`);
    return data.map(normalizeRecipeTag);
  },
  async getIngredients(recipeId: number) {
    const { data } = await apiClient.get<Recipe["ingredients"]>(`api/Recipe/${recipeId}/ingredients`);
    return data.map((ingredient) => ({
      ...ingredient,
      recipeIngredientId: ingredient.recipeIngredientId ?? null,
      amount: Number(ingredient.amount ?? 0),
    }));
  },
  async addIngredient(token: string, recipeId: number, payload: { ingredientId: number; amount: number; unit: string }) {
    await apiClient.post(`api/Recipe/${recipeId}/ingredients`, payload, {
      headers: withAuth(token),
    });
  },
  async addTag(token: string, recipeId: number, tagId: number) {
    await apiClient.post(`api/Recipe/${recipeId}/tags/${tagId}`, undefined, {
      headers: withAuth(token),
    });
  },
  async delete(token: string, recipeId: number) {
    await apiClient.delete(`api/Recipe/${recipeId}`, { headers: withAuth(token) });
  },
};

export const reviewsApi = {
  async getByRecipe(recipeId: number) {
    const { data } = await apiClient.get<Review[]>(`api/Review/recipe/${recipeId}`);
    return data.map(normalizeReview);
  },
  async create(token: string, recipeId: number, payload: { userId: number; rating: number; comment: string }) {
    const { data } = await apiClient.post<Review>(`api/Review/recipe/${recipeId}`, payload, {
      headers: withAuth(token),
    });
    return normalizeReview(data);
  },
};

export const tagsApi = {
  async getAll() {
    const { data } = await apiClient.get<Tag[]>("api/Tag");
    return data.map(normalizeTag);
  },
  async create(token: string, name: string) {
    const { data } = await apiClient.post<Tag>("api/Tag", JSON.stringify(name), {
      headers: { ...withAuth(token), "Content-Type": "application/json" },
    });
    return normalizeTag(data);
  },
  async delete(token: string, tagId: number) {
    await apiClient.delete(`api/Tag/${tagId}`, { headers: withAuth(token) });
  },
};

export const preferencesApi = {
  async getMine(token: string) {
    const { data } = await apiClient.get<UserPreference[]>("api/UserPreference", { headers: withAuth(token) });
    return data.map(normalizeUserPreference);
  },
  async create(token: string, payload: { tagId: number; preferenceType: number; markerColor: string }) {
    const { data } = await apiClient.post<UserPreference>("api/UserPreference", payload, {
      headers: withAuth(token),
    });
    return normalizeUserPreference(data);
  },
  async delete(token: string, preferenceId: number) {
    await apiClient.delete(`api/UserPreference/${preferenceId}`, { headers: withAuth(token) });
  },
};

export const ingredientsApi = {
  async getAll() {
    const { data } = await apiClient.get<Ingredient[]>("api/Ingredient");
    return data.map(normalizeIngredient);
  },
  async create(token: string, payload: { name: string; description: string }) {
    const { data } = await apiClient.post<Ingredient>("api/Ingredient", payload, {
      headers: withAuth(token),
    });
    return normalizeIngredient(data);
  },
  async delete(token: string, ingredientId: number) {
    await apiClient.delete(`api/Ingredient/${ingredientId}`, { headers: withAuth(token) });
  },
};

export const smartScaleApi = {
  async getAll(token: string) {
    const { data } = await apiClient.get<SmartScaleSummary[]>("api/SmartScale", { headers: withAuth(token) });
    return data.map(normalizeSmartScaleSummary);
  },
  async getDetails(token: string, scaleId: number) {
    const { data } = await apiClient.get<SmartScaleDetails>(`api/SmartScale/${scaleId}`, {
      headers: withAuth(token),
    });
    return normalizeSmartScaleDetails(data);
  },
};

export const usersApi = {
  async getAll(token: string) {
    const { data } = await apiClient.get<AdminUser[]>("api/User", { headers: withAuth(token) });
    return data.map(normalizeAdminUser);
  },
};

export const adminLogsApi = {
  async getAll(token: string) {
    const { data } = await apiClient.get<AdminLog[]>("api/AdminLog", { headers: withAuth(token) });
    return data.map(normalizeAdminLog);
  },
};
