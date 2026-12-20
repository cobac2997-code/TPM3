/**
 * Entry Point Aplikasi TerraPulse Lab (Week 3: Auth JWT + Upload Gambar + Ownership).
 * Menghubungkan klien API, state sisi klien, dan DOM renderer.
 */

import {
  createSpecimen,
  deleteSpecimen,
  fetchBiomes,
  fetchCurrentUser,
  fetchSpecimens,
  getAuthToken,
  loginUser,
  registerUser,
  setAuthToken,
  updateSpecimen,
  ApiRequestError,
} from "./api/client.js";
import {
  addSpecimen,
  computeTelemetryMetrics,
  getCurrentUser,
  getEditingId,
  getFilteredSpecimens,
  getSpecimenById,
  removeSpecimen,
  replaceSpecimen,
  setBiomes,
  setCurrentUser,
  setEditingId,
  setFilter,
  setSpecimens,
} from "./data/state.js";
import {
  hideErrorBanner,
  populateFormForEdit,
  renderAuthErrors,
  renderBiomeOptions,
  renderFormErrors,
  renderMetrics,
  renderSpecimenTable,
  resetSpecimenForm,
  setAuthView,
  setImagePreview,
  setLoadingState,
  showErrorBanner,
  showToast,
  switchAuthTab,
} from "./ui/render.js";
import { validateAuthInput, validateSpecimenInput } from "./utils/helpers.js";

const refreshDashboard = () => {
  const user = getCurrentUser();
  renderMetrics(computeTelemetryMetrics());
  renderSpecimenTable(getFilteredSpecimens(), user?.id ?? null);
};

const readFormPayload = () => ({
  name: document.querySelector("#specimen-name").value.trim(),
  biomeId: document.querySelector("#specimen-biome").value,
  humidity: document.querySelector("#specimen-humidity").value,
  temperature: document.querySelector("#specimen-temp").value,
  curatorEmail: document.querySelector("#specimen-email").value.trim(),
  status: document.querySelector("#specimen-status").value,
  notes: document.querySelector("#specimen-notes").value.trim(),
});

const handleUnauthorized = () => {
  setAuthToken(null);
  setCurrentUser(null);
  setSpecimens([]);
  setEditingId(null);
  setAuthView(null);
};

// Muat bioma + spesimen dari server. Dipakai saat login, start, tombol Sync, dan Coba Lagi.
const loadAllData = async (message) => {
  try {
    setLoadingState(true, message);
    const [biomes, specimens] = await Promise.all([fetchBiomes(), fetchSpecimens()]);
    setBiomes(biomes);
    setSpecimens(specimens);
    renderBiomeOptions(biomes);
    hideErrorBanner();
    refreshDashboard();
    return true;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      handleUnauthorized();
      showToast("Sesi berakhir. Silakan login kembali.", "info");
      return false;
    }
    showErrorBanner(error.message);
    return false;
  } finally {
    setLoadingState(false);
  }
};

const enterAuthenticatedWorkspace = async (user) => {
  setCurrentUser(user);
  setAuthView(user);
  resetSpecimenForm(user.email);
  const ok = await loadAllData("Memuat data bio-habitat dari server...");
  if (ok) showToast(`Selamat datang, ${user.name || user.email}.`, "success");
};

const handleLoginSubmit = async (event) => {
  event.preventDefault();
  const payload = {
    email: document.querySelector("#login-email").value.trim(),
    password: document.querySelector("#login-password").value,
  };

  const { isValid, errors } = validateAuthInput(payload, "login");
  renderAuthErrors("login", errors);
  if (!isValid) return;

  const btn = document.querySelector("#login-submit-btn");
  btn.disabled = true;
  try {
    const result = await loginUser(payload);
    setAuthToken(result.token);
    document.querySelector("#login-form").reset();
    await enterAuthenticatedWorkspace(result.user);
  } catch (error) {
    if (error instanceof ApiRequestError && error.errors) {
      renderAuthErrors("login", error.errors);
    }
    showToast(error.message, "error");
  } finally {
    btn.disabled = false;
  }
};

const handleRegisterSubmit = async (event) => {
  event.preventDefault();
  const payload = {
    name: document.querySelector("#register-name").value.trim(),
    email: document.querySelector("#register-email").value.trim(),
    password: document.querySelector("#register-password").value,
  };

  const { isValid, errors } = validateAuthInput(payload, "register");
  renderAuthErrors("register", errors);
  if (!isValid) return;

  const btn = document.querySelector("#register-submit-btn");
  btn.disabled = true;
  try {
    await registerUser({
      ...(payload.name ? { name: payload.name } : {}),
      email: payload.email,
      password: payload.password,
    });
    document.querySelector("#register-form").reset();
    document.querySelector("#login-email").value = payload.email;
    switchAuthTab("login");
    showToast("Registrasi berhasil. Silakan login menggunakan akun Anda.", "success");
  } catch (error) {
    if (error instanceof ApiRequestError && error.errors) {
      renderAuthErrors("register", error.errors);
    }
    showToast(error.message, "error");
  } finally {
    btn.disabled = false;
  }
};

const handleFormSubmit = async (event) => {
  event.preventDefault();

  const rawPayload = readFormPayload();
  const imageInput = document.querySelector("#specimen-image");
  const imageFile = imageInput.files?.[0] || null;
  const { isValid, errors } = validateSpecimenInput(rawPayload, imageFile);

  if (!isValid) {
    renderFormErrors(errors);
    showToast("Periksa kembali input yang masih belum valid.", "error");
    return;
  }

  renderFormErrors({});

  const formData = new FormData();
  formData.append("name", rawPayload.name);
  formData.append("biomeId", String(Number(rawPayload.biomeId)));
  formData.append("humidity", String(Number(rawPayload.humidity)));
  formData.append("temperature", String(Number(rawPayload.temperature)));
  formData.append("curatorEmail", rawPayload.curatorEmail);
  formData.append("status", rawPayload.status);
  formData.append("notes", rawPayload.notes || "");
  if (imageFile) {
    formData.append("image", imageFile);
  }

  const editingId = getEditingId();
  const currentUser = getCurrentUser();

  try {
    if (editingId) {
      setLoadingState(true, `Menyimpan perubahan untuk ${rawPayload.name}...`);
      const updated = await updateSpecimen(editingId, formData);
      replaceSpecimen(editingId, updated);
      setEditingId(null);
      resetSpecimenForm(currentUser?.email);
      showToast(`Spesimen "${updated.name}" berhasil diperbarui.`, "success");
    } else {
      setLoadingState(true, `Mendaftarkan spesimen ${rawPayload.name}...`);
      const created = await createSpecimen(formData);
      addSpecimen(created);
      resetSpecimenForm(currentUser?.email);
      showToast(`Spesimen "${created.name}" berhasil ditambahkan.`, "success");
    }

    refreshDashboard();
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      handleUnauthorized();
      showToast("Sesi berakhir. Silakan login kembali.", "info");
      return;
    }
    if (error instanceof ApiRequestError && error.status === 400 && error.errors) {
      renderFormErrors(error.errors);
    }
    showToast(error.message, "error");
  } finally {
    setLoadingState(false);
  }
};

const handleTableAction = async (event) => {
  const actionBtn = event.target.closest("button[data-action]");
  if (!actionBtn) return;

  const { action, id } = actionBtn.dataset;
  const target = getSpecimenById(id);
  if (!target) return;

  if (action === "edit") {
    setEditingId(id);
    populateFormForEdit(target);
    showToast(`Mengedit "${target.name}".`, "info");
    return;
  }

  if (action === "delete") {
    if (!window.confirm(`Hapus spesimen "${target.name}" secara permanen?`)) return;

    try {
      setLoadingState(true, `Menghapus "${target.name}"...`);
      await deleteSpecimen(id);
      const wasEditingThis = String(getEditingId()) === String(id);
      removeSpecimen(id);

      if (wasEditingThis) {
        resetSpecimenForm(getCurrentUser()?.email);
      }

      refreshDashboard();
      showToast(`Spesimen "${target.name}" telah dihapus.`, "success");
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized();
      }
      showToast(error.message, "error");
    } finally {
      setLoadingState(false);
    }
  }
};

const handleSync = async () => {
  const ok = await loadAllData("Menyinkronkan data dengan server...");
  if (ok) showToast("Data berhasil disinkronkan dengan server.", "success");
};

const registerEventListeners = () => {
  document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
    tab.addEventListener("click", () => switchAuthTab(tab.dataset.authTab));
  });

  document.querySelector("#login-form").addEventListener("submit", handleLoginSubmit);
  document.querySelector("#register-form").addEventListener("submit", handleRegisterSubmit);

  document.querySelector("#logout-btn").addEventListener("click", () => {
    handleUnauthorized();
    showToast("Anda telah keluar dari lab.", "info");
  });

  document.querySelector("#specimen-form").addEventListener("submit", handleFormSubmit);

  document.querySelector("#specimen-image").addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      const editingId = getEditingId();
      const existing = editingId ? getSpecimenById(editingId) : null;
      setImagePreview(existing?.imagePath || "");
    }
  });

  document.querySelector("#cancel-edit-btn").addEventListener("click", () => {
    setEditingId(null);
    resetSpecimenForm(getCurrentUser()?.email);
    showToast("Mode edit dibatalkan.", "info");
  });

  document.querySelector("#specimen-tbody").addEventListener("click", handleTableAction);

  document.querySelector("#search-input").addEventListener("input", (event) => {
    setFilter("search", event.target.value);
    renderSpecimenTable(getFilteredSpecimens(), getCurrentUser()?.id ?? null);
  });

  document.querySelector("#filter-biome").addEventListener("change", (event) => {
    setFilter("biomeId", event.target.value);
    renderSpecimenTable(getFilteredSpecimens(), getCurrentUser()?.id ?? null);
  });

  document.querySelector("#filter-status").addEventListener("change", (event) => {
    setFilter("status", event.target.value);
    renderSpecimenTable(getFilteredSpecimens(), getCurrentUser()?.id ?? null);
  });

  document.querySelector("#sync-btn").addEventListener("click", handleSync);
  document.querySelector("#error-retry-btn").addEventListener("click", handleSync);
};

const initApp = async () => {
  registerEventListeners();

  if (!getAuthToken()) {
    setAuthView(null);
    return;
  }

  try {
    const { user } = await fetchCurrentUser();
    await enterAuthenticatedWorkspace(user);
  } catch {
    handleUnauthorized();
  }
};

document.addEventListener("DOMContentLoaded", initApp);
