/**
 * State sisi klien: user login, cache data hasil REST API, dan filter UI.
 * Sumber kebenaran tetap database; state ini hanya salinan untuk rendering.
 */

const state = {
  user: null,
  specimens: [],
  biomes: [],
  editingId: null,
  filters: {
    search: "",
    biomeId: "ALL",
    status: "ALL",
  },
};

const sameId = (a, b) => String(a) === String(b);

export const setCurrentUser = (user) => {
  state.user = user ? { ...user } : null;
};

export const getCurrentUser = () => (state.user ? { ...state.user } : null);

export const setBiomes = (items) => {
  state.biomes = items.map((item) => ({ ...item }));
};

export const getBiomes = () => [...state.biomes];

export const setSpecimens = (items) => {
  state.specimens = items.map((item) => ({ ...item }));
};

export const getSpecimenById = (id) =>
  state.specimens.find((item) => sameId(item.id, id)) || null;

export const addSpecimen = (newSpecimen) => {
  state.specimens.push({ ...newSpecimen });
};

export const replaceSpecimen = (id, updated) => {
  state.specimens = state.specimens.map((item) => (sameId(item.id, id) ? { ...updated } : item));
};

export const removeSpecimen = (id) => {
  state.specimens = state.specimens.filter((item) => !sameId(item.id, id));
  if (sameId(state.editingId, id)) {
    state.editingId = null;
  }
};

export const setEditingId = (id) => {
  state.editingId = id;
};

export const getEditingId = () => state.editingId;

export const setFilter = (key, value) => {
  state.filters = {
    ...state.filters,
    [key]: value,
  };
};

export const getFilteredSpecimens = () => {
  const { search, biomeId, status } = state.filters;
  const keyword = search.trim().toLowerCase();

  return state.specimens.filter((item) => {
    const matchesSearch =
      !keyword ||
      item.name.toLowerCase().includes(keyword) ||
      item.biome.name.toLowerCase().includes(keyword) ||
      item.curatorEmail.toLowerCase().includes(keyword);

    const matchesBiome = biomeId === "ALL" || sameId(item.biomeId, biomeId);
    const matchesStatus = status === "ALL" || item.status === status;

    return matchesSearch && matchesBiome && matchesStatus;
  });
};

export const computeTelemetryMetrics = () => {
  const total = state.specimens.length;
  let optimalCount = 0;
  let alertCount = 0;
  let humiditySum = 0;

  state.specimens.forEach(({ status, humidity }) => {
    humiditySum += Number(humidity);
    if (status === "Optimal") {
      optimalCount += 1;
    } else {
      alertCount += 1;
    }
  });

  const avgHumidity = total > 0 ? Math.round(humiditySum / total) : 0;

  return { total, optimalCount, avgHumidity, alertCount };
};
