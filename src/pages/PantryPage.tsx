import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ingredientsApi, smartScaleApi } from "../shared/api/services";
import { useAuth } from "../shared/auth/AuthContext";
import { SectionHeading } from "../shared/components/SectionHeading";
import { useLocale } from "../shared/hooks/useLocale";
import { localizeIngredient, localizeSmartScaleDetails, localizeSmartScaleSummary } from "../shared/localization/entityLocalization";

export function PantryPage() {
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const { formatDateTime } = useLocale();
  const [selectedScaleId, setSelectedScaleId] = useState<number | null>(null);

  const ingredientsQuery = useQuery({ queryKey: ["ingredients"], queryFn: ingredientsApi.getAll });
  const scalesQuery = useQuery({
    queryKey: ["scales", session?.token],
    queryFn: () => smartScaleApi.getAll(session!.token),
    enabled: Boolean(session?.token),
  });

  const activeScaleId = selectedScaleId ?? scalesQuery.data?.[0]?.smartScaleId ?? null;
  const scaleDetailsQuery = useQuery({
    queryKey: ["scale-details", session?.token, activeScaleId],
    queryFn: () => smartScaleApi.getDetails(session!.token, activeScaleId!),
    enabled: Boolean(session?.token && activeScaleId),
  });

  const sortedIngredients = useMemo(
    () =>
      [...(ingredientsQuery.data ?? [])]
        .map((ingredient) => localizeIngredient(ingredient, i18n.language))
        .sort((left, right) => left.name.localeCompare(right.name)),
    [i18n.language, ingredientsQuery.data],
  );
  const hasError = ingredientsQuery.isError || scalesQuery.isError || scaleDetailsQuery.isError;

  return (
    <div className="page">
      <SectionHeading title={t("pantry.title")} subtitle={t("pantry.subtitle")} />
      {hasError ? <p>{t("common.error")}</p> : null}

      {!session ? (
        <section className="card">
          <SectionHeading title={t("pantry.availableIngredients")} />
          {ingredientsQuery.isLoading ? <p>{t("common.loading")}</p> : null}
          <ul className="list">
            {sortedIngredients.map((ingredient) => (
              <li key={ingredient.ingredientId ?? ingredient.name}>
                <strong>{ingredient.name}</strong> - {ingredient.description}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="two-column">
          <section className="card">
            <SectionHeading title={t("pantry.scales")} />
            {scalesQuery.isLoading ? <p>{t("common.loading")}</p> : null}
            {!scalesQuery.isLoading && !scalesQuery.data?.length ? <p className="muted">{t("pantry.noScales")}</p> : null}
            <div className="stack">
              {scalesQuery.data?.map((scale) => {
                const localizedScale = localizeSmartScaleSummary(scale, i18n.language);
                return (
                  <button
                    key={scale.smartScaleId}
                    className={`button ${activeScaleId === scale.smartScaleId ? "" : "button-secondary"}`}
                    onClick={() => setSelectedScaleId(scale.smartScaleId)}
                  >
                    {localizedScale.name} - {localizedScale.status}
                  </button>
                );
              }) ?? []}
            </div>
          </section>

          <section className="card">
            <SectionHeading title={t("pantry.trackedIngredients")} />
            {scaleDetailsQuery.isLoading ? <p>{t("common.loading")}</p> : null}
            <ul className="list">
              {scaleDetailsQuery.data
                ? localizeSmartScaleDetails(scaleDetailsQuery.data, i18n.language).stockItems.map((item) => (
                    <li key={item.stockItemId}>
                      <strong>{item.ingredientName}</strong> - {item.currentWeight} {item.unit}
                      <div className="muted">{formatDateTime(item.lastMeasured)}</div>
                    </li>
                  ))
                : []}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
