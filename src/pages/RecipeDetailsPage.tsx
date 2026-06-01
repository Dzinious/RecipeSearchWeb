import { useState } from "react";
import type { FormEvent } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { preferencesApi, recipesApi, reviewsApi, smartScaleApi } from "../shared/api/services";
import { toAbsoluteImageUrl } from "../shared/api/client";
import { SectionHeading } from "../shared/components/SectionHeading";
import { useAuth } from "../shared/auth/AuthContext";
import { useLocale } from "../shared/hooks/useLocale";
import { localizeRecipe, localizeRecipeTag, localizeReview, localizeSmartScaleDetails } from "../shared/localization/entityLocalization";
import { aggregateStockItems, getPreferenceColor } from "../shared/presentation/recipeDecorations";

export function RecipeDetailsPage() {
  const { recipeId } = useParams();
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const { formatDateTime } = useLocale();
  const queryClient = useQueryClient();
  const parsedRecipeId = Number(recipeId);
  const [showFullInstructions, setShowFullInstructions] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });

  const recipeQuery = useQuery({
    queryKey: ["recipe", parsedRecipeId],
    queryFn: () => recipesApi.getOne(parsedRecipeId),
    enabled: Number.isFinite(parsedRecipeId),
  });
  const tagsQuery = useQuery({
    queryKey: ["recipe-tags", parsedRecipeId],
    queryFn: () => recipesApi.getTags(parsedRecipeId),
    enabled: Number.isFinite(parsedRecipeId),
  });
  const reviewsQuery = useQuery({
    queryKey: ["reviews", parsedRecipeId],
    queryFn: () => reviewsApi.getByRecipe(parsedRecipeId),
    enabled: Number.isFinite(parsedRecipeId),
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
    queryKey: ["scales", "details", session?.token, (scalesQuery.data ?? []).map((scale) => scale.smartScaleId).join(",")],
    queryFn: () =>
      Promise.all((scalesQuery.data ?? []).map((scale) => smartScaleApi.getDetails(session!.token, scale.smartScaleId))),
    enabled: Boolean(session?.token && scalesQuery.data?.length),
  });

  const createReviewMutation = useMutation({
    mutationFn: () =>
      reviewsApi.create(session!.token, parsedRecipeId, {
        userId: session!.userId ?? 0,
        rating: reviewForm.rating,
        comment: reviewForm.comment.trim(),
      }),
    onSuccess: () => {
      setReviewForm({ rating: 5, comment: "" });
      void queryClient.invalidateQueries({ queryKey: ["reviews", parsedRecipeId] });
      void queryClient.invalidateQueries({ queryKey: ["recipe", parsedRecipeId] });
      void queryClient.invalidateQueries({ queryKey: ["recipes"] });
      void queryClient.invalidateQueries({ queryKey: ["recipes", "random"] });
    },
  });

  const handleSubmitReview = (event: FormEvent) => {
    event.preventDefault();
    if (!reviewForm.comment.trim()) return;
    createReviewMutation.mutate();
  };

  if (recipeQuery.isLoading) {
    return <p>{t("common.loading")}</p>;
  }

  if (recipeQuery.isError || tagsQuery.isError || reviewsQuery.isError) {
    return <p>{t("common.error")}</p>;
  }

  if (!recipeQuery.data) {
    return <p>{t("recipe.missing")}</p>;
  }

  const recipe = localizeRecipe(recipeQuery.data, i18n.language);
  const localizedTags = (tagsQuery.data ?? []).map((tag) => localizeRecipeTag(tag, i18n.language));
  const localizedReviews = (reviewsQuery.data ?? []).map((review) => localizeReview(review, i18n.language));
  const localizedScaleDetails = (scaleDetailsQuery.data ?? []).map((scale) => localizeSmartScaleDetails(scale, i18n.language));
  const trackedByIngredientId = aggregateStockItems(localizedScaleDetails);
  const localizedTrackedIngredients = [...trackedByIngredientId.values()].filter((stockItem) =>
    recipe.ingredients.some((ingredient) => ingredient.ingredientId === stockItem.ingredientId),
  );
  const preferenceMatches = localizedTags
    .map((tag) => {
      const preference = (preferencesQuery.data ?? []).find((item) => item.tagId === tag.tagId);
      if (!preference) return null;
      return { label: tag.tagName, color: getPreferenceColor(preference) };
    })
    .filter((item): item is { label: string; color: string } => Boolean(item));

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
          {preferenceMatches.length ? (
            <div className="pill-row">
              {preferenceMatches.map((match) => (
                <span className="pill pill-preference" key={match.label} style={{ backgroundColor: match.color }}>
                  {match.label}
                </span>
              ))}
            </div>
          ) : null}
          {localizedTags.length ? (
            <div className="pill-row">
              {localizedTags.map((tag) => (
                <span className="pill" key={tag.recipeTagId}>
                  {tag.tagName}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </article>

      <section className="detail-grid">
        <div className="card">
          <SectionHeading title={t("recipe.tags")} />
          {localizedTags.length ? (
            <div className="pill-row">
              {localizedTags.map((tag) => (
                <span className="pill" key={tag.recipeTagId}>
                  {tag.tagName}
                </span>
              ))}
            </div>
          ) : (
            <p className="muted">{t("common.noData")}</p>
          )}
        </div>

        <div className="card">
          <SectionHeading title={t("recipe.ingredients")} />
          <ul className="list">
            {recipe.ingredients.map((ingredient) => (
              <li key={ingredient.recipeIngredientId ?? `${ingredient.ingredientId}-${ingredient.ingredientName}`}>
                <strong>{ingredient.ingredientName}</strong> - {ingredient.amount} {ingredient.unit}
                {trackedByIngredientId.has(ingredient.ingredientId) ? (
                  <>
                    <span className="muted">{t("recipe.trackedOnScale")}</span>
                    <span className="muted">
                      {t("recipe.trackedWeight", {
                        weight: trackedByIngredientId.get(ingredient.ingredientId)?.currentWeight ?? 0,
                        unit: trackedByIngredientId.get(ingredient.ingredientId)?.unit ?? "",
                      })}
                    </span>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <SectionHeading title={t("recipe.iotStatus")} />
          {localizedTrackedIngredients.length === 0 ? (
            <p className="muted">{t("common.noData")}</p>
          ) : (
            <ul className="list">
              {localizedTrackedIngredients.map((item) => (
                <li key={item.ingredientId}>
                  <strong>{item.ingredientName}</strong> - {item.currentWeight} {item.unit}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card">
        <SectionHeading title={t("recipe.instructions")} />
        <p>{showFullInstructions || recipe.instructions.length <= 260 ? recipe.instructions : `${recipe.instructions.slice(0, 260)}...`}</p>
        <button className="button button-secondary" onClick={() => setShowFullInstructions((value) => !value)}>
          {showFullInstructions ? t("recipe.collapse") : t("recipe.expand")}
        </button>
      </section>

      <section className="card">
        <SectionHeading title={t("recipe.reviews")} />
        {session ? (
          <form className="stack" onSubmit={handleSubmitReview}>
            <SectionHeading title={t("recipe.writeReview")} />
            <label className="field">
              <span>{t("recipe.rating")}</span>
              <select
                value={reviewForm.rating}
                onChange={(event) => setReviewForm((current) => ({ ...current, rating: Number(event.target.value) }))}
              >
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating}/5
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t("recipe.comment")}</span>
              <textarea
                value={reviewForm.comment}
                onChange={(event) => setReviewForm((current) => ({ ...current, comment: event.target.value }))}
                rows={4}
              />
            </label>
            <button className="button" type="submit" disabled={createReviewMutation.isPending || !reviewForm.comment.trim()}>
              {t("recipe.submitReview")}
            </button>
          </form>
        ) : (
          <p className="muted">{t("recipe.signInToReview")}</p>
        )}
        <ul className="list">
          {localizedReviews.map((review) => (
            <li key={review.reviewId}>
              <strong>{review.userName ?? "Anonymous"}</strong> - {review.rating}/5
              <div className="muted">{formatDateTime(review.createdAt)}</div>
              <div>{review.comment}</div>
            </li>
          ))}
        </ul>
        {!localizedReviews.length ? <p className="muted">{t("recipe.noReviews")}</p> : null}
      </section>
    </div>
  );
}
