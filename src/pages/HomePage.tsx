import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { recipesApi } from "../shared/api/services";
import { RecipeCard } from "../shared/components/RecipeCard";
import { SectionHeading } from "../shared/components/SectionHeading";

export function HomePage() {
  const { t } = useTranslation();
  const allRecipes = useQuery({ queryKey: ["recipes"], queryFn: recipesApi.getAll });
  const randomRecipe = useQuery({ queryKey: ["recipes", "random"], queryFn: recipesApi.getRandom });

  if (allRecipes.isError || randomRecipe.isError) {
    return <p>{t("common.error")}</p>;
  }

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
        {randomRecipe.data ? <RecipeCard recipe={randomRecipe.data} /> : null}
      </section>

      <section>
        <SectionHeading title={t("home.latest")} />
        {allRecipes.isLoading ? <p>{t("common.loading")}</p> : null}
        <div className="grid">
          {allRecipes.data?.map((recipe) => (
            <RecipeCard key={recipe.recipeId ?? recipe.title} recipe={recipe} />
          ))}
        </div>
      </section>
    </div>
  );
}
