import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { preferencesApi, recipesApi, smartScaleApi } from "../shared/api/services";
import { RecipeCard } from "../shared/components/RecipeCard";
import { SectionHeading } from "../shared/components/SectionHeading";
import { useAuth } from "../shared/auth/AuthContext";
import { aggregateStockItems, getPreferenceColor } from "../shared/presentation/recipeDecorations";

export function HomePage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const allRecipes = useQuery({ queryKey: ["recipes"], queryFn: recipesApi.getAll });
  const randomRecipe = useQuery({ queryKey: ["recipes", "random"], queryFn: recipesApi.getRandom });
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
  const recipeTagsQuery = useQuery({
    queryKey: ["home-recipe-tags", (allRecipes.data ?? []).map((recipe) => recipe.recipeId).join(","), randomRecipe.data?.recipeId],
    queryFn: async () => {
      const recipes = [...(allRecipes.data ?? []), ...(randomRecipe.data ? [randomRecipe.data] : [])].filter(
        (recipe, index, array) => recipe.recipeId && array.findIndex((candidate) => candidate.recipeId === recipe.recipeId) === index,
      );
      const entries = await Promise.all(
        recipes.map(async (recipe) => [recipe.recipeId!, await recipesApi.getTags(recipe.recipeId!)] as const),
      );
      return Object.fromEntries(entries);
    },
    enabled: Boolean((allRecipes.data?.length ?? 0) || randomRecipe.data?.recipeId),
  });

  if (allRecipes.isError || randomRecipe.isError) {
    return <p>{t("common.error")}</p>;
  }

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
      <section className="hero">
        <SectionHeading title={t("home.title")} subtitle={t("home.subtitle")} />
      </section>

      <section>
        <div className="section-row">
          <SectionHeading title={t("home.featured")} />
          <button className="button" onClick={() => void randomRecipe.refetch()}>
            {t("home.refreshRandom")}
          </button>
        </div>
        {randomRecipe.isLoading ? <p>{t("common.loading")}</p> : null}
        {randomRecipe.data ? (
          <RecipeCard
            recipe={randomRecipe.data}
            {...getCardDecorations(
              randomRecipe.data.recipeId,
              randomRecipe.data.ingredients.map((ingredient) => ingredient.ingredientId),
            )}
          />
        ) : null}
      </section>

      <section>
        <SectionHeading title={t("home.latest")} />
        {allRecipes.isLoading ? <p>{t("common.loading")}</p> : null}
        <div className="grid">
          {allRecipes.data?.map((recipe) => (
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
      </section>
    </div>
  );
}
