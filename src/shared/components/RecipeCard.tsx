import { Link } from "react-router-dom";
import { toAbsoluteImageUrl } from "../api/client";
import type { Recipe } from "../api/types";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const imageUrl = toAbsoluteImageUrl(recipe.imageUrl);

  return (
    <article className="card recipe-card">
      {imageUrl ? <img src={imageUrl} alt={recipe.title} className="recipe-card__image" /> : null}
      <div className="recipe-card__body">
        <div className="recipe-card__meta">
          <span>{String(recipe.difficulty)}</span>
          <span>{recipe.cookingMinutes} min</span>
          <span>{recipe.averageRating?.toFixed(1) ?? "0.0"}/5</span>
        </div>
        <h3>{recipe.title}</h3>
        <p>{recipe.description}</p>
        {recipe.recipeId ? (
          <Link className="button button-secondary" to={`/recipes/${recipe.recipeId}`}>
            Open
          </Link>
        ) : null}
      </div>
    </article>
  );
}
