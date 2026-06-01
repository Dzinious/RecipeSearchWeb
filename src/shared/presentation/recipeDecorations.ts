import type { SmartScaleDetails, UserPreference } from "../api/types";

export function getPreferenceColor(preference: Pick<UserPreference, "preferenceType" | "markerColor">) {
  return preference.preferenceType === "Dislike" ? "#E7A4A4" : preference.markerColor || "#A8D5BA";
}

export function aggregateStockItems(scales: SmartScaleDetails[]) {
  const totals = new Map<number, { ingredientId: number; ingredientName: string; currentWeight: number; unit: string; scaleCount: number }>();

  for (const scale of scales) {
    for (const item of scale.stockItems) {
      const current = totals.get(item.ingredientId);
      if (current) {
        current.currentWeight += item.currentWeight;
        current.scaleCount += 1;
      } else {
        totals.set(item.ingredientId, {
          ingredientId: item.ingredientId,
          ingredientName: item.ingredientName,
          currentWeight: item.currentWeight,
          unit: item.unit,
          scaleCount: 1,
        });
      }
    }
  }

  return totals;
}
