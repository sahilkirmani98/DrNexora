import { useMemo } from "react";
import {
  useFavoriteMedicinesQuery,
  useRecentMedicinesQuery,
  useMedicinesQuery,
  useMedicineSearchQuery,
} from "../services/queries";
import type { Medicine, MedicineTab } from "../types";
import { medicineMatchesQuery } from "../utils";

interface UseMedicinePanelOptions {
  activeTab: MedicineTab;
  searchQuery: string;
}

interface UseMedicinePanelResult {
  medicines: Medicine[];
  isLoading: boolean;
  isError: boolean;
}

export function useMedicinePanel({
  activeTab,
  searchQuery,
}: UseMedicinePanelOptions): UseMedicinePanelResult {
  const favoritesQuery = useFavoriteMedicinesQuery({
    enabled: activeTab === "favorites",
  });

  const recentsQuery = useRecentMedicinesQuery({
    enabled: activeTab === "recents",
  });

  const allQuery = useMedicinesQuery({
    enabled: activeTab === "all",
  });

  const searchQueryResult = useMedicineSearchQuery(searchQuery, {
    enabled: activeTab === "search" && searchQuery.trim().length > 0,
  });

  const medicines = useMemo<Medicine[]>(() => {
    switch (activeTab) {
      case "favorites":
        return (favoritesQuery.data?.data ?? [])
          .slice()
          .sort((a, b) => b.useCount - a.useCount);

      case "recents":
        return (recentsQuery.data?.data ?? [])
          .slice()
          .sort((a, b) => b.useCount - a.useCount);

      case "search":
        if (!searchQuery.trim()) return [];
        return searchQueryResult.data?.data ?? [];

      case "all": {
        const allMedicines = allQuery.data?.data.data ?? [];
        if (!searchQuery.trim()) return allMedicines;
        return allMedicines.filter((m) =>
          medicineMatchesQuery(m, searchQuery)
        );
      }

      default:
        return [];
    }
  }, [
    activeTab,
    searchQuery,
    favoritesQuery.data,
    recentsQuery.data,
    searchQueryResult.data,
    allQuery.data,
  ]);

  const isLoading =
    (activeTab === "favorites" && favoritesQuery.isLoading) ||
    (activeTab === "recents" && recentsQuery.isLoading) ||
    (activeTab === "all" && allQuery.isLoading) ||
    (activeTab === "search" && searchQueryResult.isLoading);

  const isError =
    (activeTab === "favorites" && favoritesQuery.isError) ||
    (activeTab === "recents" && recentsQuery.isError) ||
    (activeTab === "all" && allQuery.isError) ||
    (activeTab === "search" && searchQueryResult.isError);

  return { medicines, isLoading, isError };
}
