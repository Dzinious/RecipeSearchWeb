import { useEffect, useMemo, useState } from "react";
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
  type PrintSectionKey = "overview" | "tags" | "ingredients" | "iot" | "instructions";
  const { recipeId } = useParams();
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const { formatDateTime } = useLocale();
  const queryClient = useQueryClient();
  const parsedRecipeId = Number(recipeId);
  const [showFullInstructions, setShowFullInstructions] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [printMode, setPrintMode] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});
  const [printSections, setPrintSections] = useState<Record<PrintSectionKey, boolean>>({
    overview: true,
    tags: true,
    ingredients: true,
    iot: true,
    instructions: true,
  });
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

  const recipe = recipeQuery.data ? localizeRecipe(recipeQuery.data, i18n.language) : null;
  const instructionSteps = useMemo(() => {
    const instructions = recipe?.instructions ?? "";
    const parts = instructions
      .split(/\r?\n+|(?<=[.!?])\s+(?=\p{Lu})/u)
      .map((step) => step.trim())
      .filter(Boolean);
    return parts.length ? parts : instructions ? [instructions] : [];
  }, [recipe?.instructions]);

  useEffect(() => {
    setCurrentStepIndex(0);
  }, [parsedRecipeId]);

  useEffect(() => {
    setCheckedIngredients({});
  }, [parsedRecipeId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) {
        return;
      }

      if (event.key === "ArrowLeft") {
        setCurrentStepIndex((current) => Math.max(0, current - 1));
      }

      if (event.key === "ArrowRight") {
        setCurrentStepIndex((current) => Math.min(Math.max(instructionSteps.length - 1, 0), current + 1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [instructionSteps.length]);

  useEffect(() => {
    document.body.classList.toggle("recipe-page-dark-shell", darkMode);
    return () => document.body.classList.remove("recipe-page-dark-shell");
  }, [darkMode]);

  if (recipeQuery.isLoading) {
    return <p>{t("common.loading")}</p>;
  }

  if (recipeQuery.isError || tagsQuery.isError || reviewsQuery.isError) {
    return <p>{t("common.error")}</p>;
  }

  if (!recipe) {
    return <p>{t("recipe.missing")}</p>;
  }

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
  const activeStep = instructionSteps[currentStepIndex] ?? recipe.instructions;
  const shouldShowSection = (section: PrintSectionKey) => {
    if (printMode && section === "tags") {
      return false;
    }

    return !printMode || printSections[section];
  };
  const togglePrintSection = (section: PrintSectionKey) => {
    setPrintSections((current) => ({ ...current, [section]: !current[section] }));
  };
  const toggleIngredientChecked = (ingredientKey: string) => {
    setCheckedIngredients((current) => ({ ...current, [ingredientKey]: !current[ingredientKey] }));
  };

  return (
    <div className={`page recipe-page${darkMode ? " recipe-page--dark" : ""}${printMode ? " recipe-page--printable" : ""}`}>
      <section className="card recipe-toolbar print-hidden">
        <button className="button button-secondary" type="button" onClick={() => setDarkMode((value) => !value)}>
          {darkMode ? t("recipe.lightMode") : t("recipe.darkMode")}
        </button>
        <button className="button button-secondary" type="button" onClick={() => setPrintMode((value) => !value)}>
          {t("recipe.printMode")}
        </button>
        <button className="button" type="button" onClick={() => window.print()}>
          {t("recipe.print")}
        </button>
      </section>

      {printMode ? (
        <section className="card print-options">
          <SectionHeading title={t("recipe.printOptions")} />
          <label className="print-option">
            <input type="checkbox" checked={printSections.overview} onChange={() => togglePrintSection("overview")} />
            <span>{t("recipe.printOverview")}</span>
          </label>
          <label className="print-option">
            <input type="checkbox" checked={printSections.ingredients} onChange={() => togglePrintSection("ingredients")} />
            <span>{t("recipe.ingredients")}</span>
          </label>
          <label className="print-option">
            <input type="checkbox" checked={printSections.iot} onChange={() => togglePrintSection("iot")} />
            <span>{t("recipe.iotStatus")}</span>
          </label>
          <label className="print-option">
            <input type="checkbox" checked={printSections.instructions} onChange={() => togglePrintSection("instructions")} />
            <span>{t("recipe.instructions")}</span>
          </label>
        </section>
      ) : null}

      {shouldShowSection("overview") ? (
      <article className="card detail-hero recipe-section recipe-section--overview">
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
      ) : null}

      <section className="detail-grid">
        {shouldShowSection("tags") ? (
        <div className="card recipe-section recipe-section--tags">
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
        ) : null}

        {shouldShowSection("ingredients") ? (
        <div className="card recipe-section recipe-section--ingredients">
          <SectionHeading title={t("recipe.ingredients")} />
          <ul className="list">
            {recipe.ingredients.map((ingredient) => {
              const ingredientKey = String(ingredient.recipeIngredientId ?? `${ingredient.ingredientId}-${ingredient.ingredientName}`);
              const isChecked = checkedIngredients[ingredientKey] ?? false;

              return (
              <li key={ingredientKey} className={isChecked ? "ingredient-item ingredient-item--checked" : "ingredient-item"}>
                <label className="ingredient-item__main">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleIngredientChecked(ingredientKey)}
                  />
                  <span>
                    <strong>{ingredient.ingredientName}</strong> - {ingredient.amount} {ingredient.unit}
                  </span>
                </label>
                {trackedByIngredientId.has(ingredient.ingredientId) ? (
                  <div className="ingredient-item__meta">
                    <span className="muted">{t("recipe.trackedOnScale")}</span>
                    <span className="muted">
                      {t("recipe.trackedWeight", {
                        weight: trackedByIngredientId.get(ingredient.ingredientId)?.currentWeight ?? 0,
                        unit: trackedByIngredientId.get(ingredient.ingredientId)?.unit ?? "",
                      })}
                    </span>
                  </div>
                ) : null}
              </li>
              );
            })}
          </ul>
        </div>
        ) : null}

        {shouldShowSection("iot") ? (
        <div className="card recipe-section recipe-section--iot">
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
        ) : null}
      </section>

      {shouldShowSection("instructions") ? (
      <section className="card recipe-section recipe-section--instructions">
        <SectionHeading title={t("recipe.instructions")} />
        <div className="card step-card print-hidden">
          <div className="section-row">
            <SectionHeading title={t("recipe.cookingMode")} />
            <span className="pill">
              {t("recipe.currentStep", { current: currentStepIndex + 1, total: Math.max(instructionSteps.length, 1) })}
            </span>
          </div>
          <p className="step-card__text">{activeStep}</p>
          <p className="muted">{t("recipe.keyboardHint")}</p>
          <div className="recipe-tools">
            <button
              className="button button-secondary"
              type="button"
              onClick={() => setCurrentStepIndex((current) => Math.max(0, current - 1))}
              disabled={currentStepIndex === 0}
            >
              {t("recipe.previousStep")}
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => setCurrentStepIndex((current) => Math.min(Math.max(instructionSteps.length - 1, 0), current + 1))}
              disabled={currentStepIndex >= Math.max(instructionSteps.length - 1, 0)}
            >
              {t("recipe.nextStep")}
            </button>
          </div>
        </div>
        <p>{showFullInstructions || recipe.instructions.length <= 260 ? recipe.instructions : `${recipe.instructions.slice(0, 260)}...`}</p>
        <button className="button button-secondary print-hidden" onClick={() => setShowFullInstructions((value) => !value)}>
          {showFullInstructions ? t("recipe.collapse") : t("recipe.expand")}
        </button>
      </section>
      ) : null}

      {!printMode ? (
      <section className="card recipe-section recipe-section--reviews">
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
            <li key={review.reviewId} className="review-item">
              <strong>{review.userName ?? "Anonymous"}</strong>
              <div className="review-item__rating" aria-label={t("recipe.reviewRating", { rating: review.rating })}>
                {"\u2605".repeat(review.rating)}
                {"\u2606".repeat(Math.max(5 - review.rating, 0))}
              </div>
              <div className="muted">{formatDateTime(review.createdAt)}</div>
              <div className="review-item__comment">{review.comment}</div>
            </li>
          ))}
        </ul>
        {!localizedReviews.length ? <p className="muted">{t("recipe.noReviews")}</p> : null}
      </section>
      ) : null}
    </div>
  );
}
