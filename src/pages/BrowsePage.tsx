import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { Recipe } from "../shared/api/types";
import { recipesApi, tagsApi } from "../shared/api/services";
import { RecipeCard } from "../shared/components/RecipeCard";
import { SectionHeading } from "../shared/components/SectionHeading";
import { localizeTag } from "../shared/localization/entityLocalization";

export function BrowsePage() {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState("");
  const [selectedTagId, setSelectedTagId] = useState<number | "all">("all");

  const tagsQuery = useQuery({ queryKey: ["tags"], queryFn: tagsApi.getAll });
  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: recipesApi.getAll });
  const byTagQuery = useQuery({
    queryKey: ["recipes", "tag", selectedTagId],
    queryFn: () => recipesApi.getByTag(selectedTagId as number),
    enabled: selectedTagId !== "all",
  });

  const searchQuery = useQuery({
    queryKey: ["recipes", "search", search],
    queryFn: () => recipesApi.search(search),
    enabled: search.trim().length > 0,
  });

  const recipes = useMemo(() => {
    const base: Recipe[] = selectedTagId === "all" ? recipesQuery.data ?? [] : byTagQuery.data ?? [];
    if (!search.trim()) {
      return base;
    }

    const searched = searchQuery.data ?? [];
    if (selectedTagId === "all") {
      return searched;
    }

    const visibleIds = new Set(base.map((recipe) => recipe.recipeId));
    return searched.filter((recipe) => visibleIds.has(recipe.recipeId));
  }, [selectedTagId, recipesQuery.data, byTagQuery.data, searchQuery.data, search]);

  const hasError = tagsQuery.isError || recipesQuery.isError || byTagQuery.isError || searchQuery.isError;
  const isLoading = recipesQuery.isLoading || byTagQuery.isLoading || searchQuery.isLoading;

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
            {tagsQuery.data?.map((tag) => {
              const localizedTag = localizeTag(tag, i18n.language);
              return (
              <option key={tag.tagId ?? tag.name} value={tag.tagId ?? 0}>
                {localizedTag.name}
              </option>
              );
            })}
          </select>
        </label>
      </section>

      <SectionHeading title={t("browse.results")} />
      {hasError ? <p>{t("common.error")}</p> : null}
      {isLoading ? <p>{t("common.loading")}</p> : null}
      {!hasError && !isLoading && recipes.length === 0 ? <p className="muted">{t("browse.noResults")}</p> : null}
      <div className="grid">
        {recipes.map((recipe) => (
          <RecipeCard key={recipe.recipeId ?? recipe.title} recipe={recipe} />
        ))}
      </div>
    </div>
  );
}
