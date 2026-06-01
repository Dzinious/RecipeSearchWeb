import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { Recipe } from "../shared/api/types";
import { preferencesApi, recipesApi, smartScaleApi, tagsApi } from "../shared/api/services";
import { RecipeCard } from "../shared/components/RecipeCard";
import { SectionHeading } from "../shared/components/SectionHeading";
import { useAuth } from "../shared/auth/AuthContext";
import { useLocale } from "../shared/hooks/useLocale";
import { localizeTag } from "../shared/localization/entityLocalization";
import { aggregateStockItems, getPreferenceColor } from "../shared/presentation/recipeDecorations";

export function BrowsePage() {
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const { sortText } = useLocale();
  const [search, setSearch] = useState("");
  const [selectedTagId, setSelectedTagId] = useState<number | "all">("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<number | "all">("all");

  const tagsQuery = useQuery({ queryKey: ["tags"], queryFn: tagsApi.getAll });
  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: recipesApi.getAll });
  const byTagQuery = useQuery({
    queryKey: ["recipes", "tag", selectedTagId],
    queryFn: () => recipesApi.getByTag(selectedTagId as number),
    enabled: selectedTagId !== "all",
  });
  const byDifficultyQuery = useQuery({
    queryKey: ["recipes", "difficulty", selectedDifficulty],
    queryFn: () => recipesApi.getByDifficulty(selectedDifficulty as number),
    enabled: selectedDifficulty !== "all",
  });

  const searchQuery = useQuery({
    queryKey: ["recipes", "search", search],
    queryFn: () => recipesApi.search(search),
    enabled: search.trim().length > 0,
  });
  const preferencesQuery = useQuery({
    queryKey: ["preferences", session?.token],
    queryFn: () => preferencesApi.getMine(session!.token),
    enabled: Boolean(session?.token),
  });
  const scalesQuery = useQuery({
    queryKey: ["scales", session?.token],
    queryFn: () => smartScaleApi.getAll(session!.token),
    enabled: Boolean(session?.token),
  });
  const scaleDetailsQuery = useQuery({
    queryKey: ["scale-details", session?.token, (scalesQuery.data ?? []).map((scale) => scale.smartScaleId).join(",")],
    queryFn: () =>
      Promise.all((scalesQuery.data ?? []).map((scale) => smartScaleApi.getDetails(session!.token, scale.smartScaleId))),
    enabled: Boolean(session?.token && scalesQuery.data?.length),
  });

  const recipes = useMemo(() => {
    let base: Recipe[] = recipesQuery.data ?? [];

    if (selectedTagId !== "all") {
      const byTag = byTagQuery.data ?? [];
      const visibleIds = new Set(byTag.map((recipe) => recipe.recipeId));
      base = base.filter((recipe) => visibleIds.has(recipe.recipeId));
    }

    if (selectedDifficulty !== "all") {
      const byDifficulty = byDifficultyQuery.data ?? [];
      const visibleIds = new Set(byDifficulty.map((recipe) => recipe.recipeId));
      base = base.filter((recipe) => visibleIds.has(recipe.recipeId));
    }

    if (!search.trim()) {
      return base;
    }

    const searched = searchQuery.data ?? [];
    if (selectedTagId === "all" && selectedDifficulty === "all") {
      return searched;
    }

    const visibleIds = new Set(base.map((recipe) => recipe.recipeId));
    return searched.filter((recipe) => visibleIds.has(recipe.recipeId));
  }, [selectedDifficulty, selectedTagId, recipesQuery.data, byTagQuery.data, byDifficultyQuery.data, searchQuery.data, search]);

  const hasError = tagsQuery.isError || recipesQuery.isError || byTagQuery.isError || byDifficultyQuery.isError || searchQuery.isError;
  const isLoading = recipesQuery.isLoading || byTagQuery.isLoading || byDifficultyQuery.isLoading || searchQuery.isLoading;
  const recipeTagsQuery = useQuery({
    queryKey: ["browse-recipe-tags", recipes.map((recipe) => recipe.recipeId).join(",")],
    queryFn: async () => {
      const entries = await Promise.all(
        recipes.filter((recipe) => recipe.recipeId).map(async (recipe) => [recipe.recipeId!, await recipesApi.getTags(recipe.recipeId!)] as const),
      );
      return Object.fromEntries(entries);
    },
    enabled: recipes.length > 0,
  });
  const sortedVisibleTags = useMemo(
    () => sortText(tagsQuery.data ?? [], (tag) => localizeTag(tag, i18n.language).name),
    [i18n.language, sortText, tagsQuery.data],
  );
  const preferences = preferencesQuery.data ?? [];
  const stockByIngredientId = aggregateStockItems(scaleDetailsQuery.data ?? []);
  const getCardDecorations = (recipeId: number | null, ingredientIds: number[]) => {
    const tags = recipeId ? recipeTagsQuery.data?.[recipeId] ?? [] : [];
    const preferenceMatches = tags
      .map((tag) => {
        const preference = preferences.find((item) => item.tagId === tag.tagId);
        if (!preference) return null;
        return { label: tag.tagName, color: getPreferenceColor(preference) };
      })
      .filter((item): item is { label: string; color: string } => Boolean(item));
    const iotCount = ingredientIds.filter((ingredientId) => stockByIngredientId.has(ingredientId)).length;
    return { preferenceMatches, iotCount };
  };

  return (
    <div className="page">
      <SectionHeading title={t("browse.title")} />

      <section className="card filter-bar">
        <label className="field">
          <span>{t("browse.searchLabel")}</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("browse.searchPlaceholder")} />
        </label>

        <label className="field">
          <span>{t("browse.tag")}</span>
          <select
            value={selectedTagId}
            onChange={(event) => setSelectedTagId(event.target.value === "all" ? "all" : Number(event.target.value))}
          >
            <option value="all">{t("browse.allTags")}</option>
            {sortedVisibleTags.map((tag) => {
              const localizedTag = localizeTag(tag, i18n.language);
              return (
              <option key={tag.tagId ?? tag.name} value={tag.tagId ?? 0}>
                {localizedTag.name}
              </option>
              );
            })}
          </select>
        </label>

        <label className="field">
          <span>{t("browse.difficulty")}</span>
          <select
            value={selectedDifficulty}
            onChange={(event) => setSelectedDifficulty(event.target.value === "all" ? "all" : Number(event.target.value))}
          >
            <option value="all">{t("browse.allDifficulties")}</option>
            <option value={0}>{t("admin.difficultyEasy")}</option>
            <option value={1}>{t("admin.difficultyMedium")}</option>
            <option value={2}>{t("admin.difficultyHard")}</option>
          </select>
        </label>
      </section>

      <SectionHeading title={t("browse.results")} />
      {hasError ? <p>{t("common.error")}</p> : null}
      {isLoading ? <p>{t("common.loading")}</p> : null}
      {!hasError && !isLoading && recipes.length === 0 ? <p className="muted">{t("browse.noResults")}</p> : null}
      <div className="grid">
        {recipes.map((recipe) => (
          <RecipeCard
            key={recipe.recipeId ?? recipe.title}
            recipe={recipe}
            {...getCardDecorations(
              recipe.recipeId,
              recipe.ingredients.map((ingredient) => ingredient.ingredientId),
            )}
          />
        ))}
      </div>
    </div>
  );
}
