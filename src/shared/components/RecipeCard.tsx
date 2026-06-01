import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toAbsoluteImageUrl } from "../api/client";
import type { Recipe } from "../api/types";
import { localizeRecipe } from "../localization/entityLocalization";

type RecipeCardPreference = {
  label: string;
  color: string;
};

export function RecipeCard({
  recipe,
  preferenceMatches = [],
  iotCount = 0,
}: {
  recipe: Recipe;
  preferenceMatches?: RecipeCardPreference[];
  iotCount?: number;
}) {
  const { t, i18n } = useTranslation();
  const localizedRecipe = localizeRecipe(recipe, i18n.language);
  const imageUrl = toAbsoluteImageUrl(localizedRecipe.imageUrl);

  return (
    <article className="card recipe-card">
      {imageUrl ? <img src={imageUrl} alt={localizedRecipe.title} className="recipe-card__image" /> : null}
      <div className="recipe-card__body">
        <div className="recipe-card__meta">
          <span>{String(localizedRecipe.difficulty)}</span>
          <span>{localizedRecipe.cookingMinutes} min</span>
          <span>{localizedRecipe.averageRating?.toFixed(1) ?? "0.0"}/5</span>
        </div>
        {preferenceMatches.length ? (
          <div className="pill-row">
            {preferenceMatches.map((match) => (
              <span className="pill pill-preference" key={`${localizedRecipe.recipeId ?? localizedRecipe.title}-${match.label}`} style={{ backgroundColor: match.color }}>
                {match.label}
              </span>
            ))}
          </div>
        ) : null}
        {iotCount > 0 ? (
          <div className="pill-row">
            <span className="pill pill-iot">{t("recipe.iotTrackedCount", { count: iotCount })}</span>
          </div>
        ) : null}
        <h3>{localizedRecipe.title}</h3>
        <p>{localizedRecipe.description}</p>
        {localizedRecipe.recipeId ? (
          <Link className="button button-secondary" to={`/recipes/${localizedRecipe.recipeId}`}>
            {t("common.open")}
          </Link>
        ) : null}
      </div>
    </article>
  );
}
