import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { recipesApi, reviewsApi, smartScaleApi } from "../shared/api/services";
import { toAbsoluteImageUrl } from "../shared/api/client";
import { SectionHeading } from "../shared/components/SectionHeading";
import { useAuth } from "../shared/auth/AuthContext";
import { useLocale } from "../shared/hooks/useLocale";

export function RecipeDetailsPage() {
  const { recipeId } = useParams();
  const { t } = useTranslation();
  const { session } = useAuth();
  const { formatDateTime } = useLocale();
  const parsedRecipeId = Number(recipeId);
  const [showFullInstructions, setShowFullInstructions] = useState(false);

  const recipeQuery = useQuery({
    queryKey: ["recipe", parsedRecipeId],
    queryFn: () => recipesApi.getOne(parsedRecipeId),
    enabled: Number.isFinite(parsedRecipeId),
  });
  const reviewsQuery = useQuery({
    queryKey: ["reviews", parsedRecipeId],
    queryFn: () => reviewsApi.getByRecipe(parsedRecipeId),
    enabled: Number.isFinite(parsedRecipeId),
  });
  const scalesQuery = useQuery({
    queryKey: ["scales", session?.token],
    queryFn: () => smartScaleApi.getAll(session!.token),
    enabled: Boolean(session?.token),
  });
  const scaleDetailsQuery = useQuery({
    queryKey: ["scales", "details", session?.token, scalesQuery.data?.[0]?.smartScaleId],
    queryFn: () => smartScaleApi.getDetails(session!.token, scalesQuery.data![0]!.smartScaleId),
    enabled: Boolean(session?.token && scalesQuery.data?.[0]?.smartScaleId),
  });

  const trackedIngredients = useMemo(() => {
    const recipe = recipeQuery.data;
    const stockItems = scaleDetailsQuery.data?.stockItems ?? [];
    if (!recipe) return [];
    return stockItems.filter((stockItem) =>
      recipe.ingredients.some((ingredient) => ingredient.ingredientId === stockItem.ingredientId),
    );
  }, [recipeQuery.data, scaleDetailsQuery.data]);

  if (!recipeQuery.data) {
    return <p>{t("recipe.missing")}</p>;
  }

  const recipe = recipeQuery.data;

  return (
    <div className="page">
      <article className="card detail-hero">
        {recipe.imageUrl ? <img src={toAbsoluteImageUrl(recipe.imageUrl)} alt={recipe.title} className="detail-hero__image" /> : null}
        <div className="detail-hero__body">
          <h2>{recipe.title}</h2>
          <p>{recipe.description}</p>
          <div className="pill-row">
            <span className="pill">{String(recipe.difficulty)}</span>
            <span className="pill">{recipe.cookingMinutes} min</span>
            <span className="pill">{recipe.averageRating?.toFixed(1) ?? "0.0"}/5</span>
          </div>
        </div>
      </article>

      <section className="detail-grid">
        <div className="card">
          <SectionHeading title={t("recipe.ingredients")} />
          <ul className="list">
            {recipe.ingredients.map((ingredient) => (
              <li key={ingredient.recipeIngredientId ?? `${ingredient.ingredientId}-${ingredient.ingredientName}`}>
                <strong>{ingredient.ingredientName}</strong> — {ingredient.amount} {ingredient.unit}
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <SectionHeading title={t("recipe.iotStatus")} />
          {trackedIngredients.length === 0 ? (
            <p className="muted">{t("common.noData")}</p>
          ) : (
            <ul className="list">
              {trackedIngredients.map((item) => (
                <li key={item.stockItemId}>
                  <strong>{item.ingredientName}</strong> — {item.currentWeight} {item.unit}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card">
        <SectionHeading title={t("recipe.instructions")} />
        <p>{showFullInstructions ? recipe.instructions : `${recipe.instructions.slice(0, 260)}...`}</p>
        <button className="button button-secondary" onClick={() => setShowFullInstructions((value) => !value)}>
          {showFullInstructions ? "Collapse" : "Expand"}
        </button>
      </section>

      <section className="card">
        <SectionHeading title={t("recipe.reviews")} />
        <ul className="list">
          {reviewsQuery.data?.map((review) => (
            <li key={review.reviewId}>
              <strong>{review.userName ?? "Anonymous"}</strong> — {review.rating}/5
              <div className="muted">{formatDateTime(review.createdAt)}</div>
              <div>{review.comment}</div>
            </li>
          )) ?? []}
        </ul>
      </section>
    </div>
  );
}
