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

      <div className="two-column">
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
