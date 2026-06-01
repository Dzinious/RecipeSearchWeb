import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { adminLogsApi, ingredientsApi, recipesApi, tagsApi, usersApi } from "../../shared/api/services";
import { useAuth } from "../../shared/auth/AuthContext";
import { SectionHeading } from "../../shared/components/SectionHeading";
import { useLocale } from "../../shared/hooks/useLocale";
import { localizeIngredient, localizeRecipe, localizeTag } from "../../shared/localization/entityLocalization";

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const { formatDateTime, sortText } = useLocale();
  const queryClient = useQueryClient();
  const [newTagName, setNewTagName] = useState("");
  const [newIngredient, setNewIngredient] = useState({ name: "", description: "" });
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);
  const [recipeIngredient, setRecipeIngredient] = useState({ ingredientId: 0, amount: 0, unit: "g" });
  const [recipeTagId, setRecipeTagId] = useState(0);
  const [newRecipe, setNewRecipe] = useState({
    title: "",
    imageUrl: "",
    description: "",
    instructions: "",
    difficulty: 0,
    calories: 0,
    proteins: 0,
    carbs: 0,
    fats: 0,
    cookingMinutes: 0,
  });

  const tagsQuery = useQuery({ queryKey: ["tags"], queryFn: tagsApi.getAll });
  const ingredientsQuery = useQuery({ queryKey: ["ingredients"], queryFn: ingredientsApi.getAll });
  const recipesQuery = useQuery({ queryKey: ["recipes"], queryFn: recipesApi.getAll });
  const usersQuery = useQuery({
    queryKey: ["admin-users", session?.token],
    queryFn: () => usersApi.getAll(session!.token),
    enabled: Boolean(session?.token),
  });
  const logsQuery = useQuery({
    queryKey: ["admin-logs", session?.token],
    queryFn: () => adminLogsApi.getAll(session!.token),
    enabled: Boolean(session?.token),
  });
  const recipeIngredientsQuery = useQuery({
    queryKey: ["admin-recipe-ingredients", selectedRecipeId],
    queryFn: () => recipesApi.getIngredients(selectedRecipeId!),
    enabled: Boolean(selectedRecipeId),
  });
  const recipeTagsQuery = useQuery({
    queryKey: ["admin-recipe-tags", selectedRecipeId],
    queryFn: () => recipesApi.getTags(selectedRecipeId!),
    enabled: Boolean(selectedRecipeId),
  });

  const createTagMutation = useMutation({
    mutationFn: () => tagsApi.create(session!.token, newTagName),
    onSuccess: () => {
      setNewTagName("");
      void queryClient.invalidateQueries({ queryKey: ["tags"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-logs"] });
    },
  });

  const createIngredientMutation = useMutation({
    mutationFn: () => ingredientsApi.create(session!.token, newIngredient),
    onSuccess: () => {
      setNewIngredient({ name: "", description: "" });
      void queryClient.invalidateQueries({ queryKey: ["ingredients"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-logs"] });
    },
  });

  const createRecipeMutation = useMutation({
    mutationFn: () => recipesApi.create(session!.token, newRecipe),
    onSuccess: (createdRecipe) => {
      setNewRecipe({
        title: "",
        imageUrl: "",
        description: "",
        instructions: "",
        difficulty: 0,
        calories: 0,
        proteins: 0,
        carbs: 0,
        fats: 0,
        cookingMinutes: 0,
      });
      setSelectedRecipeId(createdRecipe.recipeId ?? null);
      void queryClient.invalidateQueries({ queryKey: ["recipes"] });
    },
  });
  const addRecipeIngredientMutation = useMutation({
    mutationFn: () => recipesApi.addIngredient(session!.token, selectedRecipeId!, recipeIngredient),
    onSuccess: () => {
      setRecipeIngredient({ ingredientId: 0, amount: 0, unit: "g" });
      void queryClient.invalidateQueries({ queryKey: ["admin-recipe-ingredients", selectedRecipeId] });
    },
  });
  const addRecipeTagMutation = useMutation({
    mutationFn: () => recipesApi.addTag(session!.token, selectedRecipeId!, recipeTagId),
    onSuccess: () => {
      setRecipeTagId(0);
      void queryClient.invalidateQueries({ queryKey: ["admin-recipe-tags", selectedRecipeId] });
    },
  });

  const sortedTags = useMemo(
    () => sortText((tagsQuery.data ?? []).map((tag) => localizeTag(tag, i18n.language)), (tag) => tag.name),
    [i18n.language, sortText, tagsQuery.data],
  );
  const sortedIngredients = useMemo(
    () =>
      sortText(
        (ingredientsQuery.data ?? []).map((ingredient) => localizeIngredient(ingredient, i18n.language)),
        (ingredient) => ingredient.name,
      ),
    [i18n.language, ingredientsQuery.data, sortText],
  );
  const hasError = tagsQuery.isError || ingredientsQuery.isError || recipesQuery.isError || usersQuery.isError || logsQuery.isError;

  const handleCreateTag = (event: FormEvent) => {
    event.preventDefault();
    createTagMutation.mutate();
  };

  const handleCreateIngredient = (event: FormEvent) => {
    event.preventDefault();
    createIngredientMutation.mutate();
  };

  const handleCreateRecipe = (event: FormEvent) => {
    event.preventDefault();
    createRecipeMutation.mutate();
  };
  const handleAddRecipeIngredient = (event: FormEvent) => {
    event.preventDefault();
    addRecipeIngredientMutation.mutate();
  };
  const handleAddRecipeTag = (event: FormEvent) => {
    event.preventDefault();
    addRecipeTagMutation.mutate();
  };

  return (
    <div className="page">
      <SectionHeading title={t("admin.title")} subtitle={t("admin.subtitle")} />
      {hasError ? <p>{t("common.error")}</p> : null}

      <div className="metrics">
        <div className="card metric"><span>{t("admin.metricsRecipes")}</span><strong>{recipesQuery.data?.length ?? 0}</strong></div>
        <div className="card metric"><span>{t("admin.metricsTags")}</span><strong>{tagsQuery.data?.length ?? 0}</strong></div>
        <div className="card metric"><span>{t("admin.metricsIngredients")}</span><strong>{ingredientsQuery.data?.length ?? 0}</strong></div>
        <div className="card metric"><span>{t("admin.metricsUsers")}</span><strong>{usersQuery.data?.length ?? 0}</strong></div>
      </div>

      <div className="two-column">
        <form className="card form-card" onSubmit={handleCreateRecipe}>
          <SectionHeading title={t("admin.createRecipe")} />
          <label className="field">
            <span>{t("admin.recipeTitle")}</span>
            <input value={newRecipe.title} onChange={(event) => setNewRecipe((current) => ({ ...current, title: event.target.value }))} />
          </label>
          <label className="field">
            <span>{t("admin.imageUrl")}</span>
            <input value={newRecipe.imageUrl} onChange={(event) => setNewRecipe((current) => ({ ...current, imageUrl: event.target.value }))} />
          </label>
          <label className="field">
            <span>{t("admin.description")}</span>
            <textarea
              value={newRecipe.description}
              onChange={(event) => setNewRecipe((current) => ({ ...current, description: event.target.value }))}
            />
          </label>
          <label className="field">
            <span>{t("admin.instructions")}</span>
            <textarea
              value={newRecipe.instructions}
              onChange={(event) => setNewRecipe((current) => ({ ...current, instructions: event.target.value }))}
            />
          </label>
          <div className="two-column">
            <label className="field">
              <span>{t("browse.difficulty")}</span>
              <select
                value={newRecipe.difficulty}
                onChange={(event) => setNewRecipe((current) => ({ ...current, difficulty: Number(event.target.value) }))}
              >
                <option value={0}>{t("admin.difficultyEasy")}</option>
                <option value={1}>{t("admin.difficultyMedium")}</option>
                <option value={2}>{t("admin.difficultyHard")}</option>
              </select>
            </label>
            <label className="field">
              <span>{t("admin.cookingMinutes")}</span>
              <input
                type="number"
                min={0}
                value={newRecipe.cookingMinutes}
                onChange={(event) => setNewRecipe((current) => ({ ...current, cookingMinutes: Number(event.target.value) }))}
              />
            </label>
          </div>
          <div className="two-column">
            <label className="field">
              <span>{t("admin.calories")}</span>
              <input
                type="number"
                min={0}
                value={newRecipe.calories}
                onChange={(event) => setNewRecipe((current) => ({ ...current, calories: Number(event.target.value) }))}
              />
            </label>
            <label className="field">
              <span>{t("admin.proteins")}</span>
              <input
                type="number"
                min={0}
                value={newRecipe.proteins}
                onChange={(event) => setNewRecipe((current) => ({ ...current, proteins: Number(event.target.value) }))}
              />
            </label>
          </div>
          <div className="two-column">
            <label className="field">
              <span>{t("admin.carbs")}</span>
              <input
                type="number"
                min={0}
                value={newRecipe.carbs}
                onChange={(event) => setNewRecipe((current) => ({ ...current, carbs: Number(event.target.value) }))}
              />
            </label>
            <label className="field">
              <span>{t("admin.fats")}</span>
              <input
                type="number"
                min={0}
                value={newRecipe.fats}
                onChange={(event) => setNewRecipe((current) => ({ ...current, fats: Number(event.target.value) }))}
              />
            </label>
          </div>
          <button className="button" type="submit">{t("common.create")}</button>
        </form>

        <div className="stack">
        <form className="card form-card" onSubmit={handleCreateTag}>
          <SectionHeading title={t("admin.tags")} />
          <label className="field">
            <span>{t("admin.tagName")}</span>
            <input value={newTagName} onChange={(event) => setNewTagName(event.target.value)} />
          </label>
          <button className="button" type="submit">{t("common.create")}</button>
          <ul className="list">
            {sortedTags.map((tag) => (
              <li key={tag.tagId ?? tag.name}>
                <span>{tag.name}</span>
                {tag.tagId ? (
                  <button
                    className="button button-secondary"
                    onClick={() =>
                      void tagsApi.delete(session!.token, tag.tagId!).then(() => queryClient.invalidateQueries({ queryKey: ["tags"] }))
                    }
                    type="button"
                  >
                    {t("common.delete")}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </form>

        <form className="card form-card" onSubmit={handleCreateIngredient}>
          <SectionHeading title={t("admin.ingredients")} />
          <label className="field">
            <span>{t("admin.ingredientName")}</span>
            <input
              value={newIngredient.name}
              onChange={(event) => setNewIngredient((current) => ({ ...current, name: event.target.value }))}
            />
          </label>
          <label className="field">
            <span>{t("admin.description")}</span>
            <textarea
              value={newIngredient.description}
              onChange={(event) => setNewIngredient((current) => ({ ...current, description: event.target.value }))}
            />
          </label>
          <button className="button" type="submit">{t("common.create")}</button>
          <ul className="list">
            {sortedIngredients.map((ingredient) => (
              <li key={ingredient.ingredientId ?? ingredient.name}>
                <span>{ingredient.name}</span>
                {ingredient.ingredientId ? (
                  <button
                    className="button button-secondary"
                    onClick={() =>
                      void ingredientsApi
                        .delete(session!.token, ingredient.ingredientId!)
                        .then(() => queryClient.invalidateQueries({ queryKey: ["ingredients"] }))
                    }
                    type="button"
                  >
                    {t("common.delete")}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </form>
        </div>
      </div>

      <div className="two-column">
        <section className="card">
          <SectionHeading title={t("admin.composeRecipe")} />
          <label className="field">
            <span>{t("admin.selectRecipe")}</span>
            <select
              value={selectedRecipeId ?? ""}
              onChange={(event) => setSelectedRecipeId(event.target.value ? Number(event.target.value) : null)}
            >
              <option value=""></option>
              {recipesQuery.data?.map((recipe) => {
                const localizedRecipe = localizeRecipe(recipe, i18n.language);
                return (
                  <option key={recipe.recipeId ?? recipe.title} value={recipe.recipeId ?? ""}>
                    {localizedRecipe.title}
                  </option>
                );
              })}
            </select>
          </label>

          <form className="stack" onSubmit={handleAddRecipeIngredient}>
            <SectionHeading title={t("admin.addIngredient")} />
            <label className="field">
              <span>{t("admin.ingredientName")}</span>
              <select
                value={recipeIngredient.ingredientId}
                onChange={(event) => setRecipeIngredient((current) => ({ ...current, ingredientId: Number(event.target.value) }))}
              >
                <option value={0}></option>
                {sortedIngredients.map((ingredient) => (
                  <option key={ingredient.ingredientId ?? ingredient.name} value={ingredient.ingredientId ?? 0}>
                    {ingredient.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="two-column">
              <label className="field">
                <span>{t("admin.amount")}</span>
                <input
                  type="number"
                  min={0}
                  value={recipeIngredient.amount}
                  onChange={(event) => setRecipeIngredient((current) => ({ ...current, amount: Number(event.target.value) }))}
                />
              </label>
              <label className="field">
                <span>{t("admin.unit")}</span>
                <input
                  value={recipeIngredient.unit}
                  onChange={(event) => setRecipeIngredient((current) => ({ ...current, unit: event.target.value }))}
                />
              </label>
            </div>
            <button className="button" type="submit" disabled={!selectedRecipeId || !recipeIngredient.ingredientId}>
              {t("admin.addIngredient")}
            </button>
          </form>

          <form className="stack" onSubmit={handleAddRecipeTag}>
            <SectionHeading title={t("admin.addTag")} />
            <label className="field">
              <span>{t("admin.tags")}</span>
              <select value={recipeTagId} onChange={(event) => setRecipeTagId(Number(event.target.value))}>
                <option value={0}></option>
                {sortedTags.map((tag) => (
                  <option key={tag.tagId ?? tag.name} value={tag.tagId ?? 0}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="button" type="submit" disabled={!selectedRecipeId || !recipeTagId}>
              {t("admin.addTag")}
            </button>
          </form>
        </section>

        <section className="card">
          <SectionHeading title={t("admin.recipes")} />
          <ul className="list">
            {recipesQuery.data?.map((recipe) => {
              const localizedRecipe = localizeRecipe(recipe, i18n.language);
              return (
              <li key={recipe.recipeId ?? recipe.title}>
                <span>{localizedRecipe.title}</span>
                {recipe.recipeId ? (
                  <button
                    className="button button-secondary"
                    onClick={() =>
                      void recipesApi
                        .delete(session!.token, recipe.recipeId!)
                        .then(() => queryClient.invalidateQueries({ queryKey: ["recipes"] }))
                    }
                    type="button"
                  >
                    {t("common.delete")}
                  </button>
                ) : null}
              </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="two-column">
        <section className="card">
          <SectionHeading title={t("admin.recipeIngredients")} />
          {recipeIngredientsQuery.isLoading ? <p>{t("common.loading")}</p> : null}
          <ul className="list">
            {recipeIngredientsQuery.data?.map((ingredient) => {
              const localizedIngredient = localizeIngredient(
                {
                  ingredientId: ingredient.ingredientId,
                  name: ingredient.ingredientName,
                  description: "",
                },
                i18n.language,
              );
              return (
                <li key={ingredient.recipeIngredientId ?? `${ingredient.ingredientId}-${ingredient.ingredientName}`}>
                  <span>{localizedIngredient.name}</span>
                  <span className="muted">
                    {ingredient.amount} {ingredient.unit}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <SectionHeading title={t("admin.recipeTags")} />
          {recipeTagsQuery.isLoading ? <p>{t("common.loading")}</p> : null}
          <ul className="list">
            {recipeTagsQuery.data?.map((tag) => {
              const localizedTag = localizeTag({ tagId: tag.tagId, name: tag.tagName }, i18n.language);
              return (
                <li key={tag.recipeTagId}>
                  <span>{localizedTag.name}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="two-column">
        <section className="card">
          <SectionHeading title={t("admin.users")} />
          <ul className="list">
            {usersQuery.data?.map((user) => (
              <li key={user.email}>
                <strong>{user.username}</strong>
                <span>{user.email}</span>
                <span className="muted">{String(user.role)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <SectionHeading title={t("admin.logs")} />
        <ul className="list">
          {logsQuery.data?.map((log) => (
            <li key={log.adminActivityLogId}>
              <strong>{log.actionType}</strong>
              <div>{log.details}</div>
              <div className="muted">{formatDateTime(log.timestamp)}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
