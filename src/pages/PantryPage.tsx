import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ingredientsApi, smartScaleApi } from "../shared/api/services";
import { useAuth } from "../shared/auth/AuthContext";
import { SectionHeading } from "../shared/components/SectionHeading";
import { useLocale } from "../shared/hooks/useLocale";

export function PantryPage() {
  const { t } = useTranslation();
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
    () => [...(ingredientsQuery.data ?? [])].sort((left, right) => left.name.localeCompare(right.name)),
    [ingredientsQuery.data],
  );

  return (
    <div className="page">
      <SectionHeading title={t("pantry.title")} subtitle={t("pantry.subtitle")} />

      {!session ? (
        <section className="card">
          <SectionHeading title={t("pantry.availableIngredients")} />
          <ul className="list">
            {sortedIngredients.map((ingredient) => (
              <li key={ingredient.ingredientId ?? ingredient.name}>
                <strong>{ingredient.name}</strong> — {ingredient.description}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="two-column">
          <section className="card">
            <SectionHeading title={t("pantry.scales")} />
            <div className="stack">
              {scalesQuery.data?.map((scale) => (
                <button
                  key={scale.smartScaleId}
                  className={`button ${activeScaleId === scale.smartScaleId ? "" : "button-secondary"}`}
                  onClick={() => setSelectedScaleId(scale.smartScaleId)}
                >
                  {scale.name} — {scale.status}
                </button>
              )) ?? []}
            </div>
          </section>

          <section className="card">
            <SectionHeading title={t("pantry.trackedIngredients")} />
            <ul className="list">
              {scaleDetailsQuery.data?.stockItems.map((item) => (
                <li key={item.stockItemId}>
                  <strong>{item.ingredientName}</strong> — {item.currentWeight} {item.unit}
                  <div className="muted">{formatDateTime(item.lastMeasured)}</div>
                </li>
              )) ?? []}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
