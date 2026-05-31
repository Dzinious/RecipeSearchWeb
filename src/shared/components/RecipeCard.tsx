import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toAbsoluteImageUrl } from "../api/client";
import type { Recipe } from "../api/types";
import { localizeRecipe } from "../localization/entityLocalization";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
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
